"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import {
  Check,
  FileText,
  Loader2,
  Upload as UploadIcon,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatBytes } from "@/lib/utils";

type StepStatus = "pending" | "running" | "done" | "error";
type Step = {
  key: "upload" | "extract" | "analyze" | "save";
  label: string;
  status: StepStatus;
};

const ACCEPTED = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "text/plain": [".txt"],
};
const MAX_BYTES = 10 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [steps, setSteps] = useState<Step[]>([
    { key: "upload", label: "Uploading file", status: "pending" },
    { key: "extract", label: "Extracting text", status: "pending" },
    { key: "analyze", label: "Analyzing with AI", status: "pending" },
    { key: "save", label: "Saving", status: "pending" },
  ]);

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    if (rejected.length > 0) {
      const reason = rejected[0]?.errors?.[0]?.message ?? "File was rejected.";
      toast.error(reason);
      return;
    }
    if (accepted[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxFiles: 1,
    maxSize: MAX_BYTES,
    disabled: submitting,
  });

  const setStep = (key: Step["key"], status: StepStatus) =>
    setSteps((prev) =>
      prev.map((s) => (s.key === key ? { ...s, status } : s))
    );

  const handleSubmit = async () => {
    if (!file) return;
    setSubmitting(true);
    try {
      // 1. Upload
      setStep("upload", "running");
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) throw new Error(await readError(uploadRes));
      const { fileUrl, fileName, fileType } = await uploadRes.json();
      setStep("upload", "done");

      // 2. Extract
      setStep("extract", "running");
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl, fileType }),
      });
      if (!extractRes.ok) throw new Error(await readError(extractRes));
      const { text } = await extractRes.json();
      if (!text || text.trim().length === 0) {
        throw new Error("No readable text was found in the file.");
      }
      setStep("extract", "done");

      // 3. Explain
      setStep("analyze", "running");
      const explainRes = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!explainRes.ok) throw new Error(await readError(explainRes));
      const { explanation } = await explainRes.json();
      setStep("analyze", "done");

      // 4. Save
      setStep("save", "running");
      const saveRes = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fileName,
          file_url: fileUrl,
          extracted_text: text,
          ai_explanation: explanation,
        }),
      });
      if (!saveRes.ok) throw new Error(await readError(saveRes));
      const { id } = await saveRes.json();
      setStep("save", "done");

      router.push(`/document/${id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      toast.error(message);
      setSteps((prev) =>
        prev.map((s) => (s.status === "running" ? { ...s, status: "error" } : s))
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="container max-w-3xl py-10">
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to dashboard
        </Link>
      </div>

      <h1 className="text-3xl font-semibold tracking-tight">
        Upload a document
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        PDF, DOCX, or TXT. Up to 10MB.
      </p>

      <Card className="mt-8">
        <CardContent className="p-6">
          {!file ? (
            <div
              {...getRootProps()}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-16 text-center transition-colors",
                isDragActive
                  ? "border-foreground/50 bg-muted/40"
                  : "border-border hover:bg-muted/30"
              )}
            >
              <input {...getInputProps()} />
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <UploadIcon className="h-5 w-5" />
              </div>
              <div className="text-sm">
                <span className="font-medium">Click to choose</span> or drag a
                file here
              </div>
              <div className="text-xs text-muted-foreground">
                PDF, DOCX, TXT · up to 10MB
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{file.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatBytes(file.size)}
                    </div>
                  </div>
                </div>
                {!submitting && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setFile(null)}
                    aria-label="Remove file"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {submitting && (
                <div className="space-y-2 rounded-lg border p-4">
                  {steps.map((step) => (
                    <StepRow key={step.key} step={step} />
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={handleSubmit} disabled={submitting} size="lg">
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing
                    </>
                  ) : (
                    <>Analyze document</>
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <StepIcon status={step.status} />
      <span
        className={cn(
          step.status === "done" && "text-foreground",
          step.status === "running" && "text-foreground",
          step.status === "pending" && "text-muted-foreground",
          step.status === "error" && "text-destructive"
        )}
      >
        {step.label}
      </span>
    </div>
  );
}

function StepIcon({ status }: { status: StepStatus }) {
  if (status === "running") {
    return <Loader2 className="h-4 w-4 animate-spin text-foreground" />;
  }
  if (status === "done") {
    return (
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="h-3 w-3" />
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
        <X className="h-3 w-3" />
      </span>
    );
  }
  return <span className="h-4 w-4 rounded-full border border-border" />;
}

async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.error ?? `Request failed (${res.status}).`;
  } catch {
    return `Request failed (${res.status}).`;
  }
}
