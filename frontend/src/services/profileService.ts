import { apiClient } from './apiClient';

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