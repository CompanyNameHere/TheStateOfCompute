import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateAiSuggestions } from "@/lib/ollama";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body.title !== "string") {
    return NextResponse.json({ error: "Missing title" }, { status: 400 });
  }

  const suggestions = await generateAiSuggestions(
    body.title,
    typeof body.content === "string" ? body.content : ""
  );

  if (!suggestions) {
    return NextResponse.json(
      { error: "Ollama unreachable or returned no response. Check site.config.ts → ollama.baseUrl and ensure the model is installed." },
      { status: 503 }
    );
  }

  return NextResponse.json(suggestions);
}
