import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

type DailyFocusProgressCardProps = {
    focusSeconds: number;
    sessionCount: number;
    completedTasksCount: number;
    totalTasksCount: number;
};

function formatMinutesLabel(seconds: number): string {
    if (seconds <= 0) return '0 menit';
    const mins = Math.floor(seconds / 60);
    if (mins === 0) return '< 1 menit';
    return `${mins} menit`;
}

export const DailyFocusProgressCard = React.memo(function DailyFocusProgressCard({
    focusSeconds,
    sessionCount,
    completedTasksCount,
    totalTasksCount,
}: DailyFocusProgressCardProps) {
    const percent = totalTasksCount > 0 
        ? Math.min(100, Math.round((completedTasksCount / totalTasksCount) * 100))
        : 0;

    return (
        <View style={styles.card}>
            <View style={styles.topRow}>
                <View style={styles.iconBox}>
                    <Ionicons name="sunny" size={18} color={COLORS.orange} />
                </View>
                <View style={{ flex: 1}}>
                    <Text style={styles.sectionLabel}>RITME HARI INI</Text>
                    <Text style={styles.focusHeadline}>{formatMinutesLabel(focusSeconds)} fokus · {sessionCount} sesi</Text>
                </View>
                <View style={styles.taskBadge}>
                    <Text style={styles.taskBadgeText}>
                        {completedTasksCount}/{totalTasksCount} Tuntas
                    </Text>
                </View>
            </View>

            <View style={styles.track}>
                <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>

            <Text style={styles.caption}>
                {totalTasksCount === 0
                    ? 'Belum ada niat hari ini — kamu bisa menambahkan kapan saja.'
                    : completedTasksCount === totalTasksCount
                      ? 'Semua niat hari ini sudah tuntas dengan tenang!'
                      : `${completedTasksCount} dari ${totalTasksCount} niat hari ini telah tercapai.`}
            </Text>
        </View>
    );
});

const styles = StyleSheet.create({
    card: {
        marginTop: SPACING.md,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.yellowSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sectionLabel: {
        fontSize: 10.5,
        fontWeight: '800',
        color: COLORS.primaryDark,
        letterSpacing: 0.4,
    },
    focusHeadline: {
        marginTop: 1,
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    taskBadge: {
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
    },
    taskBadgeText: {
        fontSize: 11.5,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
    track: {
        height: 8,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.pill,
    },
    caption: {
        marginTop: 8,
        fontSize: 12,
        color: COLORS.textSecondary,
        lineHeight: 17,
    },
})