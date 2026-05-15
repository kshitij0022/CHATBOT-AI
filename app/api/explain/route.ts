import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import { ANTHROPIC_MODEL, getAnthropic } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_INPUT_CHARS = 120_000;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { text?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = body.text?.trim();
  if (!text) {
    return NextResponse.json(
      { error: "Missing text to analyze." },
      { status: 400 }
    );
  }

  const trimmed =
    text.length > MAX_INPUT_CHARS ? text.slice(0, MAX_INPUT_CHARS) : text;

  const prompt = `You are a document analyst helping someone quickly understand a document. Analyze the document below and respond using exactly this markdown structure:

## What this document is
(1-2 sentences: document type and topic)

## What the writer is trying to say
(2-3 sentences: writer's main intent, argument, or message)

## Plain-language explanation
(A clear paragraph as if explaining to someone unfamiliar with the topic)

## Key points
- (3-5 bullets of the most important takeaways)

## Tone and context
(1 sentence: formal, urgent, persuasive, informative, etc.)

Document:
"""
${trimmed}
"""`;

  try {
    const anthropic = getAnthropic();
    const response = await anthropic.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    const explanation = response.content
      .filter((block): block is Extract<typeof block, { type: "text" }> =>
        block.type === "text"
      )
      .map((block) => block.text)
      .join("\n")
      .trim();

    if (!explanation) {
      return NextResponse.json(
        { error: "Model returned an empty response." },
        { status: 500 }
      );
    }

    return NextResponse.json({ explanation });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate explanation.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
