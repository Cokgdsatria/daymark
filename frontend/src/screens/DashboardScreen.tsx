import React, { useCallback, useMemo, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { CalendarModal } from '../components/CalendarModal';
import { ScreenShell } from '../components/ScreenShell';
import { EmptyState, LoadingState } from '../components/StateView';
import { TaskActionSheet } from '../components/TaskActionSheet';
import { TaskCard } from '../components/TaskCard';
import { COLORS, HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTaskActions } from '../hooks/useTaskActions';
import { useThemeColors } from '../hooks/useThemeColors';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
    formatIndonesianDate,
    getGreetingByHour,
    getTodayDateString,
} from '../utils/date';
import { getDashboardEncouragement } from '../utils/encouragement';
import { OfflineBanner } from '../components/OfflineBanner';
import { fetchTasksByDateCached, groupTasksByRole, Task } from '../services/taskService';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Today'>,
    NativeStackScreenProps<RootStackParamList>
>;

export function DashboardScreen({ navigation }: Props) {
    const { user, profile } = useAuth();
    const { colors, isHighContrast } = useThemeColors();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [encouragementOffset, setEncouragementOffset] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [isOffline, setIsOffline] = useState(false);
    const [syncedAt, setSyncedAt] = useState<number | null>(null);

    const todayStr = getTodayDateString();
    const displayName =
        profile?.display_name ||
        (typeof user?.user_metadata?.display_name === 'string' &&
            user.user_metadata.display_name) ||
        'Teman';

    const loadTodayTasks = useCallback(
        async (isPullRefresh = false) => {
            if (isPullRefresh) {
                setIsRefreshing(true);
            } else {
                setIsLoading(true);
            }
            setErrorMsg(null);
            try {
                const res = await fetchTasksByDateCached(todayStr);
                setTasks(res.data);
                setIsOffline(res.fromCache);
                setSyncedAt(res.syncedAt);
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : 'Gagal memuat niat hari ini.';
                setErrorMsg(msg);
            } finally {
                setIsLoading(false);
                setIsRefreshing(false);
            }
        },
        [todayStr]
    );

    useFocusEffect(
        useCallback(() => {
            void loadTodayTasks(false);
        }, [loadTodayTasks])
    );

    const reloadQuietly = useCallback(() => loadTodayTasks(true), [loadTodayTasks]);
    const actions = useTaskActions({
        tasks,
        setTasks,
        onReload: reloadQuietly,
    });

    const { priorities, supporting, completedPriorityCount } = useMemo(
        () => groupTasksByRole(tasks),
        [tasks]
    );

    const encouragementText = useMemo(
        () =>
            getDashboardEncouragement({
                dateYmd: todayStr,
                totalTasks: tasks.length,
                totalPriorities: priorities.length,
                completedPriorities: completedPriorityCount,
                offset: encouragementOffset,
            }),
        [
            todayStr,
            tasks.length,
            priorities.length,
            completedPriorityCount,
            encouragementOffset,
        ]
    );

    const cardSurfaceStyle = useMemo(
        () => ({
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isHighContrast ? 1.5 : 1,
        }),
        [colors.surface, colors.border, isHighContrast]
    );

    const nextFocusTask = useMemo(
        () => 
            priorities.find((t) => t.status !== 'selesai') ?? supporting.find((t) => t.status !== 'selesai'),
        [priorities, supporting]
    );

    const handleStartFocus = useCallback(
        (task?: Task) => {
            if (task) {
                navigation.navigate('Focus', {
                    taskId: task.id,
                    taskTitle: task.title,
                    plannedMinutes: task.planned_minutes,
                });
                return;
            }
            navigation.navigate('Focus');
        },
        [navigation]
    );

    const progressPercent = Math.min(100, Math.round((completedPriorityCount / 3) * 100));
    const moveFlags = actions.getPriorityMoveFlags(actions.actionSheetTask);

    return (
        <ScreenShell
            headerSubtitle="RITME SANTAI"
            onPressSettings={() => navigation.navigate('Settings')}
            onPressQuickFocus={isOffline ? undefined : () => handleStartFocus(nextFocusTask)}
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={() => void loadTodayTasks(true)}
                        tintColor={COLORS.primary}
                    />
                }
            >
                {/* Daily Greeting & Daily Encouragement */}
                <View style={[styles.greetingCard, cardSurfaceStyle]}>
                    <View style={styles.greetingTop}>
                        <Text style={[styles.greetingTitle, { color: colors.textPrimary }]}>
                            {getGreetingByHour()}, {displayName}!
                        </Text>
                        <Text style={[styles.dateBadge, { color: colors.textSecondary }]}>
                            {formatIndonesianDate(todayStr)}
                        </Text>
                    </View>
                    <Pressable
                        onPress={() => setEncouragementOffset((n) => n + 1)}
                        hitSlop={HIT_SLOP}
                        accessibilityRole="button"
                        accessibilityLabel={`Pesan penyemangat: ${encouragementText}. Ketuk untuk melihat pesan lain.`}
                    >
                        <Text style={[styles.greetingQuote, { color: colors.primaryDark }]}>
                            "{encouragementText}"
                        </Text>
                    </Pressable>
                </View>

                {/* Progress Harian */}
                <View
                    style={[styles.progressCard, cardSurfaceStyle]}
                    accessible
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Misi 3 Prioritas Hari Ini: ${completedPriorityCount} dari 3 selesai`}
                    accessibilityValue={{ min: 0, max: 3, now: completedPriorityCount }}
                >
                    <View style={styles.progressHeader}>
                        <View>
                            <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>
                                Misi 3 Prioritas Hari Ini
                            </Text>
                            <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
                                Fokus terarah tanpa rasa bersalah
                            </Text>
                        </View>
                        <View
                            style={[
                                styles.progressPill,
                                {
                                    backgroundColor: colors.primarySoft,
                                    borderColor: colors.primaryBorder,
                                },
                            ]}
                        >
                            <Text style={[styles.progressPillText, { color: colors.primaryDark }]}>
                                {completedPriorityCount} / 3 Selesai
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                        <View
                            style={[
                                styles.progressFill,
                                {
                                    width: `${progressPercent}%`,
                                    backgroundColor: colors.primary,
                                },
                            ]}
                        />
                    </View>
                </View>
                <OfflineBanner
                    visible={isOffline}
                    syncedAt={syncedAt}
                    onRetry={() => void loadTodayTasks(false)}
                />

                {actions.swapSourceTask ? (
                    <View style={styles.swapBanner}>
                        <Text style={styles.swapBannerText}>
                            Mode Tukar: Pilih "Tukar Prioritas" pada Aktivitas Pendukung untuk
                            menggantikan "{actions.swapSourceTask.title}".
                        </Text>
                        <Pressable onPress={actions.clearSwapSource}>
                            <Text style={styles.swapCancelText}>
                                Batal
                            </Text>
                        </Pressable>
                    </View>
                ) : null}

                {errorMsg ? (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>
                            {errorMsg}
                        </Text>
                        <Pressable onPress={() => void loadTodayTasks(false)}>
                            <Text style={styles.retryText}>
                                Coba Muat Ulang
                            </Text>
                        </Pressable>
                    </View>
                ) : null}

                {isLoading ? (
                    <LoadingState label="Menyiapkan rencana hari ini..." />
                ) : (
                    <>
                        {/* Prioritas Utama (Maks 3) */}
                        <View style={styles.sectionHeader}>
                            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                                Prioritas Utama
                            </Text>
                            <Text style={[styles.slotCount, { color: colors.textSecondary }]}>
                                {priorities.length} / 3 Slot
                            </Text>
                        </View>

                        {priorities.length === 0 ? (
                            <EmptyState
                                icon="sparkles-outline"
                                title="Belum ada Prioritas Utama"
                                description="Jadwal kosong adalah ruang bernapas. Tambahkan hingga 3 niat terpentingmu hari ini."
                                actionLabel="+ Tambah Niat Hari Ini"
                                onPressAction={() => navigation.navigate('AddTask')}
                                actionDisabled={isOffline}
                            />
                        ) : (
                            priorities.slice(0, 3).map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    readOnly={isOffline}
                                    isSwapSource={actions.swapSourceTask?.id === task.id}
                                    onToggleDone={actions.handleToggleDone}
                                    onPressFocus={handleStartFocus}
                                    onPressSwap={actions.handleSwapPress}
                                    onPressRescheduleTomorrow={actions.handleRescheduleTomorrow}
                                    onPressMore={actions.setActionSheetTask}
                                />
                            ))
                        )}

                        {/* Aktivitas Pendukung */}
                        <View style={[styles.sectionHeader, { marginTop: SPACING.md }]}>
                            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                                Aktivitas Pendukung
                            </Text>
                            <Text style={[styles.slotCount, { color: colors.textSecondary }]}>
                                {supporting.length} Tersedia
                            </Text>
                        </View>

                        {supporting.length === 0 ? (
                            <EmptyState
                                icon="leaf-outline"
                                description="Belum ada aktivitas pendukung. Tugas opsional bisa ditambahkan di sini bila energimu masih cukup."
                            />
                        ) : (
                            supporting.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    readOnly={isOffline}
                                    isSwapTargetMode={Boolean(actions.swapSourceTask)}
                                    onToggleDone={actions.handleToggleDone}
                                    onPressFocus={handleStartFocus}
                                    onPressSwap={actions.handleSwapPress}
                                    onPressMore={actions.setActionSheetTask}
                                />
                            ))
                        )}
                    </>
                )}

                {/* Quick Start Focus Banner */}
                <View style={styles.focusBanner}>
                    <View style={styles.focusBannerTop}>
                        <Text style={styles.focusTag}>
                            RUANG TENANG
                        </Text>
                        <Text style={styles.focusDuration}>
                            {nextFocusTask ? `${nextFocusTask.planned_minutes} Menit` : '25 Menit'}
                        </Text>
                    </View>
                    <Text style={styles.focusBannerTitle}>
                        Siap Melangkah Santai?
                    </Text>
                    <Text style={styles.focusBannerDesc}>
                        {nextFocusTask
                            ? `Mulai sesi fokus untuk agenda: "${nextFocusTask.title}"`
                            : 'Mulai sesi fokus tanpa distraksi kapan saja kamu siap.'}
                    </Text>
                    <Pressable
                        style={[styles.focusBannerBtn, isOffline && { opacity: 0.5 }]}
                        onPress={() => handleStartFocus(nextFocusTask)}
                        disabled={isOffline}
                    >
                        <Ionicons name="play" size={16} color={COLORS.primaryDark} />
                        <Text style={styles.focusBannerBtnText}>
                            MULAI FOKUS SEKARANG
                        </Text>
                    </Pressable>
                </View>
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
                selectedDate={actions.rescheduleTarget?.planned_date.slice(0, 10) ?? todayStr}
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
    scrollContent: {
        paddingBottom: SPACING.lg,
    },
    greetingCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
    },
    greetingTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 8,
    },
    greetingTitle: {
        flex: 1,
        fontSize: 20,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    dateBadge: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    greetingQuote: {
        marginTop: 8,
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.primaryDark,
    },
    progressCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    progressTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    progressSubtitle: {
        marginTop: 2,
        fontSize: 12,
        color: COLORS.textSecondary,
    },
    progressPill: {
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: RADIUS.pill,
    },
    progressPillText: {
        fontSize: 12,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
    progressTrack: {
        height: 10,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.pill,
    },
    swapBanner: {
        backgroundColor: COLORS.yellowSoft,
        borderWidth: 1,
        borderColor: COLORS.orange,
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        marginBottom: SPACING.md,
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
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.xs,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    slotCount: {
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
        marginBottom: SPACING.sm,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 19,
    },
    emptyBtn: {
        marginTop: 12,
        backgroundColor: COLORS.primarySoft,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: RADIUS.md,
    },
    emptyBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
    errorBox: {
        backgroundColor: COLORS.dangerSoft,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.danger,
        padding: SPACING.sm,
        marginBottom: SPACING.md,
    },
    errorText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.danger,
    },
    retryText: {
        marginTop: 6,
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.blue,
    },
    focusBanner: {
        marginTop: SPACING.md,
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.lg,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        padding: SPACING.md,
    },
    focusBannerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    focusTag: {
        fontSize: 11,
        fontWeight: '800',
        color: '#FFFFFF',
        backgroundColor: 'rgba(0,0,0,0.14)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
    },
    focusDuration: {
        fontSize: 12,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    focusBannerTitle: {
        marginTop: 10,
        fontSize: 19,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    focusBannerDesc: {
        marginTop: 4,
        fontSize: 13,
        color: '#F0FDF4',
        lineHeight: 19,
    },
    focusBannerBtn: {
        marginTop: 14,
        backgroundColor: '#FFFFFF',
        borderRadius: RADIUS.md,
        paddingVertical: 13,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    focusBannerBtnText: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
});