import { apiClient } from './apiClient';
import { CachedResult, fetchWithOfflineCache } from './cacheService';

export type Reflection = {
    id: string;
    user_id: string;
    reflection_date: string;
    went_well: string | null;
    felt_heavy: string | null;
    adjust_tomorrow: string | null;
    created_at: string;
    updated_at: string;
};

export type UpsertReflectionPayload = {
    went_well: string;
    felt_heavy: string;
    adjust_tomorrow: string;
};

export async function fetchReflectionByDate(dateYmd: string): Promise<Reflection> {
    const cleanDate = encodeURIComponent(dateYmd.slice(0, 10));
    const res = await apiClient.get<{ data: Reflection }>(`/api/v1/reflections/${cleanDate}`);
    return res.data;
}

export async function saveReflectionByDate(
    dateYmd: string,
    payload: UpsertReflectionPayload
): Promise<{ message: string; data: Reflection }> {
    const cleanDate = encodeURIComponent(dateYmd.slice(0, 10));
    return apiClient.put<{ message: string; data: Reflection }>(
        `/api/v1/reflections/${cleanDate}`,
        payload
    );
}

export async function fetchReflectionsByRange(
    fromYmd: string,
    toYmd: string
): Promise<Reflection[]> {
    const from = encodeURIComponent(fromYmd.slice(0, 10));
    const to = encodeURIComponent(toYmd.slice(0, 10));
    const res = await apiClient.get<{ data: Reflection[] }>(
        `/api/v1/reflections?from=${from}&to=${to}`
    );
    return res.data ?? [];
}

export async function fetchReflectionByDateCached(
    dateYmd: string
): Promise<CachedResult<Reflection>> {
    const clean = dateYmd.slice(0, 10);
    return fetchWithOfflineCache(`reflection:date:${clean}`, () =>
        fetchReflectionByDate(clean)
    );
}

export async function fetchReflectionsByRangeCached(
    fromYmd: string,
    toYmd: string
): Promise<CachedResult<Reflection[]>> {
    const cleanFrom = fromYmd.slice(0, 10);
    const cleanTo = toYmd.slice(0, 10);
    return fetchWithOfflineCache(`reflection:range:${cleanFrom}:${cleanTo}`, () =>
        fetchReflectionsByRange(cleanFrom, cleanTo)
    );
}