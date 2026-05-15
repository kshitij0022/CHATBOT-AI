import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: { id: string };
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createSupabaseAdminClient();
  const { data: doc, error } = await supabase
    .from("documents")
    .select("id, title, extracted_text, ai_explanation, created_at, user_id")
    .eq("id", params.id)
    .single();

  if (error || !doc) notFound();
  if (doc.user_id !== userId) {
    return (
      <div className="container py-20 text-center">
        <h1 className="text-2xl font-semibold">Not allowed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have access to this document.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm underline"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to dashboard
          </Link>
          <h1 className="mt-2 truncate text-2xl font-semibold tracking-tight">
            {doc.title}
          </h1>
          <div className="mt-1 text-xs text-muted-foreground">
            Uploaded {formatDate(doc.created_at)}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex h-[70vh] flex-col">
          <CardHeader>
            <CardTitle className="text-base">Extracted text</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0">
            <div className="h-full overflow-auto px-6 pb-6">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground/90">
                {doc.extracted_text}
              </pre>
            </div>
          </CardContent>
        </Card>

        <Card className="flex h-[70vh] flex-col">
          <CardHeader>
            <CardTitle className="text-base">AI explanation</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0">
            <div className="prose-doc h-full overflow-auto px-6 pb-6 text-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {doc.ai_explanation}
              </ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
