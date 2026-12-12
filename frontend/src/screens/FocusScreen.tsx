import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenShell } from '../components/ScreenShell';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

export function FocusScreen(){
    const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

    return (
        <ScreenShell
            headerSubtitle='FOKUS'
            onPressSettings={() => rootNav.navigate('Settings')}
        >
            <View style={styles.card}>
                <Text style={styles.pill}>MODE SESI TENANG</Text>
                <Text style={styles.timerPlaceholder}>25:00</Text>
                <Text style={styles.caption}> Kerangka layar timer fokus (pilih target, preset 25/50/khusus, jeda, selesai, akhiri lebih awal).</Text>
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
        padding: SPACING.lg,
        alignItems: 'center',
    },
    pill: {
        backgroundColor: COLORS.primarySoft,
        color: COLORS.primaryDark,
        fontSize: 11,
        fontWeight: '800',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: RADIUS.pill,
    },
    timerPlaceholder: { marginTop: 16, fontSize: 44, fontWeight: '800', color: COLORS.textPrimary },
    caption: { marginTop: 10, fontSize: 14, color: COLORS.textSecondary, textAlign: 'center'},
});