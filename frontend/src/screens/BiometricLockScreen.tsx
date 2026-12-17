import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';

export function BiometricLockScreen() {
    const { unlockWithBiometrics, signOut } = useAuth();
    const [failedMsg, setFailedMsg] = useState<string | null>(null);
    const promptedOnceRef = useRef(false);

    const handleUnlock = async () => {
        setFailedMsg(null);
        const ok = await unlockWithBiometrics();
        if (!ok) {
            setFailedMsg('Verifikasi dibatalkan atau gagal. Coba lagi untuk membuka DAYMARK.');
        }
    };

    useEffect(() => {
        if (promptedOnceRef.current) return;
        promptedOnceRef.current = true;
        void handleUnlock();
    }, []);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <View style={styles.logoBadge}>
                    <Ionicons name="lock-closed" size={30} color="#FFFFFF" />
                </View>
                <Text style={styles.title}>DAYMARK Terkunci</Text>
                <Text style={styles.subtitle}>
                    Gunakan Face ID atau Passcode perangkatmu untuk melanjutkan.
                </Text>

                {failedMsg ? (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>{failedMsg}</Text>
                    </View>
                ) : null}

                <Pressable style={styles.primaryButton} onPress={handleUnlock}>
                    <Text style={styles.primaryText}>BUKA DENGAN FACE ID</Text>
                </Pressable>

                <Pressable style={styles.linkButton} onPress={signOut}>
                    <Text style={styles.linkText}>Keluar atau ganti akun lain</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg,},
    logoBadge: {
        width: 64,
        height: 64,
        borderRadius: RADIUS.lg,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.md,
    },
    title: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary },
    subtitle: {
        marginTop: 8,
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    errorBanner: {
        marginTop: SPACING.md,
        backgroundColor: COLORS.dangerSoft,
        borderWidth: 1,
        borderColor: COLORS.danger,
        borderRadius: RADIUS.sm,
        padding: SPACING.sm,
        width: '100%',
    },
    errorText: { color: COLORS.danger, fontSize: 13, fontWeight: '600', textAlign: 'center' },
    primaryButton: {
        marginTop: SPACING.lg,
        width: '100%',
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        paddingVertical: 15,
        borderRadius: RADIUS.md,
        alignItems: 'center',
    },
    primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.4 },
    linkButton: { marginTop: SPACING.md, paddingVertical: 8 },
    linkText: { color: COLORS.blue, fontSize: 14, fontWeight: '700' },
});