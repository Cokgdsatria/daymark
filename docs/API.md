# Dokumentasi REST API — DAYMARK

Seluruh endpoint di bawah prefix `/api/v1` dilindungi autentikasi **Bearer JWT Supabase** (`ES256`/`RS256` via JWKS). `user_id` diambil langsung dari klaim `sub` pada JWT terverifikasi — client tidak perlu dan tidak boleh menentukan `user_id` pengguna lain.

**Base URL:**
- Lokal: `http://localhost:8080`
- Produksi (HTTPS): `https://<domain-deploy-anda>`

**Header Autentikasi Wajib (`/api/v1/*`):**
```http
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json
```

**Format Error Standar:**
```json
{
  "error": "Pesan kesalahan yang jelas"
}
```

Kode status umum: `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`.

---

## 1. Health Check

### `GET /healthz`
Mengecek kesiapan server API (tanpa autentikasi).

**Response (`200 OK`):**
```json
{
  "status": "success",
  "message": "DAYMARK API is Running"
}
```

---

## 2. Profil, Preferensi, Ekspor, & Hapus Data

### `GET /api/v1/me`
Mengambil profil pengguna (otomatis membuat baris profil default jika pengguna baru pertama kali mengakses API).

**Response (`200 OK`):**
```json
{
  "data": {
    "id": "uuid",
    "display_name": "Satria",
    "timezone": "Asia/Jakarta",
    "theme": "calm",
    "default_focus_minutes": 25,
    "notifications_enabled": true,
    "created_at": "2026-12-01T08:00:00Z",
    "updated_at": "2026-12-15T10:00:00Z"
  }
}
```

### `PATCH /api/v1/me`
Memperbarui preferensi pengguna secara parsial (semua field opsional).

**Request Body:**
```json
{
  "display_name": "Satria",
  "timezone": "Asia/Jakarta",
  "theme": "high_contrast",
  "default_focus_minutes": 25,
  "notifications_enabled": true
}
```
- `theme`: `"calm"` | `"light"` | `"system"` | `"high_contrast"`
- `default_focus_minutes`: bilangan bulat `> 0`

**Response (`200 OK`):**
```json
{
  "message": "Pengaturan berhasil disimpan",
  "data": { "...": "profil terbarui" }
}
```

### `GET /api/v1/me/export`
Mengekspor seluruh data pengguna (profil, tugas, sesi fokus, refleksi) dalam satu dokumen JSON.

**Response (`200 OK`):**
```json
{
  "data": {
    "exported_at": "2026-12-15T12:00:00Z",
    "profile": { "...": "..." },
    "tasks": [],
    "focus_sessions": [],
    "reflections": []
  }
}
```

### `DELETE /api/v1/me`
Menghapus seluruh data pengguna (`focus_sessions`, `reflections`, `tasks`, `profiles`) dalam satu transaksi SQL.

**Response (`200 OK`):**
```json
{
  "message": "Seluruh data akun berhasil dihapus"
}
```

---

## 3. Tugas & Rencana Harian (`/api/v1/tasks`)

Nilai enum yang valid:
- `category`: `"Belajar"` | `"Kesehatan"` | `"Relasi"` | `"Me-Time"`
- `role`: `"Prioritas Utama"` | `"Aktivitas Pendukung"`
- `status`: `"belum dimulai"` | `"sedang dikerjakan"` | `"selesai"` | `"dijadwalkan ulang"`

### `POST /api/v1/tasks`
Membuat rencana baru. Jika `role = "Prioritas Utama"`, backend mengunci `(user_id, planned_date)` via `pg_advisory_xact_lock` dan menolak dengan `409 Conflict` bila slot `3/3` sudah penuh.

**Request Body:**
```json
{
  "title": "Bab 2 Skripsi: Analisis Data",
  "category": "Belajar",
  "role": "Prioritas Utama",
  "planned_date": "2026-12-21T00:00:00Z",
  "planned_minutes": 25
}
```

**Response (`201 Created`):**
```json
{
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "title": "Bab 2 Skripsi: Analisis Data",
    "category": "Belajar",
    "role": "Prioritas Utama",
    "planned_date": "2026-12-21T00:00:00Z",
    "planned_minutes": 25,
    "status": "belum dimulai",
    "position": 0,
    "created_at": "2026-12-21T07:00:00Z",
    "updated_at": "2026-12-21T07:00:00Z"
  }
}
```

### `GET /api/v1/tasks`
Mengambil daftar tugas milik pengguna yang login berdasarkan tanggal tunggal atau rentang tanggal (maksimal 31 hari).

**Query Parameters:**
- Tanggal tunggal: `?date=YYYY-MM-DD`
- Rentang tanggal: `?from=YYYY-MM-DD&to=YYYY-MM-DD`

**Response (`200 OK`):**
```json
{
  "data": [ { "...": "task object" } ]
}
```

### `GET /api/v1/tasks/:id`
Mengambil detail satu tugas. Mengembalikan `404 Not Found` jika tidak ada atau milik pengguna lain.

### `PATCH /api/v1/tasks/:id`
Mengubah tugas secara parsial (`title`, `category`, `role`, `planned_date` format `YYYY-MM-DD`, `planned_minutes`, `status`, `position`). Mengembalikan `409 Conflict` bila perubahan membuat slot Prioritas Utama melebihi 3.

