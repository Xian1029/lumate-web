"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { request } from "@/lib/api/client";
import { validStudioContext, studioCourseHref, type StudioReturnContext } from "@/lib/studio-return";

export default function StudioReturnPage() {
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);
  const [message, setMessage] = useState("正在返回原学习章节，学习结果会在后台更新…");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const launchId = new URLSearchParams(window.location.search).get("launch") || window.sessionStorage.getItem("lumate:studio-last-launch");
    const go = (context: StudioReturnContext) => {
      if (!active) return;
      const href = studioCourseHref(context); setDestination(href); router.replace(href);
    };
    if (!launchId) { setMessage("未找到本次课程入口，请从学习空间选择原课程。"); return; }
    try {
      const context = JSON.parse(window.sessionStorage.getItem("lumate:studio-return-context") || "null");
      if (validStudioContext(context) && context.launchId === launchId) { go(context); return; }
    } catch { /* Recover context from the authenticated server when storage is unavailable. */ }
    void request<StudioReturnContext>(`/integrations/studio/return-context/${encodeURIComponent(launchId)}`, { retry: false, suppressErrorToast: true })
      .then(context => { if (!validStudioContext(context)) throw Error("invalid return context"); go(context); })
      .catch(() => { if (active) setMessage("暂时无法定位原章节，请重新尝试；学习记录不会因此丢失。"); });
    return () => { active = false; };
  }, [router, retry]);
  return <main className="mx-auto max-w-xl p-8"><section className="rounded-3xl border border-violet-100 bg-violet-50/50 p-6">
    <h1 className="text-xl font-semibold">回到课程，继续探索</h1><p role="status" className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
    {destination ? <Link href={destination} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white">立即返回原章节</Link> : <button type="button" onClick={() => setRetry(n => n + 1)} className="mt-5 rounded-xl border border-violet-200 px-4 py-3 text-sm text-violet-700">重新尝试</button>}
    <Link href="/" className="ml-4 mt-5 inline-block text-sm text-muted-foreground underline">选择其他学习空间</Link>
  </section></main>;
}
