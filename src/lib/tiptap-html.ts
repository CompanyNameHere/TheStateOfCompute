import { generateHTML } from "@tiptap/html";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";

// Must match the extensions used in PostEditor (minus client-side only ones)
const extensions = [StarterKit, Image, Link];

export function renderTiptapContent(json: string): string {
  try {
    return generateHTML(JSON.parse(json), extensions);
  } catch {
    return "";
  }
}
