import React, { useCallback, useMemo, useState } from 'react';
import { OfflineBanner } from '../components/OfflineBanner';
import { CachedResult } from '../services/cacheService';
import {
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarModal } from '../components/CalendarModal';
import { CategoryFilter, CategoryFilterBar } from '../components/CategoryFilterBar';
import { ScreenShell } from '../components/ScreenShell';
import { EmptyState, LoadingState } from '../components/StateView';
import { TaskActionSheet } from '../components/TaskActionSheet';
import { TaskCard } from '../components/TaskCard';
import { COLORS, HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useTaskActions } from '../hooks/useTaskActions';
import { useThemeColors } from '../hooks/useThemeColors';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
    fetchTasksByDateCached,
    fetchTasksByRangeCached,
    groupTasksByRole,
    Task,
} from '../services/taskService';
import {
    getCurrentWeekRange,
    getTodayDateString,
    getTomorrowDateString,
} from '../utils/date';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Plan'>,
    NativeStackScreenProps<RootStackParamList>
>;

type PlanScope = 'today' | 'tomorrow' | 'week';

const SCOPE_OPTIONS: { key: PlanScope; label: string }[] = [
    { key: 'today', label: 'Hari Ini' },
    { key: 'tomorrow', label: 'Besok' },
    { key: 'week', label: 'Minggu Ini' },
];

