import { apiClient } from './apiClient';
import { CachedResult, fetchWithOfflineCache, saveCache  } from './cacheService';

export type UserProfile = {
  id: string;
  display_name: string;
  timezone: string;
  theme: string;
  default_focus_minutes: number;
  notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export async function fetchMyProfile(): Promise<UserProfile> {
    const res = await apiClient.get<{ data: UserProfile }>('/api/v1/me');
    return res.data;
}

export async function fetchMyProfileCached(): Promise<CachedResult<UserProfile>> {
  return fetchWithOfflineCache('profile:me', () => fetchMyProfile());
}

export type UpdateProfilePayload = {
    display_name?: string;
    timezone?: string;
    theme?: 'calm' | 'light' | 'system' | 'high_contrast';
    default_focus_minutes?: number;
    notifications_enabled?: boolean;
};

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const res = await apiClient.patch<{ message: string; data: UserProfile }>(
        '/api/v1/me',
        payload
    );
    void saveCache('profile:me', res.data);
    return res.data;
}

export async function exportMyData(): Promise<Record<string, unknown>> {
    const res = await apiClient.get<{ data: Record<string, unknown> }>('/api/v1/me/export');
    return res.data;
}

export async function deleteMyData(): Promise<void> {
    await apiClient.delete('/api/v1/me');
}