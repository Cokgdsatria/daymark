import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY wajib diisi di frontend/.env'
    );
}

// Penyimpanan sementar O(1) di RAM. Akan digant expo-secure-store pada Rabu, 2 Des
const memoryStore = new Map<string, string>();
const memoryStorage = {
    getItem: (key: string) => memoryStore.get(key) ?? null,
    setItem: (key: string, value: string) => {
        memoryStore.set(key, value)
    },
    removeItem: (key: string) => {
        memoryStore.delete(key);
    },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: memoryStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false // Must false at React Native
    },
});