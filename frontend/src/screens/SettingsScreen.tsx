import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';



export function SettingsScreen() {
    const {
        user,
        profile,
        isLoadingProfile,
        profileError,
        refreshProfile,
        biometricEnabled,
        biometricSupported,
        toggleBiometricLock,
        signOut,
    } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const displayName = profile?.display_name || (typeof user?.user_metadata?.display_name === 'string' && user.user_metadata.display_name) || 'Pengguna DAYMARK';

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await signOut();
        setIsLoggingOut(false);
    };


    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
            <View style={styles.container}>
                <View style={styles.card}>
                    <Text style={styles.accountName}>{displayName}</Text>
                    <Text style={styles.accountEmail}>{user?.email ?? '-'}</Text>

                    {isLoadingProfile ? (
                        <ActivityIndicator style={{ marginTop: 10}} color={COLORS.primary}/>
                    ) : profile ? (
                        <Text style={styles.metaText}>
                            Zona waktu: {profile.timezone} · Fokus default: {profile.default_focus_minutes} menit
                        </Text>
                    ) : profileError ? (
                        <View  style={styles.errorBox}>
                            <Text style={styles.errorText}>{profileError}</Text>
                            <Pressable onPress={() => void refreshProfile()} style={styles.retryBtn}>
                                <Text style={styles.retryText}>Coba Muat Ulang</Text>
                            </Pressable>
                        </View>
                    ) : null}
                </View>

                <View style={styles.settingRow}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingTitle}>Kunci dengan Face ID / Passcode</Text>
                        <Text style={styles.settingDesc}>
                            {biometricSupported
                                ? 'Minta verifikasi 1x saat aplikasi baru dibuka.'
                                : 'Perangkat ini belum mengaktifkan biometrik/passcode.'
                            }
                        </Text>
                    </View>
                    <Switch 
                        value={biometricSupported && biometricEnabled}
                        onValueChange={(val) => void toggleBiometricLock(val)}
                        disabled={!biometricSupported}
                        trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
                        thumbColor={biometricEnabled && biometricSupported ? COLORS.primary : '#FFFFFF'}
                    />
                </View>

                <Pressable
                    style={styles.logoutButton}
                    onPress={handleLogout}
                    disabled={isLoggingOut}
                >
                        {isLoggingOut ? (
                            <ActivityIndicator color={COLORS.danger} />
                        ) : (
                            <Text style={styles.logoutText}>Keluar dari Akun</Text>
                        )}
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, padding: SPACING.md },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    accountName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary   },
    accountEmail: { marginTop: 4, fontSize: 13, color: COLORS.textSecondary },
    metaText: { marginTop: 10, fontSize: 12, color: COLORS.primaryDark, fontWeight: '600' },
    errorBox: {
        marginTop: 10,
        backgroundColor: COLORS.dangerSoft,
        padding: SPACING.sm,
        borderRadius: RADIUS.sm,
    },
    errorText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
    retryBtn: { marginTop: 6 },
    retryText: { fontSize: 12, color: COLORS.blue, fontWeight: '700' },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
    },

    settingInfo: { flex: 1, paddingRight: 12 },
    settingTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
    settingDesc: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
    logoutButton: {
        marginTop: SPACING.lg,
        paddingVertical: 14,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.dangerSoft,
        borderWidth: 1,
        borderColor: COLORS.danger,
        alignItems: 'center',
  },
  logoutText: {color: COLORS.danger, fontSize: 15, fontWeight: '700'}
});