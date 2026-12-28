import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { PillarSummary, WeeklySummary } from '../services/balanceService';

type WeeklyBalanceSectionProps = {
    summary: WeeklySummary;
};

const PILLAR_META: Record<
    string,
    { color: string; soft: string; icon: keyof typeof Ionicons.glyphMap }
> = {
    Belajar: { color: COLORS.blue, soft: COLORS.blueSoft, icon: 'book' },
    Kesehatan: { color: COLORS.primaryDark, soft: COLORS.primarySoft, icon: 'fitness' },
    Relasi: { color: COLORS.orange, soft: COLORS.orangeSoft, icon: 'people' },
    'Me-Time': { color: COLORS.purple, soft: COLORS.purpleSoft, icon: 'cafe' },
};

const FALLBACK_META = {
    color: COLORS.textSecondary,
    soft: COLORS.surfaceMuted,
    icon: 'ellipse' as keyof typeof Ionicons.glyphMap,
}

function getPillarWeight(p: PillarSummary): number {
    return p.total_focus_minutes > 0 ? p.total_focus_minutes : p.planned_count * 10;
}

export const WeeklyBalanceSection = React.memo(function WeeklyBalanceSection({
    summary,
}: WeeklyBalanceSectionProps) {
    const totalWeight = summary.pillars.reduce((acc, p) => acc + getPillarWeight(p), 0);

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.sectionTitle}>Keseimbangan 4 Pilar</Text>
                <Text style={styles.sectionSub}>
                    {summary.total_completed}/{summary.total_planned} niat ·{' '}
                    {summary.total_focus_minutes}m fokus
                </Text>
            </View>

            {/* Bar Proporsi 4 Warna */}
            <View style={styles.barWrap}>
                {totalWeight === 0 ? (
                    <View style={styles.emptyBar} />
                ) : (
                    summary.pillars.map((p) => {
                        const w = getPillarWeight(p);
                        if (w <= 0) return null;
                        const meta = PILLAR_META[p.category] ?? FALLBACK_META;
                        return (
                            <View
                                key={p.category}
                                style={[styles.barSegment, { flex: w, backgroundColor: meta.color }]}
                            />
                        );
                    })
                )}
            </View>

            {/* Grid 4 Kartu Pilar */}
            <View style={styles.grid}>
                {summary.pillars.map((p) => {
                    const meta = PILLAR_META[p.category] ?? FALLBACK_META;
                    const hasActivity = p.planned_count > 0 || p.total_focus_seconds > 0;

                    return (
                        <View key={p.category} style={styles.pillarCard}>
                            <View style={styles.pillarTop}>
                                <View style={[styles.iconBox, { backgroundColor: meta.soft }]}>
                                    <Ionicons name={meta.icon} size={15} color={meta.color} />
                                </View>
                                <Text style={styles.pillarName}>{p.category}</Text>
                            </View>

                            <Text style={styles.statText}>
                                {p.completed_count}/{p.planned_count} tugas selesai
                            </Text>
                            <Text style={[styles.focusText, { color: meta.color }]}>
                                {p.total_focus_minutes}m fokus ({p.session_count} sesi)
                            </Text>

                            <Text style={styles.noteText} numberOfLines={2}>
                                {hasActivity
                                    ? 'Aktivitas tercatat dengan baik.'
                                    : 'Belum tercatat minggu ini — ruang jeda tetap berharga.'}
                            </Text>
                        </View>
                    );
                })}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 15.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    sectionSub: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.primaryDark,
    },
    barWrap: {
        height: 10,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        flexDirection: 'row',
        overflow: 'hidden',
        gap: 2,
        marginBottom: SPACING.md,
    },
    emptyBar: {
        flex: 1,
        backgroundColor: COLORS.surfaceMuted,
    },
    barSegment: {
        height: '100%',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10,
    },
    pillarCard: {
        width: '48.2%',
        backgroundColor: COLORS.background,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 11,
    },
    pillarTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        marginBottom: 6,
    },
    iconBox: {
        width: 28,
        height: 28,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pillarName: {
        fontSize: 13.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    statText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    focusText: {
        marginTop: 2,
        fontSize: 11.5,
        fontWeight: '700',
    },
    noteText: {
        marginTop: 6,
        fontSize: 11,
        color: COLORS.textSecondary,
        lineHeight: 15,
    },
});