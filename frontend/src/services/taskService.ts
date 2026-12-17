import { apiClient } from './apiClient';

export type TaskCategory = 'Belajar' | 'Kesehatan' | 'Relasi' | 'Me-Time';
export type TaskRole = 'Prioritas Utama' | 'Aktivitas Pendukung';
export type TaskStatus = 'belum dimulai' | 'sedang dikerjakan' | 'selesai' | 'ditunda';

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