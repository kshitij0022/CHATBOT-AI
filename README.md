# DocSense

Upload a PDF, Word, or text file and DocSense will extract the content and explain — in plain language — what the writer is trying to say. Built with Next.js 14 (App Router), TypeScript, Tailwind, shadcn/ui, Clerk, Supabase, and the Anthropic API.

This is **Phase 1**: file upload, text extraction, and AI explanation. No editor or voice features yet.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Clerk for authentication
- Supabase for storage and the `documents` table
- Anthropic (`claude-sonnet-4-6`) for the analysis
- `pdf-parse` (PDF) and `mammoth` (DOCX) for text extraction

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example and fill in each value:

```bash
cp .env.local.example .env.local
```

You'll need accounts on:

- **Anthropic** — for `ANTHROPIC_API_KEY`
- **Clerk** — for `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`
- **Supabase** — for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`

> Supabase's new key format uses `sb_publishable_...` for the anon key and `sb_secret_...` for the service role key. The SDK accepts both formats.

### 3. Set up Supabase

In your Supabase project:

1. Open the **SQL editor** and run [`supabase/schema.sql`](./supabase/schema.sql) to create the `documents` table.
2. Open **Storage** and create a **public** bucket named `documents`. (Or run the optional `insert into storage.buckets ...` statement at the bottom of `schema.sql`.)

All API routes use the service-role key, so Row Level Security isn't required for Phase 1 — but you can add it later as a defence-in-depth layer.

### 4. Set up Clerk

In your Clerk dashboard, add the following redirect URLs (or the equivalent for your deployed domain):

- After sign in: `/dashboard`
- After sign up: `/dashboard`

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How it works

1. **Upload** — `POST /api/upload` writes the file to Supabase Storage at `documents/{userId}/{timestamp}-{filename}`.
2. **Extract** — `POST /api/extract` downloads the file and runs `pdf-parse`, `mammoth`, or a plain UTF-8 read depending on the file type.
3. **Explain** — `POST /api/explain` sends the extracted text to Claude with a structured-markdown prompt.
4. **Save** — `POST /api/documents` writes the row to Supabase.
5. **View** — `/document/[id]` renders the extracted text alongside the markdown explanation.

## Limits

- Files up to 10 MB
- `.pdf`, `.docx`, `.txt` only
- Up to 120,000 characters are sent to the model per request

## Scripts

| Command         | Description           |
| --------------- | --------------------- |
| `npm run dev`   | Start the dev server  |
| `npm run build` | Production build      |
| `npm run start` | Run the prod build    |
| `npm run lint`  | Run ESLint            |
