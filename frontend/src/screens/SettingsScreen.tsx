import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

type Props = {
    onLogout: () => void;
};

export function SettingsScreen({ onLogout }: Props) {
    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
            <View style={styles.container}>
                <Text style={styles.note}>
                    Pengaturan durasi fokus default, tema, ekspor data, dan akun akan dilengkapi pada fase P1.
                </Text>
                <Pressable style={styles.logoutButton} onPress={onLogout}>
                    <Text style={styles.logoutText}>Keluar dari Akun</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, padding: SPACING.md },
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