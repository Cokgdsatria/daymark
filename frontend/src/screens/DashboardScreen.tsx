import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenShell } from '../components/ScreenShell';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

export function DashboardScreen() {
    const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

    return (
        <ScreenShell
            headerSubtitle='RITME SANTAI'
            onPressSettings={() => rootNav.navigate('Settings')}
        >   
            <View style={styles.card}>
                <Text style={styles.cardTitle}>Misi 3 Prioritas Hari Ini</Text>
                <Text style={styles.cardBody}>
                    Kerangka layar Hari Ini (sapaan harian, 3 prioritas, aktivitas pendukung, dan keseimbangan 4 pilar).
                </Text>
            </View>
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
    },
    cardTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary},
    cardBody: { marginTop: 6, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
});