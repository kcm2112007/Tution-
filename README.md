# Teacher Business Manager

A full-stack web app for private tutors and coaching centres to manage students, attendance, fees, expenses, homework, exams, and results from one dashboard.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL (Supabase), and NextAuth.

---

## What's included

- **Auth** — email/password login & registration (NextAuth Credentials provider), forgot-password flow (email sending is stubbed — see below)
- **Dashboard** — live stats (students, attendance, pending fees, net profit), income/expense chart, attendance donut, upcoming exams, pending homework
- **Students** — add/edit/search/soft-delete, per-student profile with attendance history and payment history
- **Attendance** — daily present/absent/late marking, bulk save, "mark all present"
- **Fee Management** — fee records, status filters, mark-as-paid with auto-generated receipt numbers, one-click WhatsApp reminders
- **Expenses** — category-tagged expense tracking with a breakdown chart
- **Homework** — create/edit/delete per batch, WhatsApp reminder button
- **Exams** — create exams (unit test / mock test / final), enter marks, automatic grade + rank calculation
- **Result Cards** — generate a PDF report card per student for any exam
- **Reports** — export Students, Fees, and Expenses as PDF or Excel
- **Settings** — coaching profile, dark/light theme, JSON data backup/export

## What needs wiring before production use

These are intentionally left as clear extension points rather than guessed at:

- **Email delivery** for the forgot-password flow (`src/app/api/forgot-password/route.ts`) — plug in Resend, Postmark, or SendGrid
- **File uploads** for student photos and homework attachments — wire up Supabase Storage (`NEXT_PUBLIC_SUPABASE_URL` / keys are already in `.env.example`)
- **WhatsApp integration** currently opens `wa.me` links with a pre-filled message (no API key required, works immediately). For automated/bulk sending, swap in the WhatsApp Business API or Twilio
- **Role-based access** (Parent/Student logins) — the schema has a `Role` enum ready; only the Teacher flow is wired into the UI

---

## 1. Prerequisites

- Node.js 18.18+ and npm
- A [Supabase](https://supabase.com) project (free tier is enough) for PostgreSQL + Storage
- A [Vercel](https://vercel.com) account for deployment (optional but recommended)

## 2. Local setup

```bash
git clone <your-repo-url>
cd teacher-business-manager
npm install
cp .env.example .env
```

Fill in `.env`:

- `DATABASE_URL` / `DIRECT_URL` — from Supabase → Project Settings → Database → Connection string (use the "Transaction" pooler for `DATABASE_URL` and "Session"/direct for `DIRECT_URL`)
- `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
- `NEXTAUTH_URL` — `http://localhost:3000` for local dev
- Supabase Storage keys — from Project Settings → API (only needed once you wire up file uploads)

Then:

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run seed      # optional: creates a demo account + sample data
npm run dev
```

Demo login after seeding: `teacher@example.com` / `password123`

## 3. Deploying to Vercel

1. Push this repo to GitHub.
2. Import the repo in Vercel.
3. Add the same environment variables from `.env` in Vercel → Settings → Environment Variables.
4. Vercel will run `next build` automatically. Add a **Build Command override** of `prisma generate && next build` if Prisma Client isn't picked up automatically (Vercel usually detects this via the `postinstall` hook — see below).
5. Run migrations against your production database once, from your local machine:
   ```bash
   DATABASE_URL="<your-prod-url>" DIRECT_URL="<your-prod-direct-url>" npx prisma migrate deploy
   ```

Add this to `package.json` if Prisma Client generation doesn't run automatically on Vercel:

```json
"scripts": {
  "postinstall": "prisma generate"
}
```

## 4. Project structure

```
src/
  app/
    (auth)/login, register, forgot-password       — public auth pages
    (dashboard)/                                   — protected app (sidebar + topbar layout)
      dashboard/     students/     attendance/
      fees/          expenses/     homework/
      exams/         results/      reports/
      settings/
    api/                                            — Next.js API routes (REST-style, session-protected)
  components/
    ui/          — base design-system primitives (Button, Card, Table, Dialog, etc.)
    dashboard/   — sidebar, topbar, charts, stat cards
    students/    — student form dialog
    fees/        — fee form dialog
    providers/   — theme + session providers
  lib/           — prisma client, auth config, utils
prisma/
  schema.prisma  — full data model
  seed.ts        — demo data generator
```

## 5. Data model

See `prisma/schema.prisma`. Every record (students, fees, expenses, homework, exams) is scoped to a `teacherId`, so the app is multi-tenant safe — each teacher only ever sees their own data. Deleting a student is a **soft delete** (`active: false`) so historical attendance/fee/result records are preserved.

## 6. Notes on auth

The spec suggested Clerk or Firebase Auth. This build uses **NextAuth with a Credentials provider** instead, because it works entirely with your own Postgres database and requires no third-party account to run locally or evaluate. If you'd rather use Clerk:

1. `npm install @clerk/nextjs`
2. Replace `src/lib/auth.ts` and the `(auth)` pages with Clerk's `<SignIn />` / `<SignUp />` components
3. Replace `getServerSession(authOptions)` calls in API routes and layouts with Clerk's `auth()` helper

## 7. Known limitations

- Report cards render one PDF per student (client-side generation via jsPDF) — batch/zip export isn't implemented yet
- The "Profit Report" in Reports currently points you to Students/Fees/Expenses exports individually; a combined P&L export can be added by joining those three queries server-side
- No offline support / service worker yet
