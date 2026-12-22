# RA-Finance (M-Finance)

Personal finance manager with a **decoupled Monorepo architecture**:

- **Frontend (`frontend/`)**: React + Vite + TypeScript + Tailwind CSS + TanStack Query + `@supabase/supabase-js`
- **Backend (`backend/`)**: Go 1.22+ (`chi`, `pgxpool` with `SimpleProtocol`, Supabase JWT HS256 / JWKS ES256 auth)
- **Database & Auth (`supabase/`)**: Supabase PostgreSQL + Row Level Security + automatic balance-maintenance triggers

---

## Monorepo Structure

```text
RA-Finance/
├── backend/                  # Go REST API (/api/v1) on port 8080
│   ├── cmd/api/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── model/
│   │   ├── repository/
│   │   ├── service/
│   │   └── handler/
│   ├── .env.example
│   └── go.mod
├── frontend/                 # React + Vite SPA on port 5173
│   ├── public/               # Audited bank, e-wallet, and card assets
│   ├── src/
│   │   ├── api/              # HTTP client wrapper (auto Bearer JWT)
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── types/
│   ├── .env.example
│   ├── vite.config.ts
│   └── package.json
├── supabase/
│   └── migrations/           # Audited SQL schema & triggers
└── README.md
```

---

## 1. Prerequisites

- **Go 1.22+**
- **Node.js 18+** and **npm**
- A **Supabase** project ([supabase.com](https://supabase.com))

---

## 2. Database Setup (Supabase)

Open your Supabase project's **SQL Editor** and run the migrations in order:

1. [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) — creates `accounts`, `categories`, `transactions`, `budgets`, RLS policies, `trg_transaction_balance` trigger, and `handle_new_user()` starter seeding.
2. [`supabase/migrations/0003_add_account_number.sql`](supabase/migrations/0003_add_account_number.sql) — adds `account_number` on `accounts`.
3. [`supabase/migrations/0004_profiles.sql`](supabase/migrations/0004_profiles.sql) — adds `public.profiles` for `/api/v1/profile`.
4. [`supabase/migrations/0005_profile_cycle_start_day.sql`](supabase/migrations/0005_profile_cycle_start_day.sql) — adds `cycle_start_day` on `public.profiles` for customizable payday/monthly cycle resets.
5. [`supabase/migrations/0004_performance_indexes.sql`](supabase/migrations/0004_performance_indexes.sql) — adds composite performance indexes across `transactions`, `accounts`, `budgets`, and `categories`, followed by `ANALYZE`. Run the contents of this file in **Supabase SQL Editor** (or via `psql`) to optimize query latency.
6. [`supabase/migrations/0006_prevent_negative_balance.sql`](supabase/migrations/0006_prevent_negative_balance.sql) — updates `handle_transaction_balance()` trigger to guarantee wallet balances cannot go negative from expenses, transfers, or income deletions.
7. [`supabase/migrations/0007_add_category_expense_nature.sql`](supabase/migrations/0007_add_category_expense_nature.sql) — adds `expense_nature` (`spending_limit` vs `fixed_bill`) on `public.categories` and updates `handle_new_user()` starter seeding.
8. [`supabase/migrations/0008_integrity_and_performance.sql`](supabase/migrations/0008_integrity_and_performance.sql) — fixes the `UPDATE` balance-guard trigger (`IS DISTINCT FROM` + credit account policy), adds `is_archived` & active wallet index on `public.accounts`, adds keyset pagination & `pg_trgm` search indexes on `public.transactions`, and runs `ANALYZE`.

*(Note: `00_init_schema.sql` is an archived no-op superseded by `0001_init.sql`.)*

In **Authentication → URL Configuration**, add your frontend URL and email confirmation callback:

```text
http://localhost:5173/**
http://localhost:5173/auth/confirm
```

---

## 3. Environment Configuration

### Backend (`backend/.env`)

```bash
cp backend/.env.example backend/.env
```

```dotenv
PORT=8080
DATABASE_URL=postgresql://postgres.YOUR-PROJECT-REF:YOUR-DB-PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
SUPABASE_JWT_SECRET=your-supabase-jwt-secret
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
ALLOWED_ORIGINS=http://localhost:5173
REQUEST_TIMEOUT=15s
```

### Frontend (`frontend/.env`)

```bash
cp frontend/.env.example frontend/.env
```

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
VITE_API_BASE_URL=/api/v1
```

---

## 4. Running Locally (Native Terminal, No Docker/Nginx)

Open two terminal windows:

**Terminal 1 — Backend Go (port `8080`):**

```bash
cd backend
go run ./cmd/api
```

**Terminal 2 — Frontend React + Vite (port `5173`):**

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite automatically proxies `/api/*` requests to `http://localhost:8080`.

---

## 5. Verification & Build Commands

**Backend:**

```bash
cd backend
go mod tidy && go vet ./... && go test -v ./... && go build -o /tmp/ra-finance-api ./cmd/api
```

**Frontend:**

```bash
cd frontend
npm install && npx tsc --noEmit && npm run build
```

---

## 6. Deployment Notes

- **Frontend (`frontend/`)**: Deploy to Vercel or Cloudflare Pages (`npm run build`, output `dist/`). Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_BASE_URL=https://your-backend-domain.com/api/v1`. Ensure SPA fallback rewrites all routes to `index.html`.
- **Backend (`backend/`)**: Deploy to Railway, Render, or a VPS (`go build -o server ./cmd/api`). Set `PORT`, `DATABASE_URL` (Supavisor port `6543` supported via `SimpleProtocol`), `SUPABASE_JWT_SECRET`, `SUPABASE_URL`, and `ALLOWED_ORIGINS=https://your-frontend-domain.com`.
