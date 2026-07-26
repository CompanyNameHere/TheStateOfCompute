"use client";

interface DeletePostButtonProps {
  postId: string;
  postTitle: string;
  deleteAction: (formData: FormData) => Promise<void>;
}

export function DeletePostButton({ postId, postTitle, deleteAction }: DeletePostButtonProps) {
  return (
    <form action={deleteAction}>
      <input type="hidden" name="id" value={postId} />
      <button
        type="submit"
        className="font-mono text-xs hover:underline cursor-pointer"
        style={{ color: "#C49090", background: "none", border: "none", padding: 0 }}
        onClick={(e) => {
          if (!confirm(`Delete "${postTitle}"?`)) e.preventDefault();
        }}
      >
        Delete
      </button>
    </form>
  );
}
