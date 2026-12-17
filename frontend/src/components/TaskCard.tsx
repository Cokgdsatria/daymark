import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Task, TaskCategory } from '../services/taskService';
import { formatIndonesianDate } from '../utils/date';

type TaskCardProps ={
    task: Task;
    showDate?: boolean;
    onPressFocus?: (task: Task) => void;
};

const CATEGORY_STYLE: Record<TaskCategory, { bg: string; text: string }> = {
    Belajar: { bg: COLORS.blueSoft, text: COLORS.blue },
    Kesehatan: { bg: COLORS.primarySoft, text: COLORS.primaryDark },
    Relasi: { bg: COLORS.orangeSoft, text: COLORS.orange },
    'Me-Time': { bg: COLORS.purpleSoft, text: COLORS.purple },
};

const FALLBACK_CATEGORY = { bg: COLORS.surfaceMuted, text: COLORS.textSecondary };

export const TaskCard = React.memo(function TaskCard({
    task,
    showDate = false,
    onPressFocus,
}: TaskCardProps) {
    const catStyle = CATEGORY_STYLE[task.category as TaskCategory] ?? FALLBACK_CATEGORY;
    const isDone = task.status === 'selesai';
    const isActive = task.status === 'sedang dikerjakan';

    return(
        <View style={[styles.card, isDone && styles.cardDone, isActive && styles.cardActive]}>
            <View style={styles.topRow}>
                <View style={[styles.categoryBadge, { backgroundColor: catStyle.bg }]}>
                    <Text style={[styles.categoryText, { color: catStyle.text }]}>
                        {task.category.toUpperCase()}
                    </Text>
                </View>

                {isDone ? (
                    <View style={styles.doneBadge}>
                        <Ionicons name="checkmark-circle" size={14} color={COLORS.primaryDark} />
                        <Text style={styles.doneText}>Selesai</Text>
                    </View>
                ) : isActive ? (
                    <Text style={styles.activeText}>● Sedang Aktif</Text>
                ): null}
            </View>

            <Text style={[styles.title, isDone && styles.titleDone]}>{task.title}</Text>

            <View style={styles.bottomRow}>
                <View style={styles.metaRow}>
                    <Ionicons name="time-outline" size={14} color={COLORS.textSecondary}/>
                    <Text style={styles.metaText}>{task.planned_minutes} menit</Text>
                    {showDate ? (
                        <Text style={styles.metaText}>
                            · {formatIndonesianDate(task.planned_date)}
                        </Text>
                    ): null}
                </View>

                {isDone && onPressFocus ? (
                    <Pressable style={styles.focusBtn} onPress={() => onPressFocus(task)}>
                        <Ionicons name="play" size={12} color="#FFFFFF"/>
                        <Text style={styles.focusBtnText}>Mulai Fokus</Text>
                    </Pressable>
                ) : null }
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
    },
    cardDone: {
        borderColor: COLORS.primaryBorder,
        backgroundColor: '#FAFFF5',
    },
    cardActive: {
        borderColor: COLORS.blue,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    categoryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
    },
    categoryText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    doneBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    doneText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.primaryDark,
    },
    activeText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.blue,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textPrimary,
        lineHeight: 22,
    },
    titleDone: {
        color: COLORS.textSecondary,
        textDecorationLine: 'line-through',
    },
    bottomRow: {
        marginTop: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    metaText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    focusBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: COLORS.blue,
        borderBottomWidth: 3,
        borderBottomColor: '#1289C7',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: RADIUS.sm,
    },
    focusBtnText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
    },
})