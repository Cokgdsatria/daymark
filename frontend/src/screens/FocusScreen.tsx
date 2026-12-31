import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    AppState,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { CalmSessionModal } from '../components/CalmSessionModal';
import { DailyFocusProgressCard } from '../components/DailyFocusProgressCard';
import { FinishSessionModal } from '../components/FinishSessionModal';
import { FocusTimerRing } from '../components/FocusTimerRing';
import { OfflineBanner } from '../components/OfflineBanner';
import { ScreenShell } from '../components/ScreenShell';
import { TaskPickerModal } from '../components/TaskPickerModal';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useThemeColors } from '../hooks/useThemeColors';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ApiError } from '../services/apiClient';
import {
    clearActiveFocusDraft,
    DailyFocusProgress,
    finishFocusSession,
    getCalmAutoPreference,
    loadActiveFocusDraft,
    loadDailyFocusProgress,
    pauseFocusSession,
    recordDailyFocusProgress,
    resumeFocusSession,
    saveActiveFocusDraft,
    setCalmAutoPreference,
    startFocusSession,
} from '../services/focusService';
import { fetchTasksByDateCached, Task } from '../services/taskService';
import { getTodayDateString } from '../utils/date';
import { getFocusEncouragement } from '../utils/encouragement';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Focus'>,
    NativeStackScreenProps<RootStackParamList>
>;

type FocusPhase = 'idle' | 'running' | 'paused' | 'timeup';

type SelectedTarget = {
    id: string;
    title: string;
    plannedMinutes: number;
};

const DURATION_PRESETS = [
    { minutes: 15, label: '15 MNT', sub: 'cepat' },
    { minutes: 25, label: '25 MNT', sub: 'fokus' },
    { minutes: 50, label: '50 MNT', sub: 'mendalam' },
];

