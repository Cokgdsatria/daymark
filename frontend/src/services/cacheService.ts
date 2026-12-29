import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './apiClient';

const CACHE_PREFIX = 'daymark:v1:';

type CacheEnvelope<T> = {
    data: T;
    syncedAt: number;
};

export type CachedResult<T> = {
    data: T;
    fromCache: boolean;
    syncedAt: number | null;
};

let activeCacheUserId: string | null = null;

export function setCacheUserId(userId: string | null): void {
    activeCacheUserId = userId;
}

function buildKey(scopeKey: string): string {
    const uid = activeCacheUserId ?? 'anon';
    return `${CACHE_PREFIX}${uid}:${scopeKey}`;
}

export async function saveCache<T>(scopeKey: string, data: T): Promise<number> {
    const syncedAt = Date.now();
    const payload: CacheEnvelope<T> = { data, syncedAt };
    try {
        await AsyncStorage.setItem(buildKey(scopeKey), JSON.stringify(payload));
    } catch {
        // Abaikan error penyimpanan agar tidak mengganggu alur utama
    }
    return syncedAt;
}

export async function loadCache<T>(scopeKey: string): Promise<CacheEnvelope<T> | null> {
    try {
        const raw = await AsyncStorage.getItem(buildKey(scopeKey));
        if (!raw) return null;
        return JSON.parse(raw) as CacheEnvelope<T>;
    } catch {
        return null;
    }
}

export async function clearUserCaches(userId: string | null): Promise<void> {
    if (!userId) return;
    const prefix = `${CACHE_PREFIX}${userId}:`;
    try {
        const keys = await AsyncStorage.getAllKeys();
        const userKeys = keys.filter((k) => k.startsWith(prefix));
        if (userKeys.length > 0) {
            await AsyncStorage.multiRemove(userKeys);
        }
    } catch {
        // Abaikan error pembersihan cache
    }
}

export async function fetchWithOfflineCache<T>(
    scopeKey: string,
    fetcher: () => Promise<T>
): Promise<CachedResult<T>> {
    try {
        const fresh = await fetcher();
        const syncedAt = Date.now();
        void saveCache(scopeKey, fresh);
        return { data: fresh, fromCache: false, syncedAt };
    } catch (err) {
        const isNetworkFailure = err instanceof ApiError && err.status === 0;
        if (isNetworkFailure) {
            const cached = await loadCache<T>(scopeKey);
            if (cached !== null) {
                return {
                    data: cached.data,
                    fromCache: true,
                    syncedAt: cached.syncedAt,
                };
            }
        }
        throw err;
    }
}