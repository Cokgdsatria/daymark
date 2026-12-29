import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Task, TaskCategory } from '../services/taskService';
import { formatIndonesianDate } from '../utils/date';

type TaskCardProps = {
    task: Task;
    showDate?: boolean;
    readOnly?: boolean;
    isSwapSource?: boolean;
    isSwapTargetMode?: boolean;
    onToggleDone?: (task: Task) => void;
    onPressFocus?: (task: Task) => void;
    onPressSwap?: (task: Task) => void;
    onPressRescheduleTomorrow?: (task: Task) => void;
    onPressMore?: (task: Task) => void;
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
    readOnly = false,
    isSwapSource = false,
    isSwapTargetMode = false,
    onToggleDone,
    onPressFocus,
    onPressSwap,
    onPressRescheduleTomorrow,
    onPressMore,
}: TaskCardProps) {
    const catStyle = CATEGORY_STYLE[task.category as TaskCategory] ?? FALLBACK_CATEGORY;
    const isDone = task.status === 'selesai';
    const isActive = task.status === 'sedang dikerjakan';
    const isPriority = task.role === 'Prioritas Utama';

    return (
        <View
            style={[
                styles.card,
                isDone && styles.cardDone,
                isActive && styles.cardActive,
                isSwapSource && styles.cardSwapSource,
            ]}
        >
            <View style={styles.mainRow}>
                <Pressable
                    onPress={() => onToggleDone?.(task)}
                    disabled={readOnly || !onToggleDone}
                    style={[
                        styles.checkbox, 
                        isDone && styles.checkboxDone,
                        readOnly && styles.disabledAction,
                    ]}
                    hitSlop={8}
                >
                    {isDone ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                </Pressable>

                <View style={styles.contentCol}>
                    <View style={styles.topRow}>
                        <View style={[styles.categoryBadge, { backgroundColor: catStyle.bg }]}>
                            <Text style={[styles.categoryText, { color: catStyle.text }]}>
                                {task.category.toUpperCase()}
                            </Text>
                        </View>

                        <View style={styles.metaRow}>
                            <Ionicons name="time-outline" size={13} color={COLORS.textSecondary} />
                            <Text style={styles.metaText}>{task.planned_minutes}m</Text>
                            {showDate ? (
                                <Text style={styles.metaText}>
                                    · {formatIndonesianDate(task.planned_date)}
                                </Text>
                            ) : null}
                        </View>
                    </View>

                    <Text style={[styles.title, isDone && styles.titleDone]}>{task.title}</Text>

                    {isActive ? <Text style={styles.activeText}>● Sedang Aktif</Text> : null}
                </View>
            </View>

            <View style={styles.actionRow}>
                <View style={styles.leftActions}>
                    {!isDone && onPressFocus ? (
                        <Pressable 
                            style={[styles.focusBtn, readOnly && styles.disabledAction]} 
                            onPress={() => onPressFocus(task)}
                            disabled={readOnly}
                        >
                                <Ionicons name="play" size={11} color="#FFFFFF" />
                            <Text style={styles.focusBtnText}>Fokus</Text>
                        </Pressable>
                    ) : null}

                    {onPressSwap ? (
                        <Pressable
                            style={[
                                styles.pillBtn,
                                isSwapSource && styles.swapSourceBtn,
                                !isPriority && isSwapTargetMode && styles.swapTargetBtn,
                                readOnly && styles.disabledAction,
                            ]}
                            onPress={() => onPressSwap(task)}
                            disabled={readOnly}
                        >
                            <Ionicons
                                name="swap-vertical"
                                size={13}
                                color={isSwapSource ? COLORS.danger : COLORS.orange}
                            />
                            <Text
                                style={[
                                    styles.pillBtnText,
                                    isSwapSource && { color: COLORS.danger },
                                ]}
                            >
                                {isPriority
                                    ? isSwapSource
                                        ? 'Batal Tukar'
                                        : 'Tukar'
                                    : 'Tukar Prioritas'}
                            </Text>
                        </Pressable>
                    ) : null}

                    {isPriority && onPressRescheduleTomorrow ? (
                        <Pressable
                            style={[styles.pillBtn, readOnly && styles.disabledAction]}
                            onPress={() => onPressRescheduleTomorrow(task)}
                            disabled={readOnly}
                        >
                            <Ionicons
                                name="calendar-outline"
                                size={13}
                                color={COLORS.textSecondary}
                            />
                            <Text style={styles.pillBtnText}>Besok</Text>
                        </Pressable>
                    ) : null}
                </View>

                {onPressMore ? (
                    <Pressable
                        style={[styles.moreBtn, readOnly && styles.disabledAction]}
                        onPress={() => onPressMore(task)}
                        disabled={readOnly}
                        hitSlop={6}
                    >
                        <Ionicons
                            name="ellipsis-horizontal"
                            size={18}
                            color={COLORS.textSecondary}
                        />
                    </Pressable>
                ) : null}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    disabledAction: {
        opacity: 0.45,
    },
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
    cardSwapSource: {
        borderColor: COLORS.orange,
        backgroundColor: COLORS.orangeSoft,
    },
    mainRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    checkbox: {
        width: 26,
        height: 26,
        borderRadius: RADIUS.pill,
        borderWidth: 2,
        borderColor: COLORS.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
        backgroundColor: COLORS.surface,
    },
    checkboxDone: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    contentCol: {
        flex: 1,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    categoryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: RADIUS.pill,
    },
    categoryText: {
        fontSize: 10.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    title: {
        fontSize: 15.5,
        fontWeight: '700',
        color: COLORS.textPrimary,
        lineHeight: 21,
    },
    titleDone: {
        color: COLORS.textSecondary,
        textDecorationLine: 'line-through',
    },
    activeText: {
        marginTop: 4,
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.blue,
    },
    actionRow: {
        marginTop: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    leftActions: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        flex: 1,
    },
    focusBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: COLORS.blue,
        borderBottomWidth: 3,
        borderBottomColor: '#1289C7',
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: RADIUS.sm,
    },
    focusBtnText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
    },
    pillBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
    },
    swapSourceBtn: {
        borderColor: COLORS.danger,
        backgroundColor: COLORS.dangerSoft,
    },
    swapTargetBtn: {
        borderColor: COLORS.orange,
        backgroundColor: COLORS.yellowSoft,
    },
    pillBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    moreBtn: {
        width: 32,
        height: 32,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
});