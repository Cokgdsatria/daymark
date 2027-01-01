# Panduan Deploy Backend Gratis (HTTPS) & Persiapan Demo MVP

Dokumen ini menjelaskan cara men-deploy backend Go DAYMARK ke cloud gratis dengan **HTTPS otomatis** agar aplikasi mobile dapat diakses dari mana saja tanpa bergantung pada IP Wi-Fi/hotspot laptop.

---

## 1. Deploy Backend Go Gratis dengan Render (Docker)

File [backend/Dockerfile](../backend/Dockerfile) sudah menggunakan *multi-stage build* Alpine lengkap dengan `ca-certificates` (wajib untuk memverifikasi HTTPS JWKS Supabase) dan `tzdata` (wajib untuk timezone `Asia/Jakarta`).

### Langkah Deploy di Render (`render.com`):
1. Login ke [Render](https://render.com) menggunakan akun GitHub kamu.
2. Klik **New +** → **Web Service** → pilih repository `Cokgdsatria/daymark`.
3. Isi konfigurasi berikut:
   - **Name:** `daymark-api` (bebas)
   - **Root Directory:** `backend`
   - **Language / Runtime:** **Docker** (otomatis membaca `backend/Dockerfile`)
   - **Instance Type:** **Free**
4. Pada bagian **Environment Variables**, tambahkan 3 variabel ini *(ambil nilai asli dari `backend/.env` lokal)*:
   - `DB_URL` = `postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres?pgbouncer=true` *(disarankan memakai Supabase Session/Transaction Pooler IPv4 agar stabil di container cloud)*
   - `SUPABASE_URL` = `https://<PROJECT_REF>.supabase.co`
   - `PORT` = `8080`
5. Pada **Advanced** → isi **Health Check Path:** `/healthz`.
6. Klik **Create Web Service** dan tunggu proses build Docker selesai (±2–4 menit).

### Verifikasi Endpoint HTTPS
Setelah status menjadi **Live**, buka URL publik dari Render di browser (contoh: `https://daymark-api.onrender.com/healthz`). Jika muncul respons berikut, backend HTTPS sudah siap:
```json
{
  "status": "success",
  "message": "DAYMARK API is Running"
}
```

> **Catatan Free Tier Render:** Instance gratis akan *sleep* otomatis setelah ~15 menit tidak ada request, dan bangun kembali dalam ~30–50 detik saat request pertama masuk. Sebelum mulai presentasi/demo, buka link `/healthz` sekali di browser agar server sudah hangat (*warm*).

---

## 2. Menghubungkan Aplikasi Mobile ke Backend HTTPS

1. Ubah `frontend/.env`:
   ```env
   EXPO_PUBLIC_API_URL=https://daymark-api.onrender.com
   EXPO_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<PUBLISHABLE_KEY_SUPABASE>
   ```
2. Restart Expo dengan membersihkan cache agar env terbaru terbaca:
   ```powershell
   cd frontend
   npx expo start -c
   ```
3. Sekarang HP iPhone/Android (Expo Go) bisa terhubung menggunakan internet seluler atau Wi-Fi mana pun lewat HTTPS tanpa perlu menyalakan laptop sebagai server API.

---

## 3. (Opsional) Build Aplikasi Mandiri dengan EAS Build

Jika ingin menginstal APK Android secara mandiri tanpa Expo Go saat demo:
```powershell
npm install -g eas-cli
eas login
cd frontend
eas build -p android --profile preview
```
*(Pastikan variabel `EXPO_PUBLIC_*` ikut didaftarkan di dashboard Expo / `eas.json` jika melakukan cloud build).*

---

## 4. Alur Demo Presentasi MVP (3–5 Menit)

1. **Login & Biometrik:** Buka aplikasi → tunjukkan layar Login/Face ID + *Onboarding* konsep 3 prioritas & 4 pilar.
2. **Perencanaan 3 Prioritas (`Hari Ini` & `Rencana`):** Tambah niat baru dengan pemilih tanggal kalender penuh, tunjukkan proteksi batas `3/3` prioritas dan fitur **Tukar Prioritas** ke *Aktivitas Pendukung*.
3. **Timer Fokus & Mode Tenang:** Jalankan timer dari kartu tugas → tunjukkan **Mode Sesi Tenang** → simulasikan jeda/kunci layar → selesaikan dengan opsi *Akhiri Lebih Awal* (menunjukkan tugas tidak dipaksa selesai).
4. **Refleksi & Keseimbangan 4 Pilar:** Isi 1 dari 3 prompt refleksi secara parsial → buka tab **Ringkasan & Riwayat** untuk melihat progres 4 pilar berbahasa netral.
5. **Offline Read-Only & Pengaturan:** Matikan koneksi / server untuk menunjukkan banner **Mode Offline (Hanya Baca)**, lalu perlihatkan fitur **Tema Kontras**, **Daily Encouragement**, dan **Ekspor Data JSON**.
