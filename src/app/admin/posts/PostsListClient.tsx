"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DeletePostButton } from "@/components/admin/DeletePostButton";

const STATUS_STYLES: Record<string, { bg: string; border: string; color: string }> = {
  DRAFT:     { bg: "#FFF8E8", border: "#D4C060", color: "#6B5000" },
  PUBLISHED: { bg: "#EAF5EA", border: "#70A870", color: "#2A5A2A" },
  SCHEDULED: { bg: "#E8F0F5", border: "#9BB8CC", color: "#3A6078" },
};

function formatDate(d: Date) {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

interface PostRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  category: string;
  updatedAt: Date;
  sortOrder: number;
}

interface SortableRowProps {
  post: PostRow;
  deleteAction: (formData: FormData) => Promise<void>;
  isEven: boolean;
}

function SortableRow({ post, deleteAction, isEven }: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: post.id });

  const s = STATUS_STYLES[post.status] ?? STATUS_STYLES.DRAFT;

  return (
    <tr
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        backgroundColor: isEven ? "var(--color-bg)" : "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      {/* Drag handle */}
      <td className="px-2 py-3 w-8">
        <span
          {...attributes}
          {...listeners}
          className="font-mono text-base select-none block text-center"
          style={{ color: "var(--color-muted)", cursor: "grab" }}
          title="Drag to reorder"
        >
          ⠿
        </span>
      </td>

      <td className="px-4 py-3">
        <span className="font-body text-sm font-medium" style={{ color: "var(--color-text)" }}>
          {post.title}
        </span>
      </td>

      <td className="px-4 py-3">
        <span className="font-mono text-xs" style={{ color: "var(--color-secondary)" }}>
          {post.category}
        </span>
      </td>

      <td className="px-4 py-3">
        <span
          className="font-mono text-xs px-2 py-0.5 rounded border"
          style={{ backgroundColor: s.bg, borderColor: s.border, color: s.color }}
        >
          {post.status}
        </span>
      </td>

      <td className="px-4 py-3">
        <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}>
          {formatDate(post.updatedAt)}
        </span>
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/post/${post.id}`}
            className="font-mono text-xs hover:underline"
            style={{ color: "var(--color-secondary)" }}
          >
            Edit
          </Link>
          {post.status === "PUBLISHED" && (
            <Link
              href={`/post/${post.slug}`}
              target="_blank"
              className="font-mono text-xs hover:underline"
              style={{ color: "var(--color-muted)" }}
            >
              View
            </Link>
          )}
          <DeletePostButton
            postId={post.id}
            postTitle={post.title}
            deleteAction={deleteAction}
          />
        </div>
      </td>
    </tr>
  );
}

interface PostsListClientProps {
  posts: PostRow[];
  deleteAction: (formData: FormData) => Promise<void>;
}

export function PostsListClient({ posts, deleteAction }: PostsListClientProps) {
  const [items, setItems] = useState(posts);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    const reordered = arrayMove(items, oldIndex, newIndex);

    setItems(reordered);

    await fetch("/api/posts/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: reordered.map((p, idx) => ({ id: p.id, sortOrder: idx })),
      }),
    });
  }

  if (items.length === 0) {
    return (
      <p className="font-mono text-sm py-16 text-center" style={{ color: "var(--color-muted)" }}>
        No posts yet.{" "}
        <Link href="/admin/new" style={{ color: "var(--color-secondary)" }} className="underline">
          Create your first post →
        </Link>
      </p>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div
        className="rounded border overflow-hidden"
        style={{ borderColor: "var(--color-border)" }}
      >
        <table className="w-full">
          <thead>
            <tr
              style={{
                backgroundColor: "var(--color-surface)",
                borderBottom: "1px solid var(--color-border)",
              }}
            >
              <th className="w-8" />
              {["Title", "Category", "Status", "Updated", "Actions"].map((h) => (
                <th
                  key={h}
                  className="font-mono text-xs uppercase tracking-wide text-left px-4 py-3"
                  style={{ color: "var(--color-muted)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SortableContext
              items={items.map((i) => i.id)}
              strategy={verticalListSortingStrategy}
            >
              {items.map((post, i) => (
                <SortableRow
                  key={post.id}
                  post={post}
                  deleteAction={deleteAction}
                  isEven={i % 2 === 0}
                />
              ))}
            </SortableContext>
          </tbody>
        </table>
      </div>
    </DndContext>
  );
}
