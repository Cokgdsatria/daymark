import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Reflection } from '../services/reflectionService';
import { formatIndonesianDate } from '../utils/date';

type ReflectionHistorySectionProps = {
    reflections: Reflection[];
    onSelectDate: (ymd: string) => void;
    onPressWriteToday: () => void;
};

export const ReflectionHistorySection = React.memo(function ReflectionHistorySection({
    reflections,
    onSelectDate,
    onPressWriteToday,
}: ReflectionHistorySectionProps) {
    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.sectionTitle}>Riwayat Refleksi</Text>
                <Text style={styles.countText}>{reflections.length} catatan</Text>
            </View>

            {reflections.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>
                        Belum ada catatan refleksi pada minggu ini. Meluangkan 1 menit sudah
                        cukup bermakna.
                    </Text>
                    <Pressable style={styles.writeBtn} onPress={onPressWriteToday}>
                        <Text style={styles.writeBtnText}>Tulis Refleksi Hari Ini</Text>
                    </Pressable>
                </View>
            ) : (
                reflections.map((item) => {
                    const ymd = item.reflection_date.slice(0, 10);
                    return (
                        <Pressable
                            key={item.id || ymd}
                            style={styles.card}
                            onPress={() => onSelectDate(ymd)}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.dateText}>{formatIndonesianDate(ymd)}</Text>
                                <View style={styles.openPill}>
                                    <Text style={styles.openPillText}>Buka / Edit</Text>
                                    <Ionicons name="chevron-forward" size={13} color={COLORS.blue} />
                                </View>
                            </View>

                            {item.went_well ? (
                                <Text style={styles.snippet} numberOfLines={2}>
                                    <Text style={styles.labelGreen}>Berjalan baik: </Text>
                                    {item.went_well}
                                </Text>
                            ) : null}

                            {item.felt_heavy ? (
                                <Text style={styles.snippet} numberOfLines={2}>
                                    <Text style={styles.labelRed}>Terasa berat: </Text>
                                    {item.felt_heavy}
                                </Text>
                            ) : null}

                            {item.adjust_tomorrow ? (
                                <Text style={styles.snippet} numberOfLines={2}>
                                    <Text style={styles.labelOrange}>Untuk besok: </Text>
                                    {item.adjust_tomorrow}
                                </Text>
                            ) : null}
                        </Pressable>
                    );
                })
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.md,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.xs,
    },
    sectionTitle: {
        fontSize: 15.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    countText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    emptyCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 19,
    },
    writeBtn: {
        marginTop: 12,
        backgroundColor: COLORS.primarySoft,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: RADIUS.md,
    },
    writeBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
    },
    cardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    dateText: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    openPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: COLORS.blueSoft,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
    },
    openPillText: {
        fontSize: 11.5,
        fontWeight: '800',
        color: COLORS.blue,
    },
    snippet: {
        fontSize: 12.5,
        color: COLORS.textSecondary,
        lineHeight: 18,
        marginTop: 3,
    },
    labelGreen: { fontWeight: '700', color: COLORS.primaryDark },
    labelRed: { fontWeight: '700', color: COLORS.danger },
    labelOrange: { fontWeight: '700', color: COLORS.orange },
});