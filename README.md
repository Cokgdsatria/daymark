<div align="center">
  <img src="docs/daymark-logo.png" alt="DAYMARK Logo" height="90" />
  <p><em>Calm &amp; guilt-free daily planning — max 3 priorities, 4 life pillars</em></p>

  <p>
    <a href="docs/API.md">
      <img src="https://img.shields.io/badge/API%20Docs-17%20Endpoints-58CC02?style=flat" alt="API Docs" />
    </a>
    <a href="https://github.com/Cokgdsatria/daymark/stargazers">
      <img src="https://img.shields.io/github/stars/Cokgdsatria/daymark?style=social" alt="GitHub Stars" />
    </a>
    <img src="https://img.shields.io/badge/Go-1.27%20%7C%20Gin-00ADD8?logo=go&logoColor=white" alt="Go Gin" />
    <img src="https://img.shields.io/badge/Expo-React%20Native-1E293B?logo=expo&logoColor=white" alt="Expo React Native" />
    <img src="https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
    <a href="docs/DEPLOY.md">
      <img src="https://img.shields.io/badge/Docker-HTTPS%20Ready-2496ED?logo=docker&logoColor=white" alt="Docker Ready" />
    </a>
  </p>
</div>

**DAYMARK** adalah aplikasi mobile *daily planning*, *focus timer*, dan refleksi harian berbasis pendekatan **tenang dan tidak menghakimi (*calm & guilt-free productivity*)**. Alih-alih mendorong daftar tugas tanpa batas atau mekanisme penalti/streak, DAYMARK membantu pengguna memfokuskan energi pada **maksimal 3 Prioritas Utama per hari** sambil menjaga keseimbangan **4 Pilar Kehidupan** (*Belajar*, *Kesehatan*, *Relasi*, dan *Me-Time*).

---

## Fitur Utama (MVP)

- **Batas 3 Prioritas Utama + Aktivitas Pendukung:** Server menjaga kuota maksimal 3 Prioritas Utama per hari menggunakan transaksi & *advisory lock* PostgreSQL (`pg_advisory_xact_lock`), sedangkan aktivitas ringan dapat masuk sebagai *Aktivitas Pendukung* tanpa beban.
- **Tukar Prioritas & Penjadwalan Fleksibel:** Menukar slot prioritas dengan aktivitas pendukung, mengatur urutan prioritas, atau menggeser jadwal (*reschedule*) tanpa duplikasi data.
- **Timer Fokus Akurat + Mode Sesi Tenang:** Hitung mundur berbasis timestamp (`AppState` background sync & pemulihan sesi), pilihan *Selesaikan Sesi* vs *Akhiri Lebih Awal* tanpa memaksa tugas selesai (BR-06), serta layar *Mode Sesi Tenang* minim distraksi.
- **Refleksi Harian Parsial & Keseimbangan 4 Pilar:** 3 prompt refleksi opsional (*berjalan baik*, *terasa berat*, *penyesuaian besok*), riwayat mingguan, dan rekap aktivitas 4 pilar berbahasa netral.
- **Mode Offline (Read-Only Cache):** Data profil, rencana, refleksi, dan ringkasan mingguan tetap dapat dibaca saat koneksi terputus menggunakan `AsyncStorage` dengan tombol aksi dinonaktifkan sementara.
- **Preferensi, Keamanan, & Aksesibilitas:** Autentikasi Supabase + kunci biometrik (Face ID / Touch ID), opsi tema *Terang Tenang* & *Kontras*, pesan *Daily Encouragement* kontekstual, label aksesibilitas (*screen reader*), target sentuh ≥ 44 pt, ekspor data JSON, serta hapus seluruh data akun.

---

## Tech Stack

### Backend (`backend/`)
- **Bahasa & Framework:** Go (`1.27`) + **Gin** (`github.com/gin-gonic/gin`)
- **Database & ORM:** PostgreSQL (**Supabase**) + **GORM** (`gorm.io/gorm`, `gorm.io/driver/postgres`)
- **Autentikasi & Keamanan:** Supabase Auth JWT (`ES256`/`RS256`) diverifikasi via **JWKS** (`github.com/golang-jwt/jwt/v5`), query terparameter, dan *advisory lock* PostgreSQL
- **Observability:** Structured JSON logging (`log/slog`) + `X-Request-ID`
- **Containerization:** Docker multi-stage build (`backend/Dockerfile`)

