import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';



export function SettingsScreen() {
    const { user, signOut } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const displayName = typeof user?.user_metadata?.display_name === 'string' && user.user_metadata.display_name
        ? user.user_metadata.display_name
        : 'Pengguna DAYMARK';

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await signOut();
        setIsLoggingOut(false);
    };


    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
            <View style={styles.container}>
                <View style={styles.accountCard}>
                    <Text style={styles.accountName}>{displayName}</Text>
                    <Text style={styles.accountEmail}>{user?.email ?? '-'}</Text>
                </View>

                <Text style={styles.note}>
                    Pengaturan durasi fokus default, tema, dan ekspor data akan dilengkapi pada fase P1.
                </Text>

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
    accountCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    accountName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary   },
    accountEmail: { marginTop: 4, fontSize: 13, color: COLORS.textSecondary },
    note: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20},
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