**Response (`200 OK`):**
```json
{
  "message": "Tugas berhasil diperbarui",
  "data": { "...": "task terbarui" }
}
```

### `DELETE /api/v1/tasks/:id`
Menghapus tugas milik pengguna.

**Response (`200 OK`):**
```json
{
  "message": "Tugas berhasil dihapus"
}
```

### `POST /api/v1/tasks/:id/promote`
Mempromosikan *Aktivitas Pendukung* menjadi *Prioritas Utama*. Bila slot `3/3` sudah penuh dan `replace_task_id` tidak dikirim, mengembalikan `409 Conflict`; bila `replace_task_id` dikirim, kedua tugas bertukar peran dalam satu transaksi atomik.

**Request Body (opsional):**
```json
{
  "replace_task_id": "uuid-prioritas-yang-digantikan"
}
```

**Response (`200 OK`):**
```json
{
  "message": "Tugas berhasil dipromosikan menjadi Prioritas Utama"
}
```

### `POST /api/v1/tasks/:id/reschedule`
Memindahkan tugas ke tanggal lain dengan **mempertahankan `id` yang sama** tanpa membuat duplikat. Jika tugas ber-role `Prioritas Utama` dan tanggal tujuan sudah penuh `3/3`, mengembalikan `409 Conflict`.

**Request Body:**
```json
{
  "planned_date": "2026-12-22"
}
```

**Response (`200 OK`):**
```json
{
  "message": "Tugas berhasil dijadwalkan ulang",
  "data": { "...": "task terbarui" }
}
```

---

## 4. Sesi Fokus (`/api/v1/focus-sessions`)

Status sesi: `"sedang berjalan"` | `"dijeda"` | `"selesai"` | `"diakhiri lebih awal"`.

### `POST /api/v1/focus-sessions`
Memulai sesi fokus baru untuk sebuah tugas. Mengembalikan `409 Conflict` jika pengguna masih memiliki sesi berstatus `"sedang berjalan"` atau `"dijeda"`.

**Request Body:**
```json
{
  "task_id": "uuid"
}
```

**Response (`201 Created`):**
```json
{
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "task_id": "uuid",
    "started_at": "2026-12-24T06:00:00Z",
    "ended_at": null,
    "paused_seconds": 0,
    "actual_seconds": 0,
    "last_paused_at": null,
    "status": "sedang berjalan"
  }
}
```

### `POST /api/v1/focus-sessions/:id/pause`
Menjeda sesi yang sedang berjalan dan mencatat `last_paused_at`.

### `POST /api/v1/focus-sessions/:id/resume`
Melanjutkan sesi yang dijeda dan mengakumulasi selisih jeda ke `paused_seconds`.

### `POST /api/v1/focus-sessions/:id/finish`
Menyelesaikan sesi fokus, menghitung `actual_seconds` bersih dari `(ended_at - started_at) - paused_seconds`. Sesuai aturan **BR-06**, mengakhiri sesi lebih awal atau tidak menandai tugas selesai **tidak** otomatis mengubah status tugas menjadi `"selesai"`.

**Request Body:**
```json
{
  "mark_task_completed": false,
  "finish_early": true
}
```

**Response (`200 OK`):**
```json
{
  "message": "Sesi telah berakhir",
  "data": { "...": "focus_session terbarui dengan actual_seconds" }
}
```

---

## 5. Refleksi Harian (`/api/v1/reflections`)

### `GET /api/v1/reflections?from=YYYY-MM-DD&to=YYYY-MM-DD`
Mengambil daftar riwayat refleksi pada rentang tanggal (maksimal 31 hari) untuk ditampilkan di *Riwayat Refleksi*.

### `GET /api/v1/reflections/:date`
Mengambil refleksi pada tanggal tertentu (`YYYY-MM-DD`). Mengembalikan objek kosong yang aman bila user belum pernah menulis refleksi pada tanggal tersebut.

### `PUT /api/v1/reflections/:date`
Menyimpan atau memperbarui (*upsert*) refleksi secara parsial tanpa duplikat pada kombinasi `(user_id, reflection_date)`.

**Request Body:**
```json
{
  "went_well": "Berhasil fokus 25 menit tanpa cek ponsel",
  "felt_heavy": null,
  "adjust_tomorrow": "Tidur lebih awal jam 23.00"
}
```

**Response (`200 OK`):**
```json
{
  "message": "Refleksi berhasil disimpan",
  "data": { "...": "reflection object" }
}
```

---

## 6. Keseimbangan 4 Pilar (`/api/v1/summary/weekly`)

### `GET /api/v1/summary/weekly`
Menghitung rekap mingguan (Senin–Minggu) untuk 4 pilar kehidupan (*Belajar*, *Kesehatan*, *Relasi*, *Me-Time*) menggunakan timezone profil pengguna jika parameter `week_start` tidak dikirim.

**Query Parameter (opsional):** `?week_start=YYYY-MM-DD`

**Response (`200 OK`):**
```json
{
  "data": {
    "week_start": "2026-12-21",
    "week_end": "2026-12-27",
    "total_planned": 5,
    "total_completed": 3,
    "total_focus_minutes": 75,
    "pillars": [
      {
        "category": "Belajar",
        "planned_count": 2,
        "completed_count": 2,
        "session_count": 2,
        "total_focus_seconds": 3000,
        "total_focus_minutes": 50,
        "note": "Aktivitas tercatat"
      }
    ]
  }
}
```
