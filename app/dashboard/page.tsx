import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { FileText, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type DocumentRow = {
  id: string;
  title: string;
  created_at: string;
};

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const documents: DocumentRow[] = error ? [] : data ?? [];

  return (
    <div className="container py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Your documents
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything you&apos;ve uploaded and analyzed with DocSense.
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">
            <Upload className="h-4 w-4" />
            Upload document
          </Link>
        </Button>
      </div>

      {error ? (
        <Card className="mt-10">
          <CardContent className="p-6 text-sm text-muted-foreground">
            We couldn&apos;t load your documents. Check that Supabase is
            configured and the <code>documents</code> table exists.
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <Link
              key={doc.id}
              href={`/document/${doc.id}`}
              className="group"
            >
              <Card className="h-full transition-colors group-hover:border-foreground/30">
                <CardContent className="flex h-full flex-col gap-4 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="line-clamp-2 font-medium">{doc.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatDate(doc.created_at)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="mt-10">
      <CardContent className="flex flex-col items-center gap-4 p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <FileText className="h-6 w-6" />
        </div>
        <div>
          <div className="font-semibold">No documents yet</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload your first PDF, DOCX, or TXT to get started.
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">
            <Upload className="h-4 w-4" />
            Upload document
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
