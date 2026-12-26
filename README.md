<div align="center">

  <img src="./frontend/public/ra-logo.webp" alt="RA Finance Logo" width="76" height="76" />

  <h1>RA Finance</h1>

  <p>
    Aplikasi manajemen keuangan pribadi berbasis <strong>PWA</strong> untuk mencatat pemasukan, pengeluaran, transfer antar dompet, anggaran bulanan, dan arus kas sesuai siklus periode gajian.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-18-161b22?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-5-161b22?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-5_PWA-161b22?style=flat-square&logo=vite&logoColor=D1FE17" alt="Vite PWA" />
    <img src="https://img.shields.io/badge/Go-1.22+-161b22?style=flat-square&logo=go&logoColor=00ADD8" alt="Go 1.22+" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL-161b22?style=flat-square&logo=supabase&logoColor=3ECF8E" alt="Supabase PostgreSQL" />
  </p>

</div>

---

## Fitur Utama

- **Ringkasan Saldo & Uang Bebas:** Menampilkan total saldo gabungan seluruh dompet, sisa uang bebas di luar alokasi anggaran aktif, serta filter periode aktif maupun keseluruhan.
- **Siklus Periode Kustom & Kalender Dinamis:** Tanggal reset siklus bulanan (`cycle_start_day`) dapat diatur per akun, lengkap dengan kalender siklus interaktif yang memetakan indikator arus kas harian.
- **Grafik Arus Kas Interaktif:** Area line chart dengan tab rentang waktu (`3 Hari`, `7 Hari`, `14 Hari`) dan tooltip harian untuk memantau pemasukan, pengeluaran, dan akumulasi bersih.
- **Manajemen Dompet & Proteksi Saldo:** Mendukung dompet tunai, rekening bank, dan e-wallet lengkap dengan nomor rekening, persentase porsi saldo, riwayat per dompet, serta trigger database pencegah saldo minus.
- **Anggaran & Tagihan Tetap:** Membedakan batas jatah periode (`spending_limit`) dan kewajiban tetap (`fixed_bill`), lengkap dengan kalkulasi batas aman harian.
- **Pencatatan Transaksi & Tenor:** Pencatatan pemasukan, pengeluaran, transfer antar dompet, fitur cicilan/tenor opsional, serta filter pencarian cepat.
- **Progressive Web App (PWA):** Tampilan dark-mode first yang responsif di desktop, tablet, dan mobile (termasuk dukungan safe-area iOS).

---

## Arsitektur & Tech Stack

| Layer | Teknologi | Peran |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, TypeScript, Tailwind CSS, TanStack Query, Framer Motion, Radix UI | SPA responsif, state caching, UI komponen aksesibel, dan PWA precache |
| **Backend** | Go 1.22+, `chi`, `pgx/v5` (`pgxpool` + `SimpleProtocol`) | REST API (`/api/v1`), validasi bisnis, dan verifikasi JWT Supabase (HS256 / JWKS ES256) |
| **Database & Auth** | Supabase PostgreSQL, Row Level Security (RLS), SQL Triggers | Autentikasi pengguna, penyimpanan relasional, dan sinkronisasi saldo otomatis |

---

## Struktur Monorepo

```text
RA-Finance/
├── api/                        # Serverless entrypoint (Vercel)
├── backend/                    # Go REST API (/api/v1) di port 8080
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
├── frontend/                   # React + Vite PWA di port 5173
│   ├── public/                 # Aset logo WebP, bank, dan e-wallet
│   ├── src/
│   │   ├── api/                # HTTP client wrapper (auto Bearer JWT)
│   │   ├── components/         # Komponen dashboard, transaksi, dompet, anggaran, UI
│   │   ├── contexts/           # Auth & Notification context
│   │   ├── hooks/              # TanStack Query hooks
│   │   ├── lib/                # Formatter IDR, tanggal, dan utilitas siklus
│   │   ├── pages/              # Halaman utama & layout
│   │   └── types/              # Tipe TypeScript database & API
│   ├── .env.example
│   ├── vite.config.ts
│   └── package.json
├── supabase/
│   └── migrations/             # Migrasi skema, index performa, dan trigger saldo
├── vercel.json
└── README.md
```

