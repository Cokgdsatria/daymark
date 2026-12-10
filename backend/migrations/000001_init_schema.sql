CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL DEFAULT '',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
    theme VARCHAR(20) NOT NULL DEFAULT 'system',
    default_focus_minutes INT NOT NULL DEFAULT 25 CHECK (default_focus_minutes > 0),
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('Belajar', 'Kesehatan', 'Relasi', 'Me-Time')),
    role VARCHAR(50) NOT NULL CHECK (role IN ('Prioritas Utama', 'Aktivitas Pendukung')),
    planned_date DATE NOT NULL,
    planned_minutes INT NOT NULL CHECK (planned_minutes > 0),
    status VARCHAR(50) NOT NULL DEFAULT 'belum dimulai' CHECK (status IN ('belum dimulai', 'sedang dikerjakan', 'selesai', 'dijadwalkan ulang')),
    position INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON tasks (user_id, planned_date);

CREATE TABLE IF NOT EXISTS focus_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ NULL,
    paused_seconds INT NOT NULL DEFAULT 0 CHECK (paused_seconds >= 0),
    actual_seconds INT NOT NULL DEFAULT 0 CHECK (actual_seconds >= 0),
    last_paused_at TIMESTAMPTZ NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'sedang berjalan' CHECK (status IN ('sedang berjalan', 'dijeda', 'selesai', 'diakhiri lebih awal')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_focus_sessions_user ON focus_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_task ON focus_sessions (task_id);

CREATE TABLE IF NOT EXISTS reflections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    reflection_date DATE NOT NULL,
    went_well TEXT NULL,
    felt_heavy TEXT NULL,
    adjust_tomorrow TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT idx_user_date UNIQUE (user_id, reflection_date)
);