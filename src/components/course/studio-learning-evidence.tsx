"use client";

import { useEffect, useState } from "react";
import { request } from "@/lib/api/client";

type LearningResult = {
  launch_id: string; completion_status: string; received_at?: string;
  processing_status: string; report_url: string; matched_knowledge_point_id?: string; matched_task_ids?: string[];
  evidence: { completed_tasks?: string[]; feedback_summary?: string; external_knowledge_point_id?: string };
};
// The graph shows evidence only. It never fetches assets or offers a new launch.
export function StudioLearningEvidence({ courseId, knowledgePointId }: { courseId: string; knowledgePointId: string }) {
  const [items, setItems] = useState<LearningResult[] | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);
  useEffect(() => {
    let active = true; setItems(null); setError(false); setExpanded(false); setPage(1);
    const query = new URLSearchParams({ course_id: courseId, knowledge_point_id: knowledgePointId });
    void request<{ items: LearningResult[] }>(`/integrations/studio/results?${query}`, { retry: false, suppressErrorToast: true })
      .then(data => { if (active) setItems(data.items.filter(r => r.matched_knowledge_point_id === knowledgePointId || r.evidence?.external_knowledge_point_id === knowledgePointId)); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [courseId, knowledgePointId, retry]);
  const record = (r: LearningResult) => {
    const date = r.received_at ? new Date(r.received_at) : null;
    const taskCount = r.matched_task_ids !== undefined ? r.matched_task_ids.length : (r.evidence.completed_tasks?.length || 0);
    return <li key={r.launch_id} className="min-w-0 rounded-xl border border-border bg-muted/20 p-3">
      <p className="font-medium text-foreground">{r.completion_status === "completed" ? "课件规则任务已完成" : "已提交学习结果"}</p>
      <p className="mt-1 text-muted-foreground">已验证 {taskCount} 项{r.matched_task_ids !== undefined ? "相关" : ""}任务</p>
      {date && !Number.isNaN(date.getTime()) ? <time dateTime={r.received_at} className="mt-1 block text-muted-foreground">{date.toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</time> : null}
      <details className="mt-1"><summary className="cursor-pointer py-2 font-medium text-violet-700">查看本次详情</summary>
        {r.processing_status === "pending_review" ? <p className="mt-1 text-amber-700">课程任务关联待核对</p> : null}
        <a href={r.report_url} className="inline-flex min-h-11 items-center font-medium text-violet-700 underline">查看学习反馈</a>
      </details>
    </li>;
  };
  return <section className="mt-3 min-w-0 border-t border-border pt-3 text-xs leading-5" aria-label="已有学习结果">
    <h4 className="mb-2 text-sm font-semibold text-foreground">已有学习结果</h4>
    {error ? <div role="alert"><p>学习记录暂时无法加载。</p><button type="button" onClick={() => setRetry(n => n + 1)} className="min-h-11 text-violet-700 underline">重新加载</button></div> : items === null ? <p role="status" className="text-muted-foreground">正在读取学习记录…</p> : !items.length ? <p className="text-muted-foreground">暂无该知识点的互动学习记录。</p> : <><p className="mb-2 text-muted-foreground">共 {items.length} 次记录{expanded ? "" : " · 最近一次"}</p><ul className="grid min-w-0 gap-2">{(expanded ? items.slice((page-1)*3,page*3) : items.slice(0,1)).map(record)}</ul>{items.length>1 ? <button type="button" onClick={()=>{setExpanded(v=>!v);setPage(1)}} className="min-h-11 text-violet-700 underline">{expanded ? "收起历史记录" : `查看全部 ${items.length} 条记录`}</button> : null}{expanded&&items.length>3 ? <nav aria-label="学习记录分页" className="flex flex-wrap items-center justify-between gap-2"><button type="button" disabled={page===1} onClick={()=>setPage(p=>p-1)} className="min-h-11 text-violet-700 disabled:opacity-40">上一页</button><span>{page} / {Math.ceil(items.length/3)}</span><button type="button" disabled={page*3>=items.length} onClick={()=>setPage(p=>p+1)} className="min-h-11 text-violet-700 disabled:opacity-40">下一页</button></nav> : null}<p className="mt-2 text-muted-foreground">记录反映已提交的任务结果，不代表知识已掌握。</p></>}
  </section>;
}