function formatDurationSummary(actualSeconds: number): string {
    const safe = Math.max(0, Math.floor(actualSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    if (mins === 0) return `${secs} detik`;
    if (secs === 0) return `${mins} menit`;
    return `${mins} menit ${secs} detik`;
}

export function FocusScreen({ navigation, route }: Props) {
    const { profile } = useAuth();
    const { colors, isHighContrast } = useThemeColors();
    const todayStr = getTodayDateString();

    const [todayTasks, setTodayTasks] = useState<Task[]>([]);
    const [isLoadingTasks, setIsLoadingTasks] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [finishModalVisible, setFinishModalVisible] = useState(false);
    const [calmModeVisible, setCalmModeVisible] = useState(false);
    const [autoCalmMode, setAutoCalmMode] = useState(true);

    const [dailyProgress, setDailyProgress] = useState<DailyFocusProgress>({
        date: todayStr,
        focusSeconds: 0,
        sessionCount: 0,
    });

    const [selectedTask, setSelectedTask] = useState<SelectedTarget | null>(null);
    const [durationMode, setDurationMode] = useState<'preset' | 'custom'>('preset');
    const [selectedMinutes, setSelectedMinutes] = useState(25);
    const [customMinutesText, setCustomMinutesText] = useState('10');

    const [phase, setPhase] = useState<FocusPhase>('idle');
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [totalSeconds, setTotalSeconds] = useState(25 * 60);
    const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [syncedAt, setSyncedAt] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [summaryMsg, setSummaryMsg] = useState<string | null>(null);

    const endTimeRef = useRef<number | null>(null);
    const restoredRef = useRef(false);

    const applyMinutes = useCallback((mins: number) => {
        const safeMins = Math.max(1, Math.min(180, mins));
        if ([15, 25, 50].includes(safeMins)) {
            setDurationMode('preset');
            setSelectedMinutes(safeMins);
        } else {
            setDurationMode('custom');
            setCustomMinutesText(String(safeMins));
        }
        setTotalSeconds(safeMins * 60);
        setRemainingSeconds(safeMins * 60);
    }, []);

    useEffect(() => {
        if (phase === 'idle' && !selectedTask && !route.params?.taskId && profile) {
            applyMinutes(profile.default_focus_minutes);
        }
    }, [profile, phase, selectedTask, route.params?.taskId, applyMinutes]);

    const loadTodayTasks = useCallback(async () => {
        setIsLoadingTasks(true);
        try {
            const res = await fetchTasksByDateCached(getTodayDateString());
            setTodayTasks(res.data);
            setIsOffline(res.fromCache);
            setSyncedAt(res.syncedAt);
        } catch {
            // Abaikan silently saat background refresh daftar tugas
        } finally {
            setIsLoadingTasks(false);
        }
    }, []);

    // Muat preferensi Mode Tenang, progres harian, & pulihkan sesi aktif jika sempat force-close
    useEffect(() => {
        if (restoredRef.current) return;
        restoredRef.current = true;

        void Promise.all([
            loadActiveFocusDraft(),
            loadDailyFocusProgress(getTodayDateString()),
            getCalmAutoPreference(),
        ]).then(([draft, progress, calmPref]) => {
            setDailyProgress(progress);
            setAutoCalmMode(calmPref);

            if (!draft) return;

            setSelectedTask({
                id: draft.taskId,
                title: draft.taskTitle,
                plannedMinutes: draft.plannedMinutes,
            });
            setActiveSessionId(draft.sessionId);
            setTotalSeconds(draft.totalSeconds);

            const mins = Math.max(1, Math.round(draft.totalSeconds / 60));
            if ([15, 25, 50].includes(mins)) {
                setDurationMode('preset');
                setSelectedMinutes(mins);
            } else {
                setDurationMode('custom');
                setCustomMinutesText(String(mins));
            }

            if (draft.phase === 'running' && draft.endTimeMs !== null) {
                const left = Math.max(0, Math.ceil((draft.endTimeMs - Date.now()) / 1000));
                if (left <= 0) {
                    endTimeRef.current = null;
                    setRemainingSeconds(0);
                    setPhase('timeup');
                    setCalmModeVisible(false);
                    setFinishModalVisible(true);
                } else {
                    endTimeRef.current = draft.endTimeMs;
                    setRemainingSeconds(left);
                    setPhase('running');
                    if (calmPref) setCalmModeVisible(true);
                }
            } else if (draft.phase === 'timeup') {
                endTimeRef.current = null;
                setRemainingSeconds(0);
                setPhase('timeup');
                setCalmModeVisible(false);
                setFinishModalVisible(true);
            } else {
                endTimeRef.current = null;
                setRemainingSeconds(draft.remainingSeconds);
                setPhase('paused');
            }
        });
    }, []);

    // Auto-isi target saat datang dari tombol "Fokus" atau "Simpan & Mulai Fokus"
    useEffect(() => {
        const params = route.params;
        if (!params?.taskId || phase !== 'idle') return;

        const mins = params.plannedMinutes ?? 25;
        setSelectedTask({
            id: params.taskId,
            title: params.taskTitle ?? 'Tugas Fokus',
            plannedMinutes: mins,
        });
        applyMinutes(mins);
        setErrorMsg(null);
        setSummaryMsg(null);
    }, [route.params, phase, applyMinutes]);

    useFocusEffect(
        useCallback(() => {
            void loadTodayTasks();
        }, [loadTodayTasks])
    );

    const syncRunningTimer = useCallback(() => {
        if (endTimeRef.current === null) return;
        const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setRemainingSeconds(left);

        if (left <= 0) {
            endTimeRef.current = null;
            setPhase('timeup');
            setFinishModalVisible(true);
            if (activeSessionId && selectedTask) {
                void saveActiveFocusDraft({
                    sessionId: activeSessionId,
                    taskId: selectedTask.id,
                    taskTitle: selectedTask.title,
                    plannedMinutes: selectedTask.plannedMinutes,
                    totalSeconds,
                    remainingSeconds: 0,
                    phase: 'timeup',
                    endTimeMs: null,
                });
            }
        }
    }, [activeSessionId, selectedTask, totalSeconds]);

    // Interval hitung mundur saat running
    useEffect(() => {
        if (phase !== 'running' || endTimeRef.current === null) return;
        const timerId = setInterval(syncRunningTimer, 500);
        return () => clearInterval(timerId);
    }, [phase, syncRunningTimer]);

    // Sinkronisasi akurat saat aplikasi kembali dari background / layar terkunci
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active' && phase === 'running') {
                syncRunningTimer();
            }
        });
        return () => subscription.remove();
    }, [phase, syncRunningTimer]);

    const completedTasksCount = useMemo(() => {
        let count = 0;
        for (const t of todayTasks) {
            if (t.status === 'selesai') count += 1;
        }
        return count;
    }, [todayTasks]);

    const handleToggleAutoCalm = useCallback(
        (value: boolean) => {
            setAutoCalmMode(value);
            void setCalmAutoPreference(value);
            if (value && phase === 'running') {
                setCalmModeVisible(true);
            }
        },
        [phase]
    );


    const handleSelectTask = useCallback(
        (task: Task) => {
            setSelectedTask({
                id: task.id,
                title: task.title,
                plannedMinutes: task.planned_minutes,
            });
            applyMinutes(task.planned_minutes);
            setErrorMsg(null);
            setSummaryMsg(null);
        },
        [applyMinutes]
    );

    const handleSelectPreset = (mins: number) => {
        if (phase !== 'idle') return;
        setDurationMode('preset');
        setSelectedMinutes(mins);
        setTotalSeconds(mins * 60);
        setRemainingSeconds(mins * 60);
    };

    const handleChangeCustomMinutes = (text: string) => {
        const cleaned = text.replace(/[^0-9]/g, '');
        setCustomMinutesText(cleaned);
        const parsed = parseInt(cleaned, 10);
        if (phase === 'idle' && !Number.isNaN(parsed) && parsed > 0) {
            const clamped = Math.min(180, parsed);
            setTotalSeconds(clamped * 60);
            setRemainingSeconds(clamped * 60);
        }
    };

    const handleStart = async () => {
        if (!selectedTask) {
            setErrorMsg('Pilih tugas target terlebih dahulu sebelum memulai fokus.');
            return;
        }
        const effectiveMins =
            durationMode === 'preset'
                ? selectedMinutes
                : parseInt(customMinutesText, 10) || 0;
        if (effectiveMins <= 0) {
            setErrorMsg('Durasi fokus minimal 1 menit.');
            return;
        }

        setErrorMsg(null);
        setSummaryMsg(null);
        setIsSubmitting(true);
        try {
            const session = await startFocusSession(selectedTask.id);
            const secs = effectiveMins * 60;
            const endMs = Date.now() + secs * 1000;

            setActiveSessionId(session.id);
            setTotalSeconds(secs);
            setRemainingSeconds(secs);
            endTimeRef.current = endMs;
            setPhase('running');

            if (autoCalmMode) {
                setCalmModeVisible(true);
            }

            await saveActiveFocusDraft({
                sessionId: session.id,
                taskId: selectedTask.id,
                taskTitle: selectedTask.title,
                plannedMinutes: selectedTask.plannedMinutes,
                totalSeconds: secs,
                remainingSeconds: secs,
                phase: 'running',
                endTimeMs: endMs,
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal memulai sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePause = async () => {
        if (!activeSessionId || !selectedTask) return;
        setErrorMsg(null);
        setIsSubmitting(true);
        try {
            await pauseFocusSession(activeSessionId);
            const left =
                endTimeRef.current !== null
                    ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
                    : remainingSeconds;

            endTimeRef.current = null;
            setRemainingSeconds(left);
            setPhase('paused');

            await saveActiveFocusDraft({
                sessionId: activeSessionId,
                taskId: selectedTask.id,
                taskTitle: selectedTask.title,
                plannedMinutes: selectedTask.plannedMinutes,
                totalSeconds,
                remainingSeconds: left,
                phase: 'paused',
                endTimeMs: null,
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal menjeda sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResume = async () => {
        if (!activeSessionId || !selectedTask) return;
        setErrorMsg(null);
        setIsSubmitting(true);
        try {
            await resumeFocusSession(activeSessionId);
            const endMs = Date.now() + remainingSeconds * 1000;
            endTimeRef.current = endMs;
            setPhase('running');

            if (autoCalmMode) {
                setCalmModeVisible(true);
            }

            await saveActiveFocusDraft({
                sessionId: activeSessionId,
                taskId: selectedTask.id,
                taskTitle: selectedTask.title,
                plannedMinutes: selectedTask.plannedMinutes,
                totalSeconds,
                remainingSeconds,
                phase: 'running',
                endTimeMs: endMs,
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal melanjutkan sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRequestFinish = useCallback(() => {
        setCalmModeVisible(false);
        setFinishModalVisible(true);
    }, []);

    const handleConfirmFinish = async (options: {
        markTaskCompleted: boolean;
        finishEarly: boolean;
    }) => {
        if (!activeSessionId) return;
        setErrorMsg(null);
        setIsSubmitting(true);
        try {
            const finished = await finishFocusSession(activeSessionId, options);
            await clearActiveFocusDraft();

            endTimeRef.current = null;
            setFinishModalVisible(false);
            setActiveSessionId(null);
            setPhase('idle');
            setRemainingSeconds(totalSeconds);

            const durationText = formatDurationSummary(finished.actual_seconds);
            if (options.finishEarly) {
                setSummaryMsg(
                    `Sesi diakhiri lebih awal (${durationText} tercatat). Istirahat sejenak, kamu tetap hebat!`
                );
            } else if (options.markTaskCompleted) {
                setSummaryMsg(
                    `Sesi selesai (${durationText} tercatat) dan tugas ditandai selesai!`
                );
                setSelectedTask(null);
            } else {
                setSummaryMsg(
                    `Sesi selesai (${durationText} tercatat). Tugas tetap aktif untuk sesi berikutnya.`
                );
            }

            void loadTodayTasks();
        } catch (err) {
            if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
                await clearActiveFocusDraft();
                endTimeRef.current = null;
                setFinishModalVisible(false);
                setActiveSessionId(null);
                setPhase('idle');
                setRemainingSeconds(totalSeconds);
            }
            const msg = err instanceof Error ? err.message : 'Gagal menyelesaikan sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const statusLabel =
        phase === 'running'
            ? 'Irama terjaga!'
            : phase === 'paused'
              ? 'Sesi dijeda sejenak'
              : phase === 'timeup'
                ? 'Waktu fokus tercapai!'
                : 'Siap memulai fokus';

    const isLocked = phase !== 'idle';
    const focusQuote = useMemo(
        () => getFocusEncouragement(todayStr, phase),
        [todayStr, phase]
    );

    return (
        <ScreenShell
            headerSubtitle="FOKUS"
            onPressSettings={() => navigation.navigate('Settings')}
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Pill Pilih Target Tugas */}
                <Pressable
                    style={[
                        styles.targetPill,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: isHighContrast ? 1.5 : 1,
                        },
                        isLocked && styles.targetPillLocked,
                    ]}
                    onPress={() => {
                        if (!isLocked) setPickerVisible(true);
                    }}
                    disabled={isLocked}
                    accessibilityRole="button"
                    accessibilityLabel={
                        selectedTask
                            ? `Target fokus: ${selectedTask.title}. Ketuk untuk mengganti.`
                            : 'Pilih tugas target fokus'
                    }
                    accessibilityState={{ disabled: isLocked }}
                >
                    <Ionicons name="radio-button-on" size={16} color={COLORS.primaryDark} />
                    <Text style={styles.targetLabel} numberOfLines={1}>
                        <Text style={styles.targetPrefix}>FOKUS PADA: </Text>
                        {selectedTask ? selectedTask.title : 'Pilih Tugas Target'}
                    </Text>
                    {!isLocked ? (
                        <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
                    ) : (
                        <Ionicons name="lock-closed" size={14} color={COLORS.textSecondary} />
                    )}
                </Pressable>

                <OfflineBanner
                    visible={isOffline}
                    syncedAt={syncedAt}
                    onRetry={() => void loadTodayTasks()}
                />

                {summaryMsg ? (
                    <View style={styles.summaryBox}>
                        <Ionicons name="checkmark-circle" size={18} color={COLORS.primaryDark} />
                        <Text style={styles.summaryText}>{summaryMsg}</Text>
                    </View>
                ) : null}

                {errorMsg ? (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                    </View>
                ) : null}

                {/* Lingkaran Countdown */}
                <View style={styles.ringSection}>
                    <FocusTimerRing
                        remainingSeconds={remainingSeconds}
                        totalSeconds={totalSeconds}
                        statusLabel={statusLabel}
                        phase={phase === 'timeup' ? 'paused' : phase}
                    />
                </View>

                {/* Preset Durasi: 15m / 25m / 50m / Khusus */}
                <View style={styles.presetRow}>
                    {DURATION_PRESETS.map((preset) => {
                        const active =
                            durationMode === 'preset' && selectedMinutes === preset.minutes;
                        return (
                            <Pressable
                                key={preset.minutes}
                                style={[
                                    styles.presetBtn,
                                    active && styles.presetBtnActive,
                                    isLocked && styles.disabledOpacity,
                                ]}
                                onPress={() => handleSelectPreset(preset.minutes)}
                                disabled={isLocked}
                            >
                                <Text
                                    style={[
                                        styles.presetVal,
                                        active && styles.presetTextActive,
                                    ]}
                                >
                                    {preset.label}
                                </Text>
                                <Text
                                    style={[
                                        styles.presetSub,
                                        active && styles.presetTextActive,
                                    ]}
                                >
                                    ({preset.sub})
                                </Text>
                            </Pressable>
                        );
                    })}

                    <Pressable
                        style={[
                            styles.presetBtn,
                            durationMode === 'custom' && styles.presetBtnActive,
                            isLocked && styles.disabledOpacity,
                        ]}
                        onPress={() => {
                            if (isLocked) return;
                            setDurationMode('custom');
                            const parsed = parseInt(customMinutesText, 10) || 10;
                            setTotalSeconds(parsed * 60);
                            setRemainingSeconds(parsed * 60);
                        }}
                        disabled={isLocked}
                    >
                        <Text
                            style={[
                                styles.presetVal,
                                durationMode === 'custom' && styles.presetTextActive,
                            ]}
                        >
                            KHUSUS
                        </Text>
                        <Text
                            style={[
                                styles.presetSub,
                                durationMode === 'custom' && styles.presetTextActive,
                            ]}
                        >
                            (bebas)
                        </Text>
                    </Pressable>
                </View>

                {durationMode === 'custom' ? (
                    <View style={styles.customBox}>
                        <Text style={styles.customLabel}>Durasi khusus (menit):</Text>
                        <TextInput
                            value={customMinutesText}
                            onChangeText={handleChangeCustomMinutes}
                            keyboardType="number-pad"
                            maxLength={3}
                            editable={!isLocked}
                            style={styles.customInput}
                        />
                    </View>
                ) : null}

                {/* Toggle Otomatis Mode Sesi Tenang */}
                <View
                    style={[
                        styles.calmToggleRow,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: isHighContrast ? 1.5 : 1,
                        },
                    ]}
                >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={[styles.calmToggleTitle, { color: colors.textPrimary }]}>
                            Mode Sesi Tenang Otomatis
                        </Text>
                        <Text style={[styles.calmToggleDesc, { color: colors.textSecondary }]}>
                            Tutup menu lain selama timer berjalan agar minim distraksi.
                        </Text>
                    </View>
                    <Switch
                        value={autoCalmMode}
                        onValueChange={handleToggleAutoCalm}
                        accessibilityLabel="Aktifkan Mode Sesi Tenang Otomatis"
                        trackColor={{ false: colors.border, true: colors.primaryBorder }}
                        thumbColor={autoCalmMode ? colors.primary : '#FFFFFF'}
                    />
                </View>

                {/* Tombol Aksi Utama */}
                {phase === 'idle' ? (
                    <Pressable
                        style={[
                            styles.primaryBtn,
                            (isSubmitting || isOffline) && styles.disabledOpacity,
                        ]}
                        onPress={() => void handleStart()}
                        disabled={isSubmitting || isOffline}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons name="play" size={18} color="#FFFFFF" />
                                <Text style={styles.primaryBtnText}>MULAI FOKUS</Text>
                            </>
                        )}
                    </Pressable>
                ) : phase === 'running' ? (
                    <>
                        <View style={styles.actionRow}>
                            <Pressable
                                style={[styles.pauseBtnFlex, isSubmitting && styles.disabledOpacity]}
                                onPress={() => void handlePause()}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color={COLORS.textPrimary} />
                                ) : (
                                    <>
                                        <Ionicons name="pause" size={17} color={COLORS.textPrimary} />
                                        <Text style={styles.pauseBtnText}>JEDA</Text>
                                    </>
                                )}
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.primaryBtnFlex,
                                    isSubmitting && styles.disabledOpacity,
                                ]}
                                onPress={handleRequestFinish}
                                disabled={isSubmitting}
                            >
                                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                                <Text style={styles.primaryBtnText}>SELESAIKAN</Text>
                            </Pressable>
                        </View>

                        <Pressable
                            style={styles.enterCalmBtn}
                            onPress={() => setCalmModeVisible(true)}
                        >
                            <Ionicons name="expand-outline" size={15} color={COLORS.blue} />
                            <Text style={styles.enterCalmText}>Buka Mode Sesi Tenang</Text>
                        </Pressable>
                    </>
                ) : phase === 'paused' ? (
                    <>
                        <View style={styles.actionRow}>
                            <Pressable
                                style={[styles.pauseBtnFlex, isSubmitting && styles.disabledOpacity]}
                                onPress={() => void handleResume()}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color={COLORS.textPrimary} />
                                ) : (
                                    <>
                                        <Ionicons name="play" size={16} color={COLORS.textPrimary} />
                                        <Text style={styles.pauseBtnText}>LANJUTKAN</Text>
                                    </>
                                )}
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.primaryBtnFlex,
                                    isSubmitting && styles.disabledOpacity,
                                ]}
                                onPress={handleRequestFinish}
                                disabled={isSubmitting}
                            >
                                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                                <Text style={styles.primaryBtnText}>SELESAIKAN</Text>
                            </Pressable>
                        </View>

                        <Pressable
                            style={styles.enterCalmBtn}
                            onPress={() => setCalmModeVisible(true)}
                        >
                            <Ionicons name="expand-outline" size={15} color={COLORS.blue} />
                            <Text style={styles.enterCalmText}>Buka Mode Sesi Tenang</Text>
                        </Pressable>
                    </>
                ) : (
                    <Pressable
                        style={styles.primaryBtn}
                        onPress={handleRequestFinish}
                    >
                        <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.primaryBtnText}>SELESAIKAN SESI</Text>
                    </Pressable>
                )}

                {/* Indikator Progres Fokus Harian */}
                <DailyFocusProgressCard
                    focusSeconds={dailyProgress.focusSeconds}
                    sessionCount={dailyProgress.sessionCount}
                    completedTasksCount={completedTasksCount}
                    totalTasksCount={todayTasks.length}
                />

                {/* Kartu Pesan Tenang */}
                <View
                    style={[
                        styles.calmCard,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: isHighContrast ? 1.5 : 1,
                        },
                    ]}
                >
                    <View style={[styles.calmIcon, { backgroundColor: colors.primarySoft }]}>
                        <Ionicons name="leaf" size={20} color={colors.primaryDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.calmTitle, { color: colors.primaryDark }]}>
                            SEMANGAT FOKUS
                        </Text>
                        <Text style={[styles.calmQuote, { color: colors.textPrimary }]}>
                            "{focusQuote}"
                        </Text>
                    </View>
                </View>
            </ScrollView>

            <TaskPickerModal
                visible={pickerVisible}
                tasks={todayTasks}
                selectedTaskId={selectedTask?.id ?? null}
                isLoading={isLoadingTasks}
                onSelect={handleSelectTask}
                onClose={() => setPickerVisible(false)}
            />

            <CalmSessionModal
                visible={calmModeVisible && (phase === 'running' || phase === 'paused')}
                taskTitle={selectedTask?.title ?? 'Tugas Fokus'}
                phase={phase === 'paused' ? 'paused' : 'running'}
                remainingSeconds={remainingSeconds}
                totalSeconds={totalSeconds}
                isSubmitting={isSubmitting}
                onPause={() => void handlePause()}
                onResume={() => void handleResume()}
                onRequestFinish={handleRequestFinish}
                onExitCalmMode={() => setCalmModeVisible(false)}
            />

            <FinishSessionModal
                visible={finishModalVisible}
                taskTitle={selectedTask?.title ?? 'Tugas Fokus'}
                isTimeUp={phase === 'timeup'}
                isSubmitting={isSubmitting}
                onFinish={(opts) => void handleConfirmFinish(opts)}
                onClose={() => setFinishModalVisible(false)}
            />
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: SPACING.lg,
    },
    targetPill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.pill,
        paddingHorizontal: 14,
        paddingVertical: 11,
        marginBottom: SPACING.sm,
    },
    targetPillLocked: {
        backgroundColor: COLORS.surfaceMuted,
    },
    targetLabel: {
        flex: 1,
        fontSize: 13.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    targetPrefix: {
        fontSize: 11.5,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    summaryBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        marginBottom: SPACING.sm,
    },
    summaryText: {
        flex: 1,
        fontSize: 12.5,
        fontWeight: '700',
        color: COLORS.primaryDark,
        lineHeight: 18,
    },
    errorBox: {
        backgroundColor: COLORS.dangerSoft,
        borderWidth: 1,
        borderColor: COLORS.danger,
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        marginBottom: SPACING.sm,
    },
    errorText: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.danger,
    },
    ringSection: {
        marginVertical: SPACING.md,
    },
    presetRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: SPACING.sm,
    },
    presetBtn: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderBottomWidth: 3,
        borderBottomColor: '#CBD5E1',
        borderRadius: RADIUS.md,
        paddingVertical: 10,
        alignItems: 'center',
    },
    presetBtnActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primaryDark,
        borderBottomColor: COLORS.primaryDark,
    },
    presetVal: {
        fontSize: 12,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    presetSub: {
        marginTop: 2,
        fontSize: 10.5,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    presetTextActive: {
        color: '#FFFFFF',
    },
    customBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: SPACING.sm,
    },
    customLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    customInput: {
        width: 72,
        textAlign: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        paddingVertical: 6,
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    calmToggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: SPACING.sm,
    },
    calmToggleTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    calmToggleDesc: {
        marginTop: 2,
        fontSize: 11.5,
        color: COLORS.textSecondary,
    },
    primaryBtn: {
        marginTop: SPACING.xs,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        borderRadius: RADIUS.md,
        paddingVertical: 15,
    },
    primaryBtnFlex: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        borderRadius: RADIUS.md,
        paddingVertical: 14,
    },
    primaryBtnText: {
        color: '#FFFFFF',
        fontSize: 14.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    pauseBtnFlex: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderBottomWidth: 4,
        borderBottomColor: '#CBD5E1',
        borderRadius: RADIUS.md,
        paddingVertical: 14,
    },
    pauseBtnText: {
        color: COLORS.textPrimary,
        fontSize: 14.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    actionRow: {
        marginTop: SPACING.xs,
        flexDirection: 'row',
        gap: 10,
    },
    enterCalmBtn: {
        marginTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
    },
    enterCalmText: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.blue,
    },
    disabledOpacity: {
        opacity: 0.55,
    },
    calmCard: {
        marginTop: SPACING.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
    },
    calmIcon: {
        width: 42,
        height: 42,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    calmTitle: {
        fontSize: 11.5,
        fontWeight: '800',
        color: COLORS.orange,
        marginBottom: 2,
    },
    calmQuote: {
        fontSize: 13,
        color: COLORS.textPrimary,
        lineHeight: 19,
    },
});