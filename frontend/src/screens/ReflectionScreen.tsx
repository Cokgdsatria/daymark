import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenShell } from '../components/ScreenShell';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

export function ReflectionScreen() {
    const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

    return (
        <ScreenShell
            headerSubtitle='REFLEKSI'
            onPressSettings={() => rootNav.navigate('Settings')}
        >
            <View style={styles.banner}>
                <Text style={styles.bannerTitle}>PEMBERHENTIAN TENANG</Text>
                <Text style={styles.bannerText}> Kerangka layar Refleksi Harian (3 prompt opsional) & tab Ringkasan Mingguan.</Text>
            </View>
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    banner: {
        backgroundColor: COLORS.blueSoft,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: '#BAE6FD',
        padding: SPACING.md,
    },
    bannerTitle: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
    bannerText: { marginTop: 6, fontSize: 14, color: COLORS.textPrimary, lineHeight: 20},
});