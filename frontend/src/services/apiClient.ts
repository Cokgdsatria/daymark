import { supabase } from './supabase';

const rawBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
const DEFAULT_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
    status: number;
    
    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
            this.status = status;
    }
}

function defaultHttpMessage(status: number): string {
    switch (status) {
        case 400:
            return 'Input tidak valid. Silakan periksa kembali data yang dimasukkan.';
        case 401:
            return 'Sesi kamu sudah berakhir. Silakan masuk kembali.';
        case 404:
            return 'Data yang dicari tidak ditemukan.';
        case 409:
            return 'Terjadi konflik aturan bisnis (misal slot prioritas penuh).';
        default:
            return 'Server sedang mengalami kendala. Coba lagi beberapa saat.';
    }
}

async function request<T>(
    path: string,
    options: RequestInit & { timeoutMs?: number } = {},
    allowRetry = true
): Promise<T> {
    if (!API_BASE_URL) {
        throw new ApiError(0, 'EXPO_PUBLIC_API_URL belum diatur di frontend/.env');
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
    });
    } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
            throw new ApiError(0, 'Permintaan ke server melebihi batas waktu. Coba lagi')
        }
        throw new ApiError(
            0,
            'Tidak dapat terhubung ke server DAYMARK. Pastikan koneksi & backend aktif.'
        );
    } finally {
        clearTimeout(timer);
    }

    // Jika 401, coba refresh JWT Supabase maksimal 1 kali
    if (response.status === 401 && allowRetry) {
        const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
        if (!refreshErr && refreshed.session?.access_token) {
        return request<T>(path, options, false);
        }
        await supabase.auth.signOut();
        throw new ApiError(401, defaultHttpMessage(401));
    }

    let payload: unknown = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        const serverMsg = 
            typeof payload === 'object' &&
            payload !== null &&
            'error' in payload &&
            typeof (payload as { error: unknown }).error === 'string'
                ? (payload as { error: string }).error
                : defaultHttpMessage(response.status)
            throw new ApiError(response.status, serverMsg);
    }
    return payload as T;
}

export const apiClient = {
    get: <T>(path: string) => request<T>(path, { method: 'GET' }),
    post: <T>(path: string, body?: unknown) => 
        request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
    patch: <T>(path: string, body: unknown) =>
        request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
    put: <T>(path: string, body: unknown) =>
        request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};