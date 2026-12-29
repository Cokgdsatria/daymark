import { apiClient } from "./apiClient";
import { CachedResult, fetchWithOfflineCache } from './cacheService';

export type PillarSummary = {
    category: string;
    planned_count: number;
    completed_count: number;
    session_count: number;
    total_focus_seconds: number;
    total_focus_minutes: number;
    note: string;
};

export type WeeklySummary = {
    week_start: string;
    week_end: string;
    total_planned: number;
    total_completed: number;
    total_focus_minutes: number;
    pillars: PillarSummary[];
};

export async function fetchWeeklySummary(weekStartYmd?: string): Promise<WeeklySummary> {
    const query = weekStartYmd
        ? `?week_start=${encodeURIComponent(weekStartYmd.slice(0, 10))}`
        : '';
    const res = await apiClient.get<{ data: WeeklySummary }>(`/api/v1/summary/weekly${query}`);
    return res.data;
}

export async function fetchWeeklySummaryCached(
    weekStartYmd?: string
): Promise<CachedResult<WeeklySummary>> {
    const key = weekStartYmd ? weekStartYmd.slice(0, 10) : 'current';
    return fetchWithOfflineCache(`balance:weekly:${key}`, () =>
        fetchWeeklySummary(weekStartYmd)
    );
}