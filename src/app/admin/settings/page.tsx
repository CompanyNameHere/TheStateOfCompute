import { redirect } from "next/navigation";
import { auth } from "@/auth";
import siteConfig from "@/../site.config";
import { isOllamaReachable, listOllamaModels } from "@/lib/ollama";

export const metadata = { title: "Settings", robots: { index: false } };
// Always fetch fresh — no caching for a config page
export const dynamic = "force-dynamic";

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className="inline-block w-2 h-2 rounded-full mr-2"
      style={{ backgroundColor: ok ? "#7EC49A" : "#C49090" }}
    />
  );
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-start gap-1 py-3 border-b"
      style={{ borderColor: "var(--color-border)" }}
    >
      <span
        className="font-mono text-xs uppercase tracking-widest w-48 flex-shrink-0"
        style={{ color: "var(--color-muted)" }}
      >
        {label}
      </span>
      <div className="flex-1">
        <span className="font-mono text-sm" style={{ color: "var(--color-text)" }}>
          {value || <em style={{ color: "var(--color-muted)" }}>not set</em>}
        </span>
        {note && (
          <p className="font-mono text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

export default async function SettingsPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const [ollamaOk, models] = await Promise.all([
    isOllamaReachable(),
    listOllamaModels(),
  ]);

  const cfg = siteConfig;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-2xl font-bold mb-2" style={{ color: "var(--color-text)" }}>
        Settings
      </h1>
      <p className="font-mono text-xs mb-8" style={{ color: "var(--color-muted)" }}>
        Read-only view of the active configuration. Edit <code>site.config.ts</code> at the project root to change values.
        Environment variables override the defaults — see <code>.env.example</code>.
      </p>

      {/* ── Ollama ── */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <h2 className="font-mono text-sm font-bold uppercase tracking-widest" style={{ color: "var(--color-text)" }}>
            Ollama
          </h2>
          <span className="font-mono text-xs" style={{ color: ollamaOk ? "#7EC49A" : "#C49090" }}>
            <StatusDot ok={ollamaOk} />
            {ollamaOk ? "reachable" : "unreachable"}
          </span>
        </div>
        <div
          className="rounded border overflow-hidden"
          style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <div className="px-6">
            <Row label="Base URL" value={cfg.ollama.baseUrl} note="Set OLLAMA_BASE_URL in .env to override" />
            <Row label="Model" value={cfg.ollama.model} note="Set OLLAMA_MODEL in .env to override. Run: ollama pull <model>" />
            <Row label="Timeout" value={`${cfg.ollama.timeoutMs / 1000}s`} note="Set OLLAMA_TIMEOUT_MS in .env to override" />
            <Row
              label="Installed models"
              value={models.length ? models.join(", ") : ollamaOk ? "none" : "—"}
              note={!ollamaOk ? "Start Ollama to see installed models" : undefined}
            />
          </div>
        </div>
        {!ollamaOk && (
          <p className="font-mono text-xs mt-3 px-1" style={{ color: "#C49090" }}>
            Ollama is not running or not reachable at <strong>{cfg.ollama.baseUrl}</strong>.
            Start Ollama, then refresh. If running on a different machine, update <code>ollama.baseUrl</code> in <code>site.config.ts</code>.
          </p>
        )}
      </section>

      {/* ── Web Search ── */}
      <section className="mb-10">
        <h2 className="font-mono text-sm font-bold uppercase tracking-widest mb-4" style={{ color: "var(--color-text)" }}>
          Web Search (SearXNG)
        </h2>
        <div
          className="rounded border overflow-hidden"
          style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <div className="px-6">
            <Row
              label="SearXNG URL"
              value={cfg.search.searxngUrl || "disabled"}
              note="Set SEARXNG_URL in .env to enable web context in AI suggestions"
            />
            <Row label="Max results" value={String(cfg.search.maxResults)} />
          </div>
        </div>
      </section>

      {/* ── Analytics ── */}
      <section className="mb-10">
        <h2 className="font-mono text-sm font-bold uppercase tracking-widest mb-4" style={{ color: "var(--color-text)" }}>
          Analytics (GoatCounter)
        </h2>
        <div
          className="rounded border overflow-hidden"
          style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <div className="px-6">
            <Row label="Site code" value={cfg.goatcounter.site || "disabled"} note="Set GOATCOUNTER_SITE in .env" />
            <Row
              label="API token"
              value={cfg.goatcounter.apiToken ? "••••••••" : "not set"}
              note="Set GOATCOUNTER_API_TOKEN in .env for analytics dashboard enrichment"
            />
          </div>
        </div>
      </section>

      {/* ── Site ── */}
      <section className="mb-10">
        <h2 className="font-mono text-sm font-bold uppercase tracking-widest mb-4" style={{ color: "var(--color-text)" }}>
          Site
        </h2>
        <div
          className="rounded border overflow-hidden"
          style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
        >
          <div className="px-6">
            <Row label="Name" value={cfg.name} />
            <Row label="URL" value={cfg.url} note="Set NEXT_PUBLIC_SITE_URL in .env" />
          </div>
        </div>
      </section>
    </div>
  );
}
