import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, FileText, Sparkles, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function HomePage() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="container py-20">
      <section className="mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered document understanding
        </div>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Understand any document in seconds.
        </h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Upload a PDF, Word, or text file. DocSense extracts the content and
          explains what the writer is trying to say — in plain language.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/sign-in">
              Get started
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/sign-up">Create an account</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto mt-20 grid max-w-5xl gap-4 sm:grid-cols-3">
        <Feature
          icon={<Upload className="h-5 w-5" />}
          title="Upload anything"
          body="PDF, DOCX, and TXT files up to 10MB."
        />
        <Feature
          icon={<FileText className="h-5 w-5" />}
          title="Extract clearly"
          body="We pull the raw text so you can review the source."
        />
        <Feature
          icon={<Sparkles className="h-5 w-5" />}
          title="Explain naturally"
          body="Claude summarizes intent, key points, and tone."
        />
      </section>
    </div>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          {icon}
        </div>
        <div className="font-semibold">{title}</div>
        <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      </CardContent>
    </Card>
  );
}
