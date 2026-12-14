import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';

type AuthContextValue = {
    session: Session | null;
    user: User | null;
    isInitializing: boolean;
    sessionNotice: string | null;
    clearSessionNotice: () => void;
    signIn: (email: string, password: string) => Promise<{ error: string | null }>;
    signUp: (
        displayName: string,
        email: string,
        password: string
    ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(rawMessage: string): string {
    const msg = rawMessage.toLowerCase();
    if (msg.includes('invalid login credentials')) {
        return 'Email atau kata sandi belum cocok. Silakan periksa kembali.';
    }
    if (msg.includes('user already registered')) {
        return 'Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.';
    }
    if (msg.includes('email not confirmed')) {
        return 'Email kamu belum dikonfirmasi. Cek inbox terlebih dahulu ya.';
    }
    if (msg.includes('password should be at least')) {
        return 'Kata sandi minimal 6 karakter.';
    }
    if (msg.includes('network') || msg.includes('fetch')) {
        return 'Koneksi ke server terganggu. Pastikan internet aktif lalu coba lagi.';
    }
    return 'Terjadi kendala saat memproses akun. Coba lagi sebentar.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [session, setSession] = useState<Session |null>(null);
    const [isInitializing, setIsInitializing] = useState(true);
    const [sessionNotice, setSessionNotice] = useState<string | null>(null);

    const hadSessionRef = useRef(false);
    const manualSignOutRef = useRef(false);

    useEffect(() => {
        let isMounted = true;

        supabase.auth.getSession().then(({ data }) => {
            if (!isMounted) return;
            setSession(data.session);
            hadSessionRef.current = Boolean(data.session);
            setIsInitializing(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
            setSession(nextSession);

            if (event === 'SIGNED_OUT' && hadSessionRef.current && !manualSignOutRef.current) {
                setSessionNotice('Sesi kamu sudah berakhir. Silahkan masuk kembali.');
            }
            if (nextSession) {
                setSessionNotice(null);
            }

            hadSessionRef.current = Boolean(nextSession);
            manualSignOutRef.current = false;
        });

        return () => {
            isMounted = false;
            listener.subscription.unsubscribe();
        };
    }, []);

    const clearSessionNotice = useCallback(() => {
        setSessionNotice(null);
    }, []);

    const signIn = useCallback(async (email: string, password: string) => {
        setSessionNotice(null);
        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
        });
        if (error) {
            return { error: mapAuthError(error.message) };
        }
        return { error: null };
    }, []);

    const signUp = useCallback(async (displayName: string, email: string, password: string) => {
        setSessionNotice(null);
        const { data, error } = await supabase.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: {
                data: { display_name: displayName.trim() },
            },
        });
        if(error) {
            return { error: mapAuthError(error.message), needsEmailConfirmation: false};
        }
        return {
            error: null,
            needsEmailConfirmation: data.session === null,
        };
    }, []);

    const signOut = useCallback(async () => {
        manualSignOutRef.current = true;
        await supabase.auth.signOut();
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
        session,
        user: session?.user ?? null,
        isInitializing,
        sessionNotice,
        clearSessionNotice,
        signIn,
        signUp,
        signOut,
        }),
        [session, isInitializing, sessionNotice, clearSessionNotice, signIn, signUp, signOut]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
