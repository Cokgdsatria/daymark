import { apiClient } from './apiClient';
import * as SecureStore from 'expo-secure-store';

export type FocusSessionStatus  = 
    | 'sedang berjalan'
    | 'dijeda'
    | 'selesai'
    | 'diakhiri lebih awal';

export type FocusSession = {
    id: string;
    user_id: string;
    task_id: string;
    started_at: string;
    ended_at: string | null;
    paused_seconds: number;
    actual_seconds: number;
    last_paused_at: string | null;
    status: FocusSessionStatus | string;
    created_at: string;
    updated_at: string;
};

export type ActiveFocusDraft = {
    sessionId: string;
    taskId: string;
    taskTitle: string;
    plannedMinutes: number;
    totalSeconds: number;
    remainingSeconds: number;
    phase: 'running' | 'paused' | 'timeup';
    endTimeMs: number | null;
};

export type DailyFocusProgress = {
    date: string;
    focusSeconds: number;
    sessionCount: number;
};

const ACTIVE_FOCUS_DRAFT_KEY ='daymark_active_focus_draft';
const DAILY_FOCUS_PROGRESS_KEY = 'daymark_daily_focus_progress';
const CALM_AUTO_PREF_KEY ='daymark_calm_auto_enabled';

export async function startFocusSession(taskId: string): Promise<FocusSession> {
    const res = await apiClient.post<{ data: FocusSession }>('/api/v1/focus-sessions', {
        task_id: taskId,
    });
    return res.data;
}

export async function pauseFocusSession(sessionId: string):
Promise<FocusSession> {
    const res = await apiClient.post<{ data: FocusSession }>(
        `/api/v1/focus-sessions/${sessionId}/pause`
    )
    return res.data;
}

export async function resumeFocusSession(sessionId: string): Promise<FocusSession> {
    const res = await apiClient.post<{ data: FocusSession }>(
        `/api/v1/focus-sessions/${sessionId}/resume`
    );
    return res.data;
}

export async function finishFocusSession(
    sessionId: string,
    options: { markTaskCompleted: boolean; finishEarly: boolean }
): Promise<FocusSession> {
    const res = await apiClient.post<{ data: FocusSession }>(
        `/api/v1/focus-sessions/${sessionId}/finish`,
        {
            mark_task_completed: options.markTaskCompleted,
            finish_early: options.finishEarly,
        }
    );
    return res.data;
}

export async function saveActiveFocusDraft(draft: ActiveFocusDraft): Promise<void> {
    try{
        await SecureStore.setItemAsync(ACTIVE_FOCUS_DRAFT_KEY, JSON.stringify(draft));
    } catch {
        // Abaikan silently jika penyimpanan lokal sedang sibuk
    }
}

export async function loadActiveFocusDraft(): Promise<ActiveFocusDraft | null> {
    try {
        const raw = await SecureStore.getItemAsync(ACTIVE_FOCUS_DRAFT_KEY);
        if (!raw) return null;
        return JSON.parse(raw) as ActiveFocusDraft;
    } catch {
        return null;
    }
}

export async function clearActiveFocusDraft(): Promise<void> {
    try {
        await SecureStore.deleteItemAsync(ACTIVE_FOCUS_DRAFT_KEY);
    } catch {
        // Abaikan silently
    }
}

export async function loadDailyFocusProgress(todayYmd: string): Promise<DailyFocusProgress> {
    try{
        const raw = await SecureStore.getItemAsync(DAILY_FOCUS_PROGRESS_KEY);
        if (!raw) {
            return { date: todayYmd, focusSeconds: 0, sessionCount: 0};
        }
        const parsed = JSON.parse(raw) as DailyFocusProgress;
        if (parsed.date !== todayYmd) {
            return {
                date: todayYmd, focusSeconds: 0, sessionCount: 0
            };
        }
        return parsed;
    } catch{
        return { date: todayYmd, focusSeconds: 0, sessionCount: 0 };
    }
}

export async function recordDailyFocusProgress(
    todayYmd: string,
    addedSeconds: number
) : Promise<DailyFocusProgress> {
    const current = await loadDailyFocusProgress(todayYmd);
    const next: DailyFocusProgress = {
        date: todayYmd,
        focusSeconds: current.focusSeconds + Math.max(0, Math.floor(addedSeconds)),
        sessionCount: current.sessionCount + 1,
    };
    try{
        await SecureStore.setItemAsync(DAILY_FOCUS_PROGRESS_KEY, JSON.stringify(next));
    } catch{

    }
    return next
}

export async function getCalmAutoPreference(): Promise<boolean> {
    try {
        const saved = await SecureStore.getItemAsync(CALM_AUTO_PREF_KEY);
        if (saved === null) return true;
        return saved === 'true';
    } catch {
        return true;
    }
}

export async function setCalmAutoPreference(enabled: boolean): Promise<void> {
    try {
        await SecureStore.setItemAsync(CALM_AUTO_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
        // Abaikan silently
    }
}