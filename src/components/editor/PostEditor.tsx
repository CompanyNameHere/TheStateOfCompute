"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Placeholder from "@tiptap/extension-placeholder";
import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import bash from "highlight.js/lib/languages/bash";
import { EditorToolbar } from "./EditorToolbar";
import { useRef } from "react";

const lowlight = createLowlight();
lowlight.register("javascript", javascript);
lowlight.register("typescript", typescript);
lowlight.register("python", python);
lowlight.register("bash", bash);

interface PostEditorProps {
  initialContent: string;
  onContentChange: (json: string, html: string) => void;
}

export function PostEditor({ initialContent, onContentChange }: PostEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer" } }),
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: initialContent
      ? (() => { try { return JSON.parse(initialContent); } catch { return ""; } })()
      : "",
    onUpdate: ({ editor }) => {
      onContentChange(
        JSON.stringify(editor.getJSON()),
        editor.getHTML()
      );
    },
    editorProps: {
      attributes: { class: "tiptap-editor" },
    },
    immediatelyRender: false,
  });

  async function handleImageUpload() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const { url } = await res.json();
      editor.chain().focus().setImage({ src: url }).run();
    }
    // Reset input
    e.target.value = "";
  }

  if (!editor) {
    return (
      <div
        className="flex-1 flex items-center justify-center font-mono text-sm"
        style={{ color: "var(--color-muted)" }}
      >
        Loading editor…
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden" style={{ backgroundColor: "var(--color-bg)" }}>
      <EditorToolbar editor={editor} onImageUpload={handleImageUpload} />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto tiptap-editor">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
