# M-Finance

A modern, mobile-first **personal finance manager** built with Next.js 14 and Supabase. Track balances across multiple wallets, record income / expense / transfers, watch your cash flow, and keep spending in check with per-category budgets — all in a dark, GoPay-inspired interface.

<p align="center">
  <em>Dark mode · IDR / Indonesian · fully responsive (bottom nav on mobile, sidebar + analytics rail on desktop)</em>
</p>

---

## Features

- **Email / password auth** via Supabase Auth, with route protection in middleware and email-confirmation support.
- **Dashboard** — aggregated balance across all wallets, this month's income/expense, an animated 14-day cash-flow chart, and your five most recent transactions. A wallets + budgets analytics rail appears on desktop.
- **Transactions** — add / edit / delete Income, Expense and Transfer entries through a single responsive modal (bottom sheet on mobile, dialog on desktop). Filter by month or view everything, grouped by day with daily net totals.
- **Wallets** ("Dompet") — manage multiple accounts (Cash, bank, e-wallet, credit, savings) with custom icon and color, plus an opening balance.
- **Budgets** ("Anggaran") — set a monthly spending limit per expense category; progress bars fill with month-to-date spending and turn **red at 90%** of the limit.
- **Correct balances, always** — account balances are maintained by database triggers, so they stay accurate no matter how a transaction is created, edited, or deleted.
- **Row Level Security** — every row is scoped to its owner; users can only ever see and modify their own data.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS, shadcn-style UI on Radix primitives |
| Animation | Framer Motion |
| Backend | Supabase (PostgreSQL, Auth) via `@supabase/ssr` |
| Data mutations | Next.js Server Actions + Route Handlers |
| Icons / toasts | lucide-react · sonner |
| Deploy target | Vercel |

Design tokens: background `#121212`, accent / CTA `#C2F13C` (lime), typeface **Plus Jakarta Sans**.

---

## Getting started

### 1. Prerequisites

- **Node.js 18.17+** (or 20+) and npm
- A free **Supabase** project — create one at [supabase.com](https://supabase.com)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file and fill in your Supabase project values:

```bash
cp .env.local.example .env.local
```

```dotenv
# Supabase Dashboard > Project Settings > API
NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR-ANON-KEY"

# Used to build email-confirmation redirect links
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

> Only the **public** URL and **anon** key are needed. There is no service-role key or database password in this app — all access goes through Row Level Security.

### 4. Set up the database

Open your project's **SQL Editor** (Supabase Dashboard → SQL Editor → *New query*), paste the entire contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), and click **Run**.

This one script creates every table, enables Row Level Security with per-user policies, installs the balance-maintenance triggers, and sets up automatic seeding so each new user starts with a **Cash** wallet and a set of default income/expense categories.

### 5. Configure Auth (email confirmation)

In **Authentication → URL Configuration**, add your site + the confirmation route to the allowed redirect URLs:

```
http://localhost:3000/**
http://localhost:3000/auth/confirm
```

For local testing you may prefer to turn **off** "Confirm email" (Authentication → Providers → Email) so new sign-ups can log in immediately. If confirmation stays on, the app shows a "check your email" message after sign-up and the link routes through `/auth/confirm`.

### 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create an account, and you'll land on the dashboard with your seeded Cash wallet and categories ready to go.

---

## Available scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint (`next lint`) |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

---

## Project structure

```
app/
  (auth)/              # Login / signup (route group, no URL segment)
    actions.ts         #   server actions: login, signup, signOut
    login/ signup/     #   auth pages
  (dashboard)/         # Authenticated app (route group)
    layout.tsx         #   shell + shared data + transaction modal provider
    page.tsx           #   dashboard home
    transactions/      #   list page + createTransaction/update/delete actions
    accounts/          #   wallets page + account actions
    budgets/           #   budgets page + budget actions
  auth/confirm/        # email confirmation route handler
  error/               # invalid-link fallback
components/
  ui/                  # shadcn-style primitives (button, input, dialog, sheet, ...)
  dashboard/           # balance card, quick actions, cash-flow chart, widgets
  transactions/        # form, modal, list, and the app-wide modal context
  accounts/  budgets/  # feature views + forms
  layout/              # app shell, nav, user button
lib/
  data.ts              # server-side queries (numeric coercion, joins)
  format.ts            # IDR + date formatting helpers
  constants.ts         # account/category metadata, nav items
utils/supabase/        # browser client, server client, middleware session refresh
types/database.ts      # typed schema mirror
supabase/migrations/   # 0001_init.sql — run this in the SQL Editor
```

## How balances work

Rather than computing balances in application code, the schema keeps `accounts.balance` correct with a trigger:

- **Income** adds to the source account; **expense** subtracts from it.
- **Transfer** subtracts from the source and adds to the destination.
- On **update**, the old effect is reversed and the new effect applied; on **delete**, the effect is reversed.

Because this runs at the database level, balances stay consistent across every code path (and even manual edits). To adjust a wallet's balance, record a transaction — you can't edit `balance` directly once a wallet exists (an opening balance is set only at creation time).

## Data model

`accounts` · `categories` · `transactions` · `budgets`, all owned by a `user_id` and protected by RLS (`auth.uid() = user_id`). Transfers use a second `to_account_id`; a check constraint guarantees each transaction is well-formed (transfers need a distinct destination and no category; income/expense carry no destination).

---

## Deploying to Vercel

1. Push this repo to GitHub and **import** it into Vercel.
2. Add the three `NEXT_PUBLIC_*` environment variables from your `.env.local` in **Project Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your production URL (e.g. `https://your-app.vercel.app`).
3. In Supabase **Authentication → URL Configuration**, add your production URL and `/auth/confirm` to the allowed redirects.
4. Deploy. (The database migration only needs to be run once, in the SQL Editor — it isn't tied to a deploy.)

## Troubleshooting

- **Redirected to `/login` in a loop or "Sesi berakhir"** — check that the two `NEXT_PUBLIC_SUPABASE_*` values are correct and that `.env.local` was loaded (restart `npm run dev` after editing it).
- **New user has no wallet/categories** — the seeding trigger didn't run; re-run `0001_init.sql` and sign up again.
- **Email link doesn't log you in** — make sure the redirect URLs (incl. `/auth/confirm`) are allowed in Supabase and that `NEXT_PUBLIC_SITE_URL` matches the origin you're using.
- **Balances look off** — confirm the `trg_transaction_balance` trigger exists (it's created by the migration); balances are never written from app code.

## Security notes

This project intentionally uses only the anon key and relies on Row Level Security for isolation. Never commit `.env.local` or expose a service-role key in client-side code.
