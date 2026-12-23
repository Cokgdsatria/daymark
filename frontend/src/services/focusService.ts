import { apiClient } from './apiClient';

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