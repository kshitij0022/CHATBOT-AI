import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import mammoth from "mammoth";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

const TYPE_PDF = "application/pdf";
const TYPE_DOCX =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const TYPE_TXT = "text/plain";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { fileUrl?: string; fileType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { fileUrl, fileType } = body;
  if (!fileUrl || !fileType) {
    return NextResponse.json(
      { error: "Missing fileUrl or fileType." },
      { status: 400 }
    );
  }

  const buffer = await downloadFile(fileUrl, userId);
  if (!buffer) {
    return NextResponse.json(
      { error: "Could not download file from storage." },
      { status: 500 }
    );
  }

  try {
    let text = "";
    if (fileType === TYPE_PDF) {
      const pdfParse = (await import("pdf-parse")).default;
      const result = await pdfParse(buffer);
      text = result.text;
    } else if (fileType === TYPE_DOCX) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (fileType === TYPE_TXT) {
      text = buffer.toString("utf-8");
    } else {
      return NextResponse.json(
        { error: `Unsupported file type: ${fileType}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ text: text.trim() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract text.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function downloadFile(
  fileUrl: string,
  userId: string
): Promise<Buffer | null> {
  const supabase = createSupabaseAdminClient();

  const storagePath = extractStoragePath(fileUrl);
  if (storagePath) {
    if (!storagePath.startsWith(`${userId}/`)) {
      return null;
    }
    const { data, error } = await supabase.storage
      .from("documents")
      .download(storagePath);
    if (error || !data) return null;
    return Buffer.from(await data.arrayBuffer());
  }

  const res = await fetch(fileUrl);
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

function extractStoragePath(fileUrl: string): string | null {
  const marker = "/storage/v1/object/public/documents/";
  const idx = fileUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(fileUrl.slice(idx + marker.length));
}
