import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FocusTimerRing } from '../components/FocusTimerRing';
import { ScreenShell } from '../components/ScreenShell';
import { TaskPickerModal } from '../components/TaskPickerModal';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { pauseFocusSession, startFocusSession } from '../services/focusService';
import { fetchTasksByDate, Task } from '../services/taskService';
import { getTodayDateString } from '../utils/date';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Focus'>,
    NativeStackScreenProps<RootStackParamList>
>;

type FocusPhase = 'idle' | 'running' | 'paused';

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

export function FocusScreen({ navigation, route }: Props) {
    const [todayTasks, setTodayTasks] = useState<Task[]>([]);
    const [isLoadingTasks, setIsLoadingTasks] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);

    const [selectedTask, setSelectedTask] = useState<SelectedTarget | null>(null);
    const [durationMode, setDurationMode] = useState<'preset' | 'custom'>('preset');
    const [selectedMinutes, setSelectedMinutes] = useState(25);
    const [customMinutesText, setCustomMinutesText] = useState('10');

    const [phase, setPhase] = useState<FocusPhase>('idle');
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [totalSeconds, setTotalSeconds] = useState(25 * 60);
    const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const endTimeRef = useRef<number | null>(null);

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
    }, [route.params, phase, applyMinutes]);

    // Muat daftar tugas hari ini untuk TaskPickerModal
    useFocusEffect(
        useCallback(() => {
            let isActive = true;
            setIsLoadingTasks(true);
            void fetchTasksByDate(getTodayDateString())
                .then((list) => {
                    if (isActive) setTodayTasks(list);
                })
                .catch(() => {
                    // Abaikan silently saat background refresh daftar tugas
                })
                .finally(() => {
                    if (isActive) setIsLoadingTasks(false);
                });
            return () => {
                isActive = false;
            };
        }, [])
    );

    // Hitung mundur berbasis timestamp (O(1), akurat & siap untuk AppState)
    useEffect(() => {
        if (phase !== 'running' || endTimeRef.current === null) return;

        const timerId = setInterval(() => {
            if (endTimeRef.current === null) return;
            const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
            setRemainingSeconds(left);
            if (left <= 0) {
                endTimeRef.current = null;
                setPhase('paused');
            }
        }, 500);

        return () => clearInterval(timerId);
    }, [phase]);

    const handleSelectTask = useCallback(
        (task: Task) => {
            setSelectedTask({
                id: task.id,
                title: task.title,
                plannedMinutes: task.planned_minutes,
            });
            applyMinutes(task.planned_minutes);
            setErrorMsg(null);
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
        setIsSubmitting(true);
        try {
            const session = await startFocusSession(selectedTask.id);
            const secs = effectiveMins * 60;
            setActiveSessionId(session.id);
            setTotalSeconds(secs);
            setRemainingSeconds(secs);
            endTimeRef.current = Date.now() + secs * 1000;
            setPhase('running');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal memulai sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePause = async () => {
        if (!activeSessionId) return;
        setErrorMsg(null);
        setIsSubmitting(true);
        try {
            await pauseFocusSession(activeSessionId);
            if (endTimeRef.current !== null) {
                const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
                setRemainingSeconds(left);
            }
            endTimeRef.current = null;
            setPhase('paused');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal menjeda sesi fokus.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleComingSoonTuesday = () => {
        Alert.alert(
            'Segera Hadir',
            'Akan diaktifkan di Selasa, 8 Des (Lanjutkan & Selesaikan Sesi).'
        );
    };

    const statusLabel =
        phase === 'running'
            ? 'Irama terjaga!'
            : phase === 'paused'
              ? 'Sesi dijeda sejenak'
              : 'Siap memulai fokus';

    const isLocked = phase !== 'idle';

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
                    style={[styles.targetPill, isLocked && styles.targetPillLocked]}
                    onPress={() => {
                        if (!isLocked) setPickerVisible(true);
                    }}
                    disabled={isLocked}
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
                        phase={phase}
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

                {/* Tombol Aksi Utama */}
                {phase === 'idle' ? (
                    <Pressable
                        style={[styles.primaryBtn, isSubmitting && styles.disabledOpacity]}
                        onPress={() => void handleStart()}
                        disabled={isSubmitting}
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
                    <Pressable
                        style={[styles.pauseBtn, isSubmitting && styles.disabledOpacity]}
                        onPress={() => void handlePause()}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color={COLORS.textPrimary} />
                        ) : (
                            <>
                                <Ionicons name="pause" size={18} color={COLORS.textPrimary} />
                                <Text style={styles.pauseBtnText}>JEDA</Text>
                            </>
                        )}
                    </Pressable>
                ) : (
                    <View style={styles.pausedRow}>
                        <Pressable style={styles.pauseBtnFlex} onPress={handleComingSoonTuesday}>
                            <Ionicons name="play" size={16} color={COLORS.textPrimary} />
                            <Text style={styles.pauseBtnText}>LANJUTKAN</Text>
                        </Pressable>
                        <Pressable
                            style={styles.primaryBtnFlex}
                            onPress={handleComingSoonTuesday}
                        >
                            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                            <Text style={styles.primaryBtnText}>SELESAIKAN</Text>
                        </Pressable>
                    </View>
                )}

                {/* Kartu Pesan Tenang */}
                <View style={styles.calmCard}>
                    <View style={styles.calmIcon}>
                        <Ionicons name="leaf" size={20} color={COLORS.primaryDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.calmTitle}>SEMANGAT FOKUS</Text>
                        <Text style={styles.calmQuote}>
                            "Tarik napas dalam. Kerjakan satu hal pada satu waktu!"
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
    pauseBtn: {
        marginTop: SPACING.xs,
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
        paddingVertical: 15,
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
    pausedRow: {
        marginTop: SPACING.xs,
        flexDirection: 'row',
        gap: 10,
    },
    disabledOpacity: {
        opacity: 0.55,
    },
    calmCard: {
        marginTop: SPACING.md,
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