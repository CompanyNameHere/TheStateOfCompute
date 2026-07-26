"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { PostEditor } from "./PostEditor";
import { MetaSidebar, type PostMeta } from "./MetaSidebar";

interface PostEditorPageProps {
  postId: string;
  initialContent: string;
  initialMeta: PostMeta;
}

export function PostEditorPage({ postId, initialContent, initialMeta }: PostEditorPageProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [meta, setMeta] = useState<PostMeta>(initialMeta);
  const [content, setContent] = useState(initialContent);
  const [contentHtml, setContentHtml] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContentChange = useCallback((json: string, html: string) => {
    setContent(json);
    setContentHtml(html);
  }, []);

  // Ensure the editor is visible on load, not the meta fields
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: meta.title,
          slug: meta.slug,
          excerpt: meta.excerpt || null,
          content,
          contentHtml,
          status: meta.status,
          scheduledAt: meta.status === "SCHEDULED" && meta.scheduledAt ? meta.scheduledAt : null,
          category: meta.category,
          tags: meta.tags,
          metaTitle: meta.metaTitle || null,
          metaDescription: meta.metaDescription || null,
          ogImage: meta.ogImage || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Save failed");
        return;
      }

      const updated = await res.json();
      // Update slug in meta in case it was auto-generated
      setMeta((prev) => ({ ...prev, slug: updated.slug }));
      router.refresh();
    } catch {
      setError("Network error — please try again");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto" style={{ backgroundColor: "var(--color-bg)" }}>
      {/* Editor — min-height so it never collapses in the stacked layout */}
      {error && (
        <div
          className="px-6 py-2 font-mono text-xs"
          style={{ backgroundColor: "#F5EBEB", color: "#C49090" }}
        >
          {error}
        </div>
      )}
      <div className="min-h-[55vh] flex flex-col">
        <PostEditor
          initialContent={initialContent}
          onContentChange={handleContentChange}
        />
      </div>

      {/* Meta fields below editor */}
      <MetaSidebar
        meta={meta}
        onChange={setMeta}
        onSave={handleSave}
        saving={saving}
        stacked
      />
    </div>
  );
}
