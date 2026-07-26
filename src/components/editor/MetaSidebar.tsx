"use client";
import { useState, useEffect } from "react";
import { CATEGORY_NAMES } from "@/lib/categories";
import { generateSlug } from "@/lib/slug";
import type { AiSuggestions } from "@/lib/ollama";

export interface PostMeta {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED";
  scheduledAt: string;
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
}

interface MetaSidebarProps {
  meta: PostMeta;
  onChange: (meta: PostMeta) => void;
  onSave: () => void;
  saving: boolean;
  stacked?: boolean;
}

function SectionHeader({ children, span }: { children: React.ReactNode; span?: boolean }) {
  return (
    <div className={`pt-4 mt-1${span ? " col-span-full" : ""}`} style={{ borderTop: "1px solid var(--color-border)" }}>
      <h3
        className="font-mono text-xs font-bold uppercase tracking-widest mb-3"
        style={{ color: "var(--color-text)" }}
      >
        {children}
      </h3>
    </div>
  );
}

export function MetaSidebar({ meta, onChange, onSave, saving, stacked = false }: MetaSidebarProps) {
  const [slugManual, setSlugManual] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  async function handleAiGenerate() {
    if (!meta.title) {
      setAiError("Add a title first.");
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: meta.title, content: meta.excerpt }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setAiError(d.error ?? "AI suggestion failed.");
        return;
      }
      const s = await res.json() as AiSuggestions;
      onChange({
        ...meta,
        tags: s.tags.join(", "),
        metaTitle: s.metaTitle,
        metaDescription: s.metaDescription,
      });
    } catch {
      setAiError("Could not reach /api/ai-suggest.");
    } finally {
      setAiLoading(false);
    }
  }

  function update(key: keyof PostMeta, value: string) {
    onChange({ ...meta, [key]: value });
  }

  useEffect(() => {
    if (!slugManual && meta.title) {
      onChange({ ...meta, slug: generateSlug(meta.title) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.title]);

  function handleSlugChange(v: string) {
    setSlugManual(true);
    update("slug", v);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const { ogUrl } = await res.json();
      update("ogImage", ogUrl);
    }
  }

  const inputClass = "w-full px-3 py-2 rounded border font-mono text-sm outline-none focus:ring-1";
  const inputStyle = {
    backgroundColor: "var(--color-bg)",
    borderColor: "var(--color-border)",
    color: "var(--color-text)",
  };

  const labelStyle = {
    color: "var(--color-muted)",
    fontSize: "0.7rem",
  };

  return (
    <aside
      className={stacked
        ? "w-full border-t flex flex-col"
        : "w-72 flex-shrink-0 border-l flex flex-col overflow-y-auto"}
      style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}
    >
      <div className={stacked
        ? "grid grid-cols-1 sm:grid-cols-2 gap-4 p-4"
        : "flex flex-col gap-4 p-4"}>
        {/* ── Section 1: Content ── */}

        {/* Title — prominent, full width */}
        <div className={stacked ? "col-span-full" : ""}>
          <label
            className="block font-mono text-xs font-semibold uppercase tracking-widest mb-1"
            style={{ color: "var(--color-secondary)" }}
          >
            Title
          </label>
          <input
            type="text"
            value={meta.title}
            onChange={(e) => update("title", e.target.value)}
            className="w-full px-3 py-2.5 rounded border font-body text-sm outline-none focus:ring-1"
            style={inputStyle}
            placeholder="Post title"
          />
        </div>

        {/* Slug */}
        <div>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Slug{" "}
            <span
              title="The URL path for this post, e.g. /post/my-slug. Auto-generated from the title — edit to customise."
              style={{ cursor: "help", borderBottom: "1px dotted currentColor" }}
            >
              ?
            </span>
          </label>
          <input
            type="text"
            value={meta.slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            className={inputClass}
            style={inputStyle}
            placeholder="url-slug"
          />
        </div>

        {/* Brief Summary (Excerpt) — full width, taller in stacked mode */}
        <div className={stacked ? "col-span-full" : ""}>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Brief Summary
          </label>
          <textarea
            value={meta.excerpt}
            onChange={(e) => update("excerpt", e.target.value)}
            rows={stacked ? 5 : 3}
            className={`${inputClass} resize-none`}
            style={inputStyle}
            placeholder="Brief summary…"
          />
        </div>

        {/* ── Section 2: Publishing ── */}
        <SectionHeader span={stacked}>Publishing</SectionHeader>

        {/* Status */}
        <div>
          <label className="block font-mono uppercase tracking-widest mb-2" style={labelStyle}>
            Status
          </label>
          <div className="flex flex-col gap-1.5">
            {(["DRAFT", "PUBLISHED", "SCHEDULED"] as const).map((s) => (
              <label key={s} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value={s}
                  checked={meta.status === s}
                  onChange={() => update("status", s)}
                  className="accent-current"
                />
                <span className="font-mono text-xs" style={{ color: "var(--color-secondary)" }}>
                  {s}
                </span>
              </label>
            ))}
          </div>

          {meta.status === "SCHEDULED" && (
            <div className="mt-3">
              <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
                Publish at
              </label>
              <input
                type="datetime-local"
                value={meta.scheduledAt}
                onChange={(e) => update("scheduledAt", e.target.value)}
                className={inputClass}
                style={inputStyle}
              />
            </div>
          )}
        </div>

        {/* Category */}
        <div>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Category
          </label>
          <select
            value={meta.category}
            onChange={(e) => update("category", e.target.value)}
            className={inputClass}
            style={inputStyle}
          >
            {CATEGORY_NAMES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Tags — full width */}
        <div className={stacked ? "col-span-full" : ""}>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={meta.tags}
            onChange={(e) => update("tags", e.target.value)}
            className={inputClass}
            style={inputStyle}
            placeholder="ai, hardware, opinion"
          />
        </div>

        {/* ── Section 3: SEO — with AI generate button ── */}
        <div className={`pt-4 mt-1${stacked ? " col-span-full" : ""}`} style={{ borderTop: "1px solid var(--color-border)" }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest" style={{ color: "var(--color-text)" }}>
              SEO
            </h3>
            <button
              type="button"
              onClick={handleAiGenerate}
              disabled={aiLoading}
              className="font-mono text-xs px-2 py-0.5 rounded border transition-colors cursor-pointer disabled:opacity-40"
              style={{
                borderColor: "var(--color-border)",
                color: "var(--color-secondary)",
                backgroundColor: "transparent",
              }}
              title="Generate tags, meta title and description using Ollama. Configure in site.config.ts."
            >
              {aiLoading ? "Generating…" : "✦ Generate"}
            </button>
          </div>
          {aiError && (
            <p className="font-mono text-xs mb-2" style={{ color: "#C49090" }}>
              {aiError}
            </p>
          )}
        </div>

        <div>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Meta title{" "}
            <span style={{ color: meta.metaTitle.length > 60 ? "#C49090" : "var(--color-muted)" }}>
              ({meta.metaTitle.length}/60)
            </span>
          </label>
          <input
            type="text"
            value={meta.metaTitle}
            onChange={(e) => update("metaTitle", e.target.value)}
            className={inputClass}
            style={inputStyle}
            placeholder="Defaults to title"
            maxLength={70}
          />
        </div>

        <div>
          <label className="block font-mono uppercase tracking-widest mb-1" style={labelStyle}>
            Meta description{" "}
            <span style={{ color: meta.metaDescription.length > 160 ? "#C49090" : "var(--color-muted)" }}>
              ({meta.metaDescription.length}/160)
            </span>
          </label>
          <textarea
            value={meta.metaDescription}
            onChange={(e) => update("metaDescription", e.target.value)}
            rows={3}
            className={`${inputClass} resize-none`}
            style={inputStyle}
            placeholder="Search engine description…"
            maxLength={200}
          />
        </div>

        {/* ── Section 4: Media ── */}
        <SectionHeader span={stacked}>Media</SectionHeader>

        <div className={stacked ? "col-span-full" : ""}>
          <label className="block font-mono uppercase tracking-widest mb-2" style={labelStyle}>
            Featured image
          </label>
          {meta.ogImage && (
            <div className="mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.ogImage}
                alt="Featured"
                className="w-full rounded border"
                style={{ borderColor: "var(--color-border)" }}
              />
              <button
                type="button"
                onClick={() => update("ogImage", "")}
                className="font-mono text-xs mt-1 hover:underline cursor-pointer"
                style={{ color: "#C49090" }}
              >
                Remove
              </button>
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageUpload}
            className="font-mono text-xs w-full"
            style={{ color: "var(--color-secondary)" }}
          />
        </div>

        {/* Save button — bottom right */}
        <div className={`pt-4 mt-1 col-span-full flex justify-end`} style={{ borderTop: "1px solid var(--color-border)" }}>
          <button
            onClick={onSave}
            disabled={saving}
            className="font-mono text-xs uppercase tracking-wide py-1.5 px-4 rounded border transition-colors cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: "var(--color-text)",
              borderColor: "var(--color-text)",
              color: "var(--color-bg)",
            }}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </aside>
  );
}
