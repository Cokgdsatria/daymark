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
import {
    getBiometricPreference,
    isBiometricAvailable,
    promptBiometricUnlock,
    setBiometricPreference,
} from '../services/biometric';
import { clearUserCaches, setCacheUserId } from '../services/cacheService';
import { fetchMyProfileCached, UserProfile } from '../services/profileService';
import { supabase } from '../services/supabase';

type AuthContextValue = {
    session: Session | null;
    user: User | null;
    profile: UserProfile | null;
    isLoadingProfile: boolean;
    profileError: string | null;
    isInitializing: boolean;
    isBiometricLocked: boolean;
    biometricEnabled: boolean;
    biometricSupported: boolean;
    sessionNotice: string | null;
    clearSessionNotice: () => void;
    unlockWithBiometrics: () => Promise<boolean>;
    toggleBiometricLock: (enabled: boolean) => Promise<void>;
    refreshProfile: () => Promise<void>;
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
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoadingProfile, setIsLoadingProfile] = useState(false);    
    const [profileError, setProfileError] = useState<string | null>(null);

    
    const [isInitializing, setIsInitializing] = useState(true);
    const [biometricSupported, setBiometricSupported] = useState(false);
    const [biometricEnabled, setBiometricEnabled] = useState(true);
    const [isBiometricLocked, setIsBiometricLocked] = useState(false);
    const [sessionNotice, setSessionNotice] = useState<string | null>(null);

    const hadSessionRef = useRef(false);
    const manualSignOutRef = useRef(false);

    useEffect(() => {
        let isMounted = true;

        Promise.all([
            supabase.auth.getSession(),
            isBiometricAvailable(),
            getBiometricPreference(),
        ]).then(([sessionRes, supported, prefEnabled]) => {
            if (!isMounted) return;
            const initialSession = sessionRes.data.session;
            setCacheUserId(initialSession?.user?.id ?? null);
            setSession(initialSession);
            setBiometricSupported(supported);
            setBiometricEnabled(prefEnabled);
            hadSessionRef.current = Boolean(initialSession);

            if (initialSession && supported && prefEnabled) {
                setIsBiometricLocked(true);
            }
            setIsInitializing(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
            setCacheUserId(nextSession?.user?.id ?? null);
            setSession(nextSession);

            if (event === 'SIGNED_OUT' && hadSessionRef.current && !manualSignOutRef.current) {
                setSessionNotice('Sesi kamu sudah berakhir. Silakan masuk kembali.');
            }
            if (!nextSession) {
                setProfile(null);
                setProfileError(null);
                setIsBiometricLocked(false);
            } else {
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

    const refreshProfile = useCallback(async () => {
        setIsLoadingProfile(true);
        setProfileError(null);
        try{
            const res = await fetchMyProfileCached();
            setProfile(res.data);
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal memuat profile dari server.';
            setProfileError(msg);
        } finally {
            setIsLoadingProfile(false);
        }
    }, []);

    useEffect(() => {
        if (session && !isBiometricLocked) {
            void refreshProfile();
        }
    }, [session, isBiometricLocked, refreshProfile]);

    const unlockWithBiometrics = useCallback(async () => {
        const ok = await promptBiometricUnlock();
        if (ok) {
            setIsBiometricLocked(false);
        }
        return ok;
    }, []);
    
    const toggleBiometricLock = useCallback(async (enabled: boolean) => {
        setBiometricEnabled(enabled);
        await setBiometricPreference(enabled);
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
        setIsBiometricLocked(false);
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
        setIsBiometricLocked(false);
        return {
            error: null,
            needsEmailConfirmation: data.session === null,
        };
    }, []);

    const signOut = useCallback(async () => {
        manualSignOutRef.current = true;
        const currentUid = session?.user?.id ?? null;
        await supabase.auth.signOut();
        await clearUserCaches(currentUid);
        setCacheUserId(null);
    }, [session?.user?.id]);

    const value = useMemo<AuthContextValue>(
        () => ({
            session,
            user: session?.user ?? null,
            profile,
            isLoadingProfile,
            profileError,
            isInitializing,
            isBiometricLocked,
            biometricEnabled,
            biometricSupported,
            sessionNotice,
            clearSessionNotice,
            unlockWithBiometrics,
            toggleBiometricLock,
            refreshProfile,
            signIn,
            signUp,
            signOut,
        }),
        [
            session,
            profile,
            isLoadingProfile,
            profileError,
            isInitializing,
            isBiometricLocked,
            biometricEnabled,
            biometricSupported,
            sessionNotice,
            clearSessionNotice,
            unlockWithBiometrics,
            toggleBiometricLock,
            refreshProfile,
            signIn,
            signUp,
            signOut,
        ]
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