### Frontend (`frontend/`)
- **Framework Mobile:** **React Native** + **Expo** (`~58.1.2`) + **TypeScript** (`strict: true`)
- **Navigasi:** `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **Auth & Storage Lokal:** `@supabase/supabase-js`, `expo-secure-store` (dengan chunking otomatis), `expo-local-authentication` (Face ID / Biometrik), `@react-native-async-storage/async-storage` (offline cache)
- **UI & Ikon:** Komponen custom ringan + `@expo/vector-icons` (`Ionicons`)

---

## Struktur Proyek

```text
daymark/
├── backend/
│   ├── cmd/
│   │   ├── api/                # Entrypoint HTTP server Go (:8080)
│   │   └── e2e/                # CLI verifikasi E2E, isolasi user, & concurrency lock
│   ├── config/                 # Koneksi PostgreSQL + GORM AutoMigrate
│   ├── internal/
│   │   ├── balance/            # Ringkasan keseimbangan 4 pilar mingguan
│   │   ├── focus/              # Siklus sesi fokus (start/pause/resume/finish)
│   │   ├── middleware/         # Verifikasi JWT JWKS & request logger
│   │   ├── profile/            # Profil, preferensi, ekspor JSON, & hapus data
│   │   ├── reflection/         # Refleksi harian parsial & riwayat rentang tanggal
│   │   ├── task/               # CRUD tugas, batas 3 prioritas, promote, reschedule
│   │   └── utils/              # Helper UUID
│   ├── migrations/             # Skema SQL awal (000001_init_schema.sql)
│   ├── Dockerfile              # Multi-stage Docker build untuk deploy HTTPS
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/         # Header, TaskCard, CalendarModal, CalmSessionModal, dll.
│   │   ├── constants/          # Palet warna standar & high-contrast, radius, spacing
│   │   ├── context/            # AuthContext (sesi Supabase, biometrik, profil)
│   │   ├── hooks/              # useTaskActions, useThemeColors
│   │   ├── navigation/         # RootNavigator & tab utama
│   │   ├── screens/            # Dashboard, Plan, AddTask, Focus, Reflection, Settings, Auth
│   │   ├── services/           # apiClient, cacheService, & service per modul API
│   │   └── utils/              # Helper tanggal & Daily Encouragement
│   └── .env.example
└── docs/
    ├── API.md                  # Dokumentasi lengkap seluruh endpoint REST API
    ├── DEPLOY.md               # Panduan deploy backend HTTPS gratis & build frontend
    └── daymark-logo.png        # Logo utama DAYMARK untuk README
```

---

## Environment Variables

### Backend (`backend/.env`)
Salin dari [backend/.env.example](backend/.env.example):

| Variabel | Wajib | Contoh / Keterangan |
| --- | --- | --- |
| `DB_URL` | Ya | Connection string PostgreSQL Supabase (Transaction/Session Pooler) |
| `SUPABASE_URL` | Ya | URL project Supabase, mis. `https://<PROJECT_REF>.supabase.co` |
| `PORT` | Tidak | Port HTTP server Go (default: `8080`) |

### Frontend (`frontend/.env`)
Salin dari [frontend/.env.example](frontend/.env.example):

| Variabel | Wajib | Contoh / Keterangan |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Ya | Base URL backend Go (mis. `http://<IP_LOKAL>:8080` atau `https://<APP>.onrender.com`) |
| `EXPO_PUBLIC_SUPABASE_URL` | Ya | URL project Supabase (`https://<PROJECT_REF>.supabase.co`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Ya | Publishable / Anon key Supabase (bukan `service_role` atau `sb_secret`) |

---

## Setup & Menjalankan Secara Lokal

### 1. Persiapan Database
Jalankan skrip [backend/migrations/000001_init_schema.sql](backend/migrations/000001_init_schema.sql) di SQL Editor Supabase (atau biarkan `AutoMigrate` pada startup backend membuat skema tabel).

### 2. Menjalankan Backend Go
```powershell
cd backend
cp .env.example .env
# Isi DB_URL dan SUPABASE_URL di backend/.env

go mod download
go run ./cmd/api
```
Server akan aktif di `http://localhost:8080` (`GET /healthz`).

### 3. Menjalankan Frontend Expo
```powershell
cd frontend
cp .env.example .env
# Isi EXPO_PUBLIC_API_URL, EXPO_PUBLIC_SUPABASE_URL, dan EXPO_PUBLIC_SUPABASE_ANON_KEY

npm install
npx expo start -c
```
Buka menggunakan **Expo Go** di iOS/Android atau simulator. *(Pastikan `EXPO_PUBLIC_API_URL` memakai IP LAN/hotspot laptop jika menguji dari HP fisik).*

---

## Pengujian & Verifikasi Kualitas

### Unit Test & Static Check
```powershell
# Backend unit tests & Go vet
cd backend
go test ./...
go vet ./...

# Frontend TypeScript check (strict mode)
cd ..\frontend
npx tsc --noEmit
```

### Uji E2E, Isolasi User, & Concurrency Lock (`pg_advisory_xact_lock`)
Pastikan server backend sedang berjalan (`go run ./cmd/api`), lalu jalankan di terminal terpisah:
```powershell
cd backend
$env:E2E_BASE_URL="http://localhost:8080"
$env:E2E_SUPABASE_URL="https://<PROJECT_REF>.supabase.co"
$env:E2E_SUPABASE_ANON_KEY="<ANON_KEY>"
$env:E2E_EMAIL_A="<email_user_1>"
$env:E2E_PASSWORD_A="<password_user_1>"
$env:E2E_EMAIL_B="<email_user_2>"
$env:E2E_PASSWORD_B="<password_user_2>"

go run ./cmd/e2e
```

---

## Dokumentasi Lanjutan

- **Referensi Endpoint API:** [docs/API.md](docs/API.md)
- **Panduan Deploy Cloud Gratis (HTTPS) & Rilis Demo:** [docs/DEPLOY.md](docs/DEPLOY.md)
