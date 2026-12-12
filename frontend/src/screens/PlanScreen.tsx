import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenShell } from '../components/ScreenShell';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Plan'>,
    NativeStackScreenProps<RootStackParamList>
>;

export function PlanScreen({ navigation }: Props) {
    return (
        <ScreenShell
            headerSubtitle='RENCANA HARIMU'
            onPressSettings={() => navigation.navigate('Settings')}
            onPressQuickFocus={() => navigation.navigate('Focus')}
        >
            <View style={styles.topRow}>
                <Text style={styles.sectionTitle}>Hari Ini · Besok · Minggu</Text>
                <Pressable
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddTask')}
                >
                    <Text style={styles.addButtonText}>+ TAMBAH</Text>
                </Pressable>
            </View>

            <View style={styles.card}>
                <Text style={styles.cardText}>
                    Kerangka layar Rencana: daftar Prioritas Utama (maks 3), Aktivitas Pendukung, serta filter kategori.
                </Text>
            </View>
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.md,
    },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary },
    addButton: {
        backgroundColor: COLORS.primary,
        borderBottomWidth: 3,
        borderBottomColor: COLORS.primaryDark,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: RADIUS.md,
    },
    addButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
    },
    cardText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
})