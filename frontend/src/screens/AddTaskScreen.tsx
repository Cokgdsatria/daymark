import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTask'>;

export function AddTaskScreen({ navigation, route }: Props) {
    const isEditing = Boolean(route.params?.taskId);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.modalHeader}>
                <Pressable onPress={() => navigation.goBack()} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </Pressable>
                <View style={styles.titleWrap}>
                    <Text style={styles.title}>
                        {isEditing ? 'Edit Niat' : 'Tambah Niat Hari Ini'}
                    </Text>
                    <Text style={styles.tagline}>Langkah kecil bernilai besar</Text>
                </View>
                <View style={styles.quotaPill}>
                    <Text style={styles.quotaText}>0/3</Text>
                </View>
            </View>

            <View style={styles.body}>
                <Text style={styles.placeholder}>
                    Kerangka form input judul, 4 pilar, peran aktivitas, durasi (15m/25m/50m/Bebas), dan tanggal.
                </Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: SPACING.md,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleWrap: { alignItems: 'center'},
    title: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
    tagline: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
      quotaPill: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
  },
  quotaText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  body: { flex: 1, padding: SPACING.md },
  placeholder: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20},
});