---

## Panduan Setup Lokal

### 1. Prasyarat

- **Go 1.22+**
- **Node.js 18+** dan **npm**
- Proyek **Supabase** ([supabase.com](https://supabase.com))

### 2. Setup Database (Supabase)

Buka **SQL Editor** di proyek Supabase dan jalankan file migrasi secara berurutan:

| Urutan | File Migrasi | Deskripsi |
| :---: | :--- | :--- |
| 1 | [`0001_init.sql`](supabase/migrations/0001_init.sql) | Tabel `accounts`, `categories`, `transactions`, `budgets`, RLS policies, trigger saldo, dan seeding user baru |
| 2 | [`0003_add_account_number.sql`](supabase/migrations/0003_add_account_number.sql) | Menambahkan kolom `account_number` pada `accounts` |
| 3 | [`0004_profiles.sql`](supabase/migrations/0004_profiles.sql) | Menambahkan tabel `public.profiles` untuk endpoint `/api/v1/profile` |
| 4 | [`0005_profile_cycle_start_day.sql`](supabase/migrations/0005_profile_cycle_start_day.sql) | Menambahkan kolom `cycle_start_day` untuk pengaturan tanggal reset siklus per user |
| 5 | [`0004_performance_indexes.sql`](supabase/migrations/0004_performance_indexes.sql) | Composite performance indexes pada tabel utama + `ANALYZE` |
| 6 | [`0006_prevent_negative_balance.sql`](supabase/migrations/0006_prevent_negative_balance.sql) | Memperbarui trigger saldo agar saldo dompet tidak menjadi negatif |
| 7 | [`0007_add_category_expense_nature.sql`](supabase/migrations/0007_add_category_expense_nature.sql) | Menambahkan `expense_nature` (`spending_limit` / `fixed_bill`) pada `categories` |
| 8 | [`0008_integrity_and_performance.sql`](supabase/migrations/0008_integrity_and_performance.sql) | Perbaikan trigger `UPDATE`, kolom `is_archived`, keyset pagination, dan index `pg_trgm` |

> **Catatan:** `00_init_schema.sql` adalah arsip no-op yang sudah digantikan oleh `0001_init.sql`.

Di **Authentication -> URL Configuration** pada dashboard Supabase, daftarkan URL frontend lokal:

```text
http://localhost:5173/**
http://localhost:5173/auth/confirm
```

### 3. Konfigurasi Environment

**Backend (`backend/.env`):**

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

**Frontend (`frontend/.env`):**

```bash
cp frontend/.env.example frontend/.env
```

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
VITE_API_BASE_URL=/api/v1
```

### 4. Menjalankan Secara Lokal

Buka dua terminal terpisah:

```bash
# Terminal 1: Backend Go (port 8080)
cd backend
go run ./cmd/api
```

```bash
# Terminal 2: Frontend React + Vite (port 5173)
cd frontend
npm install
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173). Vite otomatis meneruskan request `/api/*` ke `http://localhost:8080`.

---

## Verifikasi & Build

**Backend:**

```bash
cd backend
go mod tidy && go vet ./... && go test -v ./... && go build -o /tmp/ra-finance-api ./cmd/api
```

**Frontend:**

```bash
cd frontend
npm install && npm run typecheck && npm run build
```

---

## Catatan Deployment

- **Frontend (`frontend/`):** Deploy ke Vercel atau Cloudflare Pages dengan perintah build `npm run build` (output `dist/`). Atur `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, dan `VITE_API_BASE_URL=https://your-backend-domain.com/api/v1`, serta pastikan SPA fallback mengarahkan semua rute ke `index.html`.
- **Backend (`backend/`):** Deploy ke Railway, Render, atau VPS (`go build -o server ./cmd/api`). Atur `PORT`, `DATABASE_URL` (port Supavisor `6543` didukung via `SimpleProtocol`), `SUPABASE_JWT_SECRET`, `SUPABASE_URL`, dan `ALLOWED_ORIGINS=https://your-frontend-domain.com`.
