import { apiClient } from './apiClient';
import { CachedResult, fetchWithOfflineCache } from './cacheService'

export type TaskCategory = 'Belajar' | 'Kesehatan' | 'Relasi' | 'Me-Time';
export type TaskRole = 'Prioritas Utama' | 'Aktivitas Pendukung';
export type TaskStatus = 'belum dimulai' | 'sedang dikerjakan' | 'selesai' | 'dijadwalkan ulang';

export const TASK_CATEGORIES: TaskCategory[] = [
    'Belajar',
    'Kesehatan',
    'Relasi',
    'Me-Time',
];

export type Task = {
    id: string;
    user_id: string;
    title: string;
    category: TaskCategory | string;
    role: TaskRole | string;
    planned_date: string;
    planned_minutes: number;
    status: TaskStatus | string;
    position: number;
    created_at: string;
    updated_at: string;
};

export type CreateTaskPayload = {
    title: string,
    category: TaskCategory;
    role: TaskRole;
    planned_date: string;
    planned_minutes: number;
    position?: number;
};

export type UpdateTaskPayload = {
    title?: string;
    category?: TaskCategory;
    role?: TaskRole;
    planned_date?: string;
    planned_minutes?: number;
    status?: TaskStatus;
    position?: number;
}

export async function fetchTasksByDate(date: string): Promise<Task []> {
    const res = await apiClient.get<{ data: Task[] }>(
        `/api/v1/tasks?date=${encodeURIComponent(date)}`
    );
    return res.data ?? [];
}

export async function fetchTasksByRange(from: string, to: string): Promise<Task[]> {
    const res = await apiClient.get<{ data: Task[] }>(
        `/api/v1/tasks?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    );
    return res.data ?? [];
}

export async function fetchTasksByDateCached(
    date: string
): Promise<CachedResult<Task[]>> {
    const clean = date.slice(0, 10);
    return fetchWithOfflineCache(`tasks:date:${clean}`, () => fetchTasksByDate(clean));
}

export async function fetchTasksByRangeCached(
    from: string,
    to: string
): Promise<CachedResult<Task[]>> {
    const cleanFrom = from.slice(0, 10);
    const cleanTo = to.slice(0, 10);
    return fetchWithOfflineCache(`tasks:range:${cleanFrom}:${cleanTo}`, () =>
        fetchTasksByRange(cleanFrom, cleanTo)
    );
}

export async function fetchTaskById(id: string): Promise<Task> {
    const res = await apiClient.get<{ data: Task }>(`/api/v1/tasks/${id}`);
    return res.data;
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
    const res = await apiClient.post<{ data: Task }>('/api/v1/tasks', {
        ...payload,
        planned_date: `${payload.planned_date.slice(0, 10)}T00:00:00Z`,
    });
    return res.data;
}

export async function updateTask(id: string, payload: UpdateTaskPayload): Promise<Task> {
    const body = {
        ...payload,
        planned_date: payload.planned_date ? payload.planned_date.slice(0, 10): undefined,
    };
    const res = await apiClient.patch<{ data: Task }>(`/api/v1/tasks/${id}`, body);
    return res.data;
}

export async function deleteTask(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/tasks/${id}`);
}

export async function rescheduleTask(id: string, plannedDate: string): Promise<Task> {
    const res = await apiClient.post<{ data: Task }>(`/api/v1/tasks/${id}/reschedule`, {
        planned_date: plannedDate.slice(0, 10),
    });
    return res.data;
}

export async function promoteTask(id: string, replaceTaskId?: string): Promise<void> {
    await apiClient.post(
        `/api/v1/tasks/${id}/promote`,
        replaceTaskId ? { replace_task_id: replaceTaskId } : {}
    );
}

export function groupTasksByRole(tasks: Task[]): {
    priorities: Task[];
    supporting: Task[];
    completedPriorityCount: number;
} {
    const priorities: Task[] = [];
    const supporting: Task[] = [];
    let completedPriorityCount = 0;

    for (const task of tasks) {
        if (task.role === 'Prioritas Utama') {
            priorities.push(task);
            if (task.status === 'selesai') {
                completedPriorityCount += 1;
            }
        } else {
            supporting.push(task);
        }
    }
    priorities.sort((a, b) => a.position - b.position);
    return { priorities, supporting, completedPriorityCount };
}