"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, FlaskConical, RotateCw, Sparkles, X } from "lucide-react";
import { request } from "@/lib/api/client";

export interface StudioAsset {
  id: string;
  title: string;
  type: string;
  description: string | null;
  asset_version: number;
  knowledge_point_id?: string;
  knowledge_points?: { id: string; name: string }[];
  cover_url?: string;
}

interface StudioResult {
  launch_id: string;
  asset_id: string;
  completion_status: string;
  processing_status: string;
  processing_reason?: string | null;
  report_url: string;
  received_at: string;
  evidence: { completed_tasks?: string[]; feedback_summary?: string;
    assessment_results?: Array<Record<string, unknown>>;
    evidence_summary?: { attempts?: number; correct?: number; learning_time?: { active_seconds?: number; unit?: string } };
    external_knowledge_point_id?: string; external_chapter_id?: string };
}

function evidenceText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null) return "";
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

export function uniqueStudioAssets(items: StudioAsset[]): StudioAsset[] {
  const result = new Map<string, StudioAsset>();
  for (const asset of items) {
    const first = result.get(asset.id);
    const points = [...(first?.knowledge_points ?? []), ...(asset.knowledge_points ?? [])];
    if (asset.knowledge_point_id && !points.some(p => p.id === asset.knowledge_point_id)) points.push({ id: asset.knowledge_point_id, name: "" });
    result.set(asset.id, { ...(first ?? asset), knowledge_points: [...new Map(points.map(p => [p.id, p])).values()] });
  }
  return [...result.values()];
}
const sceneNames: Record<string, string> = { interactive: "图形互动", fraction: "分数实验", lever: "力学实验", solar: "宇宙探索", geometry: "几何探索", function: "函数实验", circuit: "电路实验", quiz: "知识挑战" };
function CourseCover({ asset, compact=false }: { asset: StudioAsset; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <div className={compact ? "relative aspect-video w-full shrink-0 overflow-hidden bg-violet-50" : "relative flex min-h-40 items-center justify-center overflow-hidden bg-violet-50 sm:w-56 sm:shrink-0"}>
    {asset.cover_url && !failed ? <img src={asset.cover_url} alt={asset.title + "的封面"} onError={() => setFailed(true)} className={compact ? "absolute inset-0 h-full w-full object-contain" : "h-full max-h-64 w-full object-contain sm:absolute sm:inset-0 sm:max-h-none"} /> : <div className="flex flex-col items-center gap-3 p-8 text-violet-600"><FlaskConical size={44} aria-hidden="true" /><span className="text-xs font-medium">动手试一试，发现新规律</span></div>}
  </div>;
}

export function StudioResources({ courseId, chapterId, knowledgePointId, learningTaskId, onLaunch, compact=false }: {
  courseId: string;
  chapterId: string;
  knowledgePointId?: string;
  learningTaskId?: string | null;
  onLaunch?: (url: string, launchId: string) => void;
  compact?: boolean;
}) {
  const [items, setItems] = useState<StudioAsset[] | null>(null);
  const [browseAll, setBrowseAll] = useState(false);
  const [resourcePage, setResourcePage] = useState(1);
  const [search, setSearch] = useState("");
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState<string | null>(null);
  const [recent, setRecent] = useState<StudioResult | null>(null);
  const [openingReport, setOpeningReport] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSnapshotOpen, setReportSnapshotOpen] = useState(false);

  const [retry, setRetry] = useState(0);
  const [recordRetry, setRecordRetry] = useState(0);
  const [refreshingRecord, setRefreshingRecord] = useState(false);
  const recordContext = useRef("");
  const [syncNote, setSyncNote] = useState("");
  const [continueUrl, setContinueUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setBrowseAll(false); setResourcePage(1); setSearch(""); setAvailable(true); setItems(null); setError(""); setOpening(null);
    const params = new URLSearchParams({ course_id: courseId, chapter_id: chapterId });
    if (knowledgePointId) params.set("knowledge_point_id", knowledgePointId);
    request<{ items: StudioAsset[] }>(`/integrations/studio/${knowledgePointId ? "assets" : "content-assets"}?${params}`,
      { retry: false, suppressErrorToast: true })
      .then((data) => { if (active) { setAvailable(true); setItems(uniqueStudioAssets(data.items)); } })
      .catch((cause: { status?: number }) => {
        if (!active) return;
        if (cause.status === 404) { setAvailable(false); return; }
        setAvailable(true);
        setError("互动课件暂时无法加载，请稍后重试。");
      });
    return () => { active = false; };
  }, [courseId, chapterId, knowledgePointId, retry]);
  useEffect(() => {
    let active = true;
    const key = [courseId, chapterId, knowledgePointId].join(":");
    if (recordContext.current !== key) { setRecent(null); recordContext.current = key; }
    setContinueUrl(null);
    const launchId = new URLSearchParams(window.location.search).get("studio_launch");
    let timer: ReturnType<typeof setTimeout> | undefined, attempts = 0;
    setSyncNote(launchId ? "正在更新互动学习记录，你可以继续学习本节内容。" : "");
    const loadResult = async () => {
      if (active) setRefreshingRecord(true);
      try {
        const query = new URLSearchParams({ course_id: courseId });
        if (launchId) query.set("launch_id", launchId);
        const data = await request<{ items: StudioResult[] }>(`/integrations/studio/results?${query}`, { retry: false, suppressErrorToast: true });
        if (!active) return;
        const match = data.items.find(item => launchId ? item.launch_id === launchId : item.evidence && (knowledgePointId ? item.evidence.external_knowledge_point_id === knowledgePointId : item.evidence.external_chapter_id === chapterId));
        if (match) {
          setRecent(match); setSyncNote(launchId ? "互动学习记录已更新。" : "");
          if (window.sessionStorage.getItem("lumate:studio-last-launch") === launchId) {
            window.sessionStorage.removeItem("lumate:studio-last-launch"); window.sessionStorage.removeItem("lumate:studio-return-context");
          }
          return;
        }
        if (launchId && attempts === 0) {
          try {
            const state = await request<{ state: string; continue_url?: string | null }>(`/integrations/studio/launch-status/${encodeURIComponent(launchId)}`, { retry: false, suppressErrorToast: true });
            if (!active) return;
            if (state.state === "learning") {
              setSyncNote("本次互动尚未提交结束。请返回互动页，点击“保存并返回”后同步结果。"); setContinueUrl(state.continue_url || null);
              // An unfinished new attempt must not hide a previously saved result.
              try {
                const history = await request<{ items: StudioResult[] }>(`/integrations/studio/results?course_id=${encodeURIComponent(courseId)}`, { retry: false, suppressErrorToast: true });
                const previous = history.items.find(item => item.launch_id !== launchId && (knowledgePointId ? item.evidence?.external_knowledge_point_id === knowledgePointId : item.evidence?.external_chapter_id === chapterId));
                if (active && previous) setRecent(previous);
              } catch { /* The current submit-state explanation remains valid. */ }
              return;
            }
          } catch { /* A temporary status failure must not block normal result delivery. */ }
        }
        if (launchId && ++attempts < 8) timer = setTimeout(() => void loadResult(), Math.min(4000, 500 * 2 ** (attempts - 1)));
        else if (launchId) setSyncNote("暂未收到新的学习结果，可以继续学习，稍后点击刷新记录。");
      } catch { if (active && (launchId || recordRetry > 0)) setSyncNote("学习记录暂未更新，不影响继续学习。可以点击刷新记录重试。"); }
      finally { if (active) setRefreshingRecord(false); }
    };
    void loadResult();
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [courseId, chapterId, knowledgePointId, recordRetry]);

  useEffect(() => {
    if (!reportSnapshotOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setReportSnapshotOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reportSnapshotOpen]);

  const matches = (items || []).filter(a => (a.title + " " + (a.description || "")).toLowerCase().includes(search.trim().toLowerCase()));
  const pageCount = Math.max(1,Math.ceil(matches.length / 3));
  const page = Math.min(resourcePage,pageCount);
  const shown = browseAll ? matches.slice((page-1)*3,page*3) : (items || []).slice(0,2);
  if (!available) return null;

  const open = async (asset: StudioAsset) => {
    setOpening(asset.id);
    setError("");
    try {
      const result = await request<{ url: string; launch_id: string }>("/integrations/studio/launch", {
        method: "POST",
        suppressErrorToast: true,
        body: JSON.stringify({ course_id: courseId, chapter_id: chapterId,
          knowledge_point_id: knowledgePointId ?? asset.knowledge_point_id, asset_id: asset.id,
          asset_version: asset.asset_version, learning_task_id: learningTaskId || undefined }),
      });
      const destination = new URL(result.url);
      window.sessionStorage.setItem("lumate:studio-last-launch", result.launch_id);
      window.sessionStorage.setItem("lumate:studio-return-context", JSON.stringify({ launchId: result.launch_id, courseId, chapterId }));
      if(onLaunch){onLaunch(destination.toString(),result.launch_id);setOpening(null)}else window.location.assign(destination.toString());
    } catch {
      setError("课件暂时无法打开，请稍后重试。");
      setOpening(null);
    }
  };

  const openReport = async (launchId: string) => {
    if (openingReport) return;
    setOpeningReport(true);
    setReportError("");
    try {
      const result = await request<{ url: string }>(`/integrations/studio/results/${encodeURIComponent(launchId)}/report-launch`,
        { method: "POST", suppressErrorToast: true });
      const destination = new URL(result.url);
      if (!['http:', 'https:'].includes(destination.protocol)) throw new Error("报告地址无效");
      window.location.assign(destination.toString());
    } catch {
      setReportError("Studio 原始详细报告暂时无法打开；下面展示 Lumate 已保存的学习结果摘要。");
      setReportSnapshotOpen(true);
      setOpeningReport(false);
    }
  };

  return <section data-layout={compact?"compact":"standard"} className={compact?"mt-3 min-w-0 max-w-full":"mt-5 overflow-hidden rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50/70 via-white to-sky-50/60 p-4 sm:p-6"} aria-label="互动探索">
    {compact ? <p className="mb-3 text-xs text-slate-600">{items?.length ? `${items.length} 个课件可选，点击下方按钮开始` : "探索与本节知识相关的课件"}</p> : <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-700"><Sparkles size={16} aria-hidden="true" /> 让知识动起来</div><h3 className="text-lg font-semibold text-foreground">互动探索</h3><p className="mt-1 text-sm text-muted-foreground">把刚学到的知识，变成一次亲手体验的小实验。</p></div>{items?.length ? <span className="rounded-full border border-violet-100 bg-white px-3 py-1.5 text-xs text-violet-700">{items.length} 个互动课件</span> : null}</div>}
    {error ? <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-sm text-destructive">{error}<button type="button" onClick={() => setRetry(n => n + 1)} className="rounded-xl border border-violet-200 px-4 py-2 text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-600">重新加载</button></div> : null}
    {items === null && !error ? <p role="status" className="rounded-2xl bg-white p-5 text-sm text-muted-foreground">正在寻找相关的互动课件…</p> : null}
    {items?.length === 0 ? <p className="rounded-2xl border border-dashed border-violet-200 bg-white/80 p-5 text-sm text-muted-foreground">这个知识点暂时没有已确认的互动课件，可以先继续阅读本节内容。</p> : null}
    {items && items.length > 2 ? <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{browseAll ? `共 ${matches.length} 个匹配课件` : `先看看这 2 个课件，还有 ${items.length-2} 个可选`}</p><button type="button" aria-expanded={browseAll} onClick={() => {setBrowseAll(v=>!v);setResourcePage(1);setSearch("")}} className="min-h-11 rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-semibold text-violet-700">{browseAll ? "收起课件列表" : `查看全部 ${items.length} 个课件`}</button></div> : null}
    {browseAll ? <label className="mb-4 block text-xs font-medium text-muted-foreground">查找课件<input value={search} onChange={e=>{setSearch(e.target.value);setResourcePage(1)}} placeholder="输入名称或关键词" className="mt-2 min-h-11 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-foreground" /></label> : null}
    {browseAll && !matches.length ? <p className="rounded-xl bg-white p-4 text-sm text-muted-foreground">没有匹配的课件，请更换关键词。</p> : null}
    <div className="grid gap-4">{shown.map((asset) => <article key={asset.id} data-studio-asset={asset.id} className={"flex min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm"+(compact?"":" sm:flex-row")}>
      <CourseCover asset={asset} compact={compact} />
      <div className={"flex min-w-0 flex-1 flex-col gap-3 "+(compact?"p-3":"p-5")}>
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800">{sceneNames[asset.type] || "互动课件"}</span>{asset.knowledge_points?.filter(p => p.name).map(p => <span key={p.id} className="max-w-full break-words rounded-full bg-violet-50 px-2.5 py-1 text-xs text-violet-700">{p.name}</span>)}</div>
        <h4 className="line-clamp-2 break-words text-base font-semibold leading-relaxed text-foreground" title={asset.title}>{asset.title}</h4>
        <p className="line-clamp-3 break-words text-sm leading-6 text-muted-foreground">{asset.description || "动手操作，观察变化，完成本课件的探索任务。"}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">{!compact&&<span className="text-xs text-muted-foreground">亲手操作 · 即时反馈</span>}<button type="button" disabled={opening !== null} onClick={() => void open(asset)} className={"inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:opacity-60"+(compact?" w-full":"")}>{opening === asset.id ? "正在打开…" : "开始互动学习"}<ArrowRight size={16} aria-hidden="true" /></button></div>
      </div>
    </article>)}</div>
    {browseAll && matches.length > 3 ? <nav aria-label="互动课件分页" className="mt-4 flex flex-wrap items-center justify-center gap-3"><button type="button" disabled={page===1} onClick={()=>setResourcePage(page-1)} className="min-h-11 rounded-xl border border-violet-200 bg-white px-4 text-sm text-violet-700 disabled:opacity-40">上一页</button><span className="text-xs text-muted-foreground">第 {page} / {pageCount} 页</span><button type="button" disabled={page===pageCount} onClick={()=>setResourcePage(page+1)} className="min-h-11 rounded-xl border border-violet-200 bg-white px-4 text-sm text-violet-700 disabled:opacity-40">下一页</button></nav> : null}
    {(syncNote || recent || refreshingRecord) ? <section aria-label="互动学习记录" className="mt-5 border-t border-violet-100 pt-4">
      <div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold text-foreground">学习记录</h4><button type="button" disabled={refreshingRecord} onClick={() => setRecordRetry(n => n + 1)} aria-label="刷新记录" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-600 disabled:cursor-wait disabled:opacity-60"><RotateCw size={14} className={refreshingRecord ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden="true" />{refreshingRecord ? "刷新中…" : "刷新记录"}</button></div>
      {syncNote ? <div role="group" aria-label="学习记录提交状态" className="mt-2 rounded-xl bg-muted/30 px-3 py-3">
        <p role="status" className="break-words text-xs leading-5 text-muted-foreground">{syncNote}</p>
        {continueUrl ? <a href={continueUrl} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600">返回互动页提交<ArrowRight size={14} aria-hidden="true" /></a> : null}
      </div> : null}
      {recent ? <div className="mt-3 rounded-xl border border-border/60 bg-white/70 p-3 text-xs leading-5">
        <p className="font-medium">最近一次互动：{items?.find(item => item.id === recent.asset_id)?.title || "互动课件"}</p>
        <p className="mt-1 text-muted-foreground">{recent.completion_status === "completed" ? "规则任务已完成" : "学习结果已提交"} · 已验证 {recent.evidence.completed_tasks?.length ?? 0} 项</p>
        {recent.processing_status === "pending_review" ? <p className="mt-1 text-amber-700">关联学习任务待核对：{recent.processing_reason}</p> : null}
        {recent.evidence.feedback_summary ? <p className="mt-1 text-muted-foreground">{recent.evidence.feedback_summary}</p> : null}
        <button type="button" disabled={openingReport} onClick={() => void openReport(recent.launch_id)} className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-60">{openingReport ? "正在打开报告…" : "查看 Studio 详细报告"}</button>
        {reportError ? <p role="status" className="mt-2 text-amber-800">{reportError}</p> : null}
      </div> : null}
    </section> : null}
    {reportSnapshotOpen && recent ? <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-3 sm:p-6" onMouseDown={event => { if (event.target === event.currentTarget) setReportSnapshotOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="studio-report-snapshot-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-violet-100 bg-white p-5 shadow-2xl sm:p-7">
        <header className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Lumate 已保存的同步记录</p><h2 id="studio-report-snapshot-title" className="mt-1 text-xl font-semibold text-slate-900">学习结果摘要</h2><p className="mt-1 text-sm text-slate-600">{items?.find(item => item.id === recent.asset_id)?.title || "互动课件"}</p></div>
          <button type="button" autoFocus onClick={() => setReportSnapshotOpen(false)} aria-label="关闭学习报告摘要" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><X size={18} aria-hidden="true" /></button>
        </header>
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">Studio 中对应的原始互动会话暂不可用，因此无法恢复逐步操作详情。以下只展示 Lumate 实际收到并保存的结果，不代表完整 Studio 报告。</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">提交状态</dt><dd className="mt-1 font-medium text-slate-900">{recent.completion_status === "completed" ? "已完成" : "已提交"}</dd></div>
          <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">已验证任务</dt><dd className="mt-1 font-medium text-slate-900">{recent.evidence.completed_tasks?.length ?? 0} 项</dd></div>
          {recent.evidence.evidence_summary?.attempts != null ? <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">作答次数</dt><dd className="mt-1 font-medium text-slate-900">{recent.evidence.evidence_summary.attempts}</dd></div> : null}
          {recent.evidence.evidence_summary?.correct != null ? <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">正确次数</dt><dd className="mt-1 font-medium text-slate-900">{recent.evidence.evidence_summary.correct}</dd></div> : null}
          {recent.evidence.evidence_summary?.learning_time?.active_seconds != null ? <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">有效学习时长</dt><dd className="mt-1 font-medium text-slate-900">{recent.evidence.evidence_summary.learning_time.active_seconds} 秒</dd></div> : null}
          <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">记录接收时间</dt><dd className="mt-1 font-medium text-slate-900">{new Date(recent.received_at).toLocaleString()}</dd></div>
        </dl>
        {recent.evidence.completed_tasks?.length ? <section className="mt-5"><h3 className="text-sm font-semibold text-slate-900">已完成任务</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">{recent.evidence.completed_tasks.map((task, index) => <li key={`${task}-${index}`} className="break-words">{task}</li>)}</ul></section> : null}
        {recent.evidence.assessment_results?.length ? <section className="mt-5"><h3 className="text-sm font-semibold text-slate-900">提交的判断记录</h3><div className="mt-2 space-y-2">{recent.evidence.assessment_results.map((assessment, index) => <pre key={index} className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">{evidenceText(assessment)}</pre>)}</div></section> : null}
        {recent.evidence.feedback_summary ? <section className="mt-5"><h3 className="text-sm font-semibold text-slate-900">反馈摘要</h3><p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-violet-50 p-3 text-sm leading-6 text-slate-700">{recent.evidence.feedback_summary}</p></section> : null}
        <footer className="mt-6 flex justify-end"><button type="button" onClick={() => setReportSnapshotOpen(false)} className="min-h-11 rounded-xl bg-violet-600 px-5 font-semibold text-white hover:bg-violet-700">关闭</button></footer>
      </section>
    </div> : null}
  </section>;
}