export function PlanScreen({ navigation }: Props) {
    const { colors, isHighContrast } = useThemeColors();
    const [scope, setScope] = useState<PlanScope>('today');
    const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [isOffline, setIsOffline] = useState(false);
    const [syncedAt, setSyncedAt] = useState<number | null>(null);

    const loadTasks = useCallback(
        async (isPullRefresh = false): Promise<CachedResult<Task[]> | null> => {
            if (isPullRefresh) {
                setIsRefreshing(true);
            } else {
                setIsLoading(true);
            }
            setErrorMsg(null);

            try {
                if (scope === 'today') {
                    return await fetchTasksByDateCached(getTodayDateString());
                }
                if (scope === 'tomorrow') {
                    return await fetchTasksByDateCached(getTomorrowDateString());
                }
                const { from, to } = getCurrentWeekRange();
                return await fetchTasksByRangeCached(from, to);
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : 'Gagal memuat daftar rencana.';
                setErrorMsg(msg);
                return null;
            } finally {
                setIsLoading(false);
                setIsRefreshing(false);
            }
        },
        [scope]
    );

    useFocusEffect(
        useCallback(() => {
            let isActive = true;
            void loadTasks(false).then((res) => {
                if (isActive && res !== null) {
                    setTasks(res.data);
                    setIsOffline(res.fromCache);
                    setSyncedAt(res.syncedAt);
                }
            });
            return () => {
                isActive = false;
            };
        }, [loadTasks])
    );

    const handleRefresh = useCallback(async () => {
        const res = await loadTasks(true);
        if (res !== null) {
            setTasks(res.data);
            setIsOffline(res.fromCache);
            setSyncedAt(res.syncedAt);
        }
    }, [loadTasks]);

    const actions = useTaskActions({
        tasks,
        setTasks,
        onReload: handleRefresh,
    });

    const { priorities, supporting } = useMemo(() => {
        const filtered =
            selectedCategory === 'Semua'
                ? tasks
                : tasks.filter((t) => t.category === selectedCategory);
        return groupTasksByRole(filtered);
    }, [tasks, selectedCategory]);

    const handlePressFocus = useCallback(
        (task: Task) => {
            navigation.navigate('Focus', {
                taskId: task.id,
                taskTitle: task.title,
                plannedMinutes: task.planned_minutes,
            });
        },
        [navigation]
    );

    const moveFlags = actions.getPriorityMoveFlags(actions.actionSheetTask);

    return (
        <ScreenShell
            headerSubtitle="RENCANA HARIMU"
            onPressSettings={() => navigation.navigate('Settings')}
            onPressQuickFocus={isOffline ? undefined : () => navigation.navigate('Focus')}
        >
            {/* Baris Kontrol: Segmented Tab + Tombol Tambah */}
            <View style={styles.topRow}>
                <View
                    style={[
                        styles.segmentWrap,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: isHighContrast ? 1.5 : 1,
                        },
                    ]}
                >
                    {SCOPE_OPTIONS.map((opt) => {
                        const active = scope === opt.key;
                        return (
                            <Pressable
                                key={opt.key}
                                onPress={() => {
                                    actions.clearSwapSource();
                                    setScope(opt.key);
                                }}
                                style={[
                                    styles.segmentBtn,
                                    active && { backgroundColor: colors.primarySoft },
                                ]}
                                accessibilityRole="tab"
                                accessibilityLabel={`Tampilkan rencana ${opt.label}`}
                                accessibilityState={{ selected: active }}
                            >
                                <Text
                                    style={[
                                        styles.segmentText,
                                        { color: colors.textSecondary },
                                        active && [
                                            styles.segmentTextActive,
                                            { color: colors.primaryDark },
                                        ],
                                    ]}
                                >
                                    {opt.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                <Pressable
                    style={[
                        styles.addButton,
                        {
                            backgroundColor: colors.primary,
                            borderBottomColor: colors.primaryDark,
                        },
                        isOffline && { opacity: 0.45 },
                    ]}
                    onPress={() => navigation.navigate('AddTask')}
                    disabled={isOffline}
                    hitSlop={HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah niat baru"
                    accessibilityState={{ disabled: isOffline }}
                >
                    <Text style={styles.addButtonText}>+ TAMBAH</Text>
                </Pressable>
            </View>

            {/* Filter 4 Pilar */}
            <View style={styles.filterWrap}>
                <CategoryFilterBar
                    selected={selectedCategory}
                    onSelect={setSelectedCategory}
                />
            </View>

            <OfflineBanner
                visible={isOffline}
                syncedAt={syncedAt}
                onRetry={() => void handleRefresh()}
            />

            {actions.swapSourceTask ? (
                <View style={styles.swapBanner}>
                    <Text style={styles.swapBannerText}>
                        Mode Tukar: Pilih "Tukar Prioritas" pada Aktivitas Pendukung untuk
                        menggantikan "{actions.swapSourceTask.title}".
                    </Text>
                    <Pressable onPress={actions.clearSwapSource}>
                        <Text style={styles.swapCancelText}>Batal</Text>
                    </Pressable>
                </View>
            ) : null}

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={() => void handleRefresh()}
                        tintColor={COLORS.primary}
                    />
                }
            >
                {errorMsg ? (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                    </View>
                ) : null}

                {isLoading ? (
                    <LoadingState label="Memuat daftar rencana..." />
                ) : priorities.length === 0 && supporting.length === 0 ? (
                    <EmptyState
                        icon="calendar-clear-outline"
                        title="Ruang masih lapang"
                        description="Belum ada rencana pada periode & kategori ini. Tidak apa-apa untuk memulai perlahan."
                        actionLabel="+ Tambah Rencana"
                        onPressAction={() => navigation.navigate('AddTask')}
                        actionDisabled={isOffline}
                    />
                ) : (
                    <>
                        {priorities.length > 0 ? (
                            <>
                                <Text style={styles.groupTitle}>
                                    Prioritas Utama ({priorities.length})
                                </Text>
                                {priorities.map((task) => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                        showDate={scope === 'week'}
                                        readOnly={isOffline}
                                        isSwapSource={actions.swapSourceTask?.id === task.id}
                                        onToggleDone={actions.handleToggleDone}
                                        onPressFocus={handlePressFocus}
                                        onPressSwap={actions.handleSwapPress}
                                        onPressRescheduleTomorrow={actions.handleRescheduleTomorrow}
                                        onPressMore={actions.setActionSheetTask}
                                    />
                                ))}
                            </>
                        ) : null}

                        {supporting.length > 0 ? (
                            <>
                                <Text style={[styles.groupTitle, { marginTop: SPACING.sm }]}>
                                    Aktivitas Pendukung ({supporting.length})
                                </Text>
                                {supporting.map((task) => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                        showDate={scope === 'week'}
                                        readOnly={isOffline}
                                        isSwapTargetMode={Boolean(actions.swapSourceTask)}
                                        onToggleDone={actions.handleToggleDone}
                                        onPressFocus={handlePressFocus}
                                        onPressSwap={actions.handleSwapPress}
                                        onPressMore={actions.setActionSheetTask}
                                    />
                                ))}
                            </>
                        ) : null}
                    </>
                )}
            </ScrollView>

            <TaskActionSheet
                task={actions.actionSheetTask}
                canMoveUp={moveFlags.canMoveUp}
                canMoveDown={moveFlags.canMoveDown}
                onClose={() => actions.setActionSheetTask(null)}
                onEdit={(t) => navigation.navigate('AddTask', { taskId: t.id })}
                onMoveUp={(t) => void actions.handleMovePriority(t, 'up')}
                onMoveDown={(t) => void actions.handleMovePriority(t, 'down')}
                onReschedulePickDate={(t) => actions.setRescheduleTarget(t)}
                onDelete={actions.handleDeleteTask}
            />

            <CalendarModal
                visible={Boolean(actions.rescheduleTarget)}
                selectedDate={
                    actions.rescheduleTarget?.planned_date.slice(0, 10) ?? getTodayDateString()
                }
                title="Pindahkan ke Tanggal"
                onSelectDate={(ymd) => {
                    if (actions.rescheduleTarget) {
                        void actions.handleRescheduleDate(actions.rescheduleTarget, ymd);
                    }
                }}
                onClose={() => actions.setRescheduleTarget(null)}
            />
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: SPACING.xs,
    },
    segmentWrap: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 3,
    },
    segmentBtn: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: RADIUS.sm,
    },
    segmentBtnActive: {
        backgroundColor: COLORS.primarySoft,
    },
    segmentText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    segmentTextActive: {
        color: COLORS.primaryDark,
        fontWeight: '800',
    },
    addButton: {
        backgroundColor: COLORS.primary,
        borderBottomWidth: 3,
        borderBottomColor: COLORS.primaryDark,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: RADIUS.md,
    },
    addButtonText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
    },
    filterWrap: {
        marginBottom: SPACING.sm,
    },
    swapBanner: {
        backgroundColor: COLORS.yellowSoft,
        borderWidth: 1,
        borderColor: COLORS.orange,
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        marginBottom: SPACING.sm,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    swapBannerText: { 
        flex: 1, 
        fontSize: 12.5, 
        fontWeight: '700', 
        color: COLORS.textPrimary 
    },
    swapCancelText: { 
        fontSize: 12.5, 
        fontWeight: '800', 
        color: COLORS.danger 
    },
    scrollContent: { paddingBottom: SPACING.lg },
    groupTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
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
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
    errorBox: {
        backgroundColor: COLORS.dangerSoft,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.danger,
        padding: SPACING.sm,
        marginBottom: SPACING.sm,
    },
    errorText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.danger,
    },
});