import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY wajib diisi di frontend/.env'
    );
}

const CHUNK_SIZE = 1800;

const secureStoreAdapter = {
    async getItem(key: string): Promise<string | null> {
        const chunkCountStr = await SecureStore.getItemAsync(`${key}__chunks`);
        if (!chunkCountStr) {
            return SecureStore.getItemAsync(key);
        }

        const count = Number(chunkCountStr);
        const chunks = await Promise.all(
            Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${key}__${i}`))
        );
        if (chunks.some((c) => c === null)) {
            return null;
        }
        return chunks.join('');
    },

    async setItem(key: string, value: string): Promise<void> {
        if (value.length <= CHUNK_SIZE) {
            await SecureStore.setItemAsync(key, value);
            await SecureStore.deleteItemAsync(`${key}__chunks`);
            return;
        }

        const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
        const writes: Promise<void>[] = [
            SecureStore.setItemAsync(`${key}__chunks`, String(totalChunks)),
            SecureStore.deleteItemAsync(key),
        ];
        for (let i = 0; i < totalChunks; i++) {
            const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            writes.push(SecureStore.setItemAsync(`${key}__${i}`, slice));
        }
        await Promise.all(writes);
    },

    async removeItem(key: string): Promise<void> {
        const chunkCountStr = await SecureStore.getItemAsync(`${key}__chunks`);
        const deletes: Promise<void>[] = [
            SecureStore.deleteItemAsync(key),
            SecureStore.deleteItemAsync(`${key}__chunks`),
        ];
        if (chunkCountStr) {
            const count = Number(chunkCountStr);
            for (let i = 0; i < count; i++) {
                deletes.push(SecureStore.deleteItemAsync(`${key}__${i}`));
            }
        }
        await Promise.all(deletes);
    },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: secureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false // Must false at React Native
    },
});