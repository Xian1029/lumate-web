"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type StudioConfig = {
  enabled: boolean;
  api_url: string;
  public_url: string;
  client_id: string;
  origin: string;
  return_url: string;
  client_secret_configured: boolean;
  webhook_secret_configured: boolean;
};

const initial: StudioConfig = { enabled: false, api_url: "", public_url: "", client_id: "school-platform", origin: "", return_url: "", client_secret_configured: false, webhook_secret_configured: false };

async function messageFrom(response: Response): Promise<string> {
  const result = await response.json().catch(() => null);
  return typeof result?.detail === "string" ? result.detail : "请求失败，请稍后重试。";
}

export default function StudioAdminPage() {
  const [config, setConfig] = useState<StudioConfig>(initial);
  const [clientSecret, setClientSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/integrations/studio/admin/config", { credentials: "include", cache: "no-store" })
      .then(async response => {
        if (response.status === 401 || response.status === 403) { if (active) setForbidden(true); return; }
        if (!response.ok) throw new Error(await messageFrom(response));
        if (active) setConfig(await response.json());
      })
      .catch(error => { if (active) setNotice(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = (field: keyof StudioConfig, value: string | boolean) => setConfig(current => ({ ...current, [field]: value }));
  const save = async () => {
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/integrations/studio/admin/config", {
        method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: config.enabled, api_url: config.api_url.trim(), public_url: config.public_url.trim(), client_id: config.client_id.trim(), origin: config.origin.trim(), return_url: config.return_url.trim(), client_secret: clientSecret.trim() || undefined, webhook_secret: webhookSecret.trim() || undefined }),
      });
      if (!response.ok) throw new Error(await messageFrom(response));
      setConfig(await response.json()); setClientSecret(""); setWebhookSecret("");
      setNotice("配对信息已保存。密钥仅存储在服务器，不会在页面回显。");
    } catch (error) { setNotice(error instanceof Error ? error.message : "保存失败"); }
    finally { setBusy(false); }
  };
  const test = async () => {
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/integrations/studio/admin/test", { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error(await messageFrom(response));
      const result = await response.json(); setNotice(result.message || "连接成功");
    } catch (error) { setNotice(error instanceof Error ? error.message : "连接失败"); }
    finally { setBusy(false); }
  };

  return <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
    <Link href="/settings" className="text-sm text-brand hover:underline">← 返回设置</Link>
    <div><h1 className="text-2xl font-bold">Studio 配对设置</h1><p className="mt-2 text-sm text-muted-foreground">仅管理员可配置。客户端标识必须与 Studio 中的配对记录完全一致；线上配对标识为 school-platform。</p></div>
    {loading ? <p role="status">正在读取配对设置…</p> : forbidden ? <p role="alert">只有管理员可以查看和修改此配置。</p> : <form className="space-y-4 rounded-2xl border bg-card p-5" onSubmit={event => { event.preventDefault(); void save(); }}>
      {([ ["api_url", "Studio API 地址", "http://studio:4317"], ["public_url", "Studio 浏览器访问地址", "https://studio.example.com"], ["client_id", "客户端标识", "school-platform"], ["origin", "Lumate 来源地址", "https://lumate.example.com"], ["return_url", "学习完成返回地址", "https://lumate.example.com/studio-return"] ] as const).map(([field, label, placeholder]) => <label key={field} className="block text-sm font-medium">{label}<input required value={config[field]} placeholder={placeholder} onChange={event => update(field, event.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 font-normal" /></label>)}
      <label className="block text-sm font-medium">客户端密钥 <span className="text-muted-foreground">{config.client_secret_configured ? "（已保存；留空则保留）" : "（尚未配置）"}</span><input type="password" autoComplete="new-password" value={clientSecret} onChange={event => setClientSecret(event.target.value)} placeholder="至少 16 个字符" className="mt-1 w-full rounded-lg border bg-background px-3 py-2 font-normal" /></label>
      <label className="block text-sm font-medium">Webhook 签名密钥 <span className="text-muted-foreground">{config.webhook_secret_configured ? "（已保存；留空则保留）" : "（尚未配置）"}</span><input type="password" autoComplete="new-password" value={webhookSecret} onChange={event => setWebhookSecret(event.target.value)} placeholder="至少 32 个字符" className="mt-1 w-full rounded-lg border bg-background px-3 py-2 font-normal" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={config.enabled} onChange={event => update("enabled", event.target.checked)} />启用 Studio 集成</label>
      <div className="flex flex-wrap gap-3"><button disabled={busy} type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50">{busy ? "正在处理…" : "保存配对信息"}</button><button disabled={busy || !config.client_secret_configured} type="button" onClick={() => void test()} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">测试连接</button></div>
    </form>}
    {notice ? <p role="status" className="rounded-xl bg-muted p-3 text-sm">{notice}</p> : null}
  </main>;
}
