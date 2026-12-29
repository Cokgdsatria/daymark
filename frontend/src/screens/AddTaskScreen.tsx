import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CalendarModal } from '../components/CalendarModal';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../navigation/types';
import { ApiError } from '../services/apiClient';
import {
    createTask,
    fetchTaskById,
    fetchTasksByDate,
    TaskCategory,
    TaskRole,
    updateTask,
} from '../services/taskService';
import {
    formatIndonesianDate,
    getTodayDateString,
    getTomorrowDateString,
} from '../utils/date';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTask'>;

const PILLAR_OPTIONS: {
    key: TaskCategory;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    soft: string;
}[] = [
    { key: 'Belajar', subtitle: 'Studi & Skill', icon: 'book', color: COLORS.blue, soft: COLORS.blueSoft },
    { key: 'Kesehatan', subtitle: 'Fisik & Gerak', icon: 'fitness', color: COLORS.orange, soft: COLORS.orangeSoft },
    { key: 'Relasi', subtitle: 'Keluarga & Teman', icon: 'people', color: COLORS.primary, soft: COLORS.primarySoft },
    { key: 'Me-Time', subtitle: 'Hobi & Rileks', icon: 'cafe', color: COLORS.purple, soft: COLORS.purpleSoft },
];

const DURATION_PRESETS: { value: number; label: string; sub: string }[] = [
    { value: 15, label: '15m', sub: 'Cepat' },
    { value: 25, label: '25m', sub: 'Fokus' },
    { value: 50, label: '50m', sub: 'Mendalam' },
];


export function AddTaskScreen({ navigation, route }: Props) {
    const { profile } = useAuth();
    const defaultMins = profile?.default_focus_minutes ?? 25;
    const isPresetDefault = [15, 25, 50].includes(defaultMins);

    const taskId = route.params?.taskId;
    const isEditing = Boolean(taskId);

    const todayStr = getTodayDateString();
    const tomorrowStr  = getTomorrowDateString();

    const [title, setTitle] = useState('');
    const [category, setCategory] = useState<TaskCategory>('Belajar');
    const [role, setRole] = useState<TaskRole>('Prioritas Utama');
    const [durationMode, setDurationMode] = useState<'preset' | 'custom'>(
        isPresetDefault ? 'preset' : 'custom'
    );
    const [plannedMinutes, setPlannedMinutes] = useState(
        isPresetDefault ? defaultMins : 25
    );
    const [customMinutesText, setCustomMinutesText] = useState(
        isPresetDefault ? '30' : String(defaultMins)
    );
    const [plannedDate, setPlannedDate] = useState(todayStr);

    const [priorityCount, setPriorityCount] = useState(0);
    const [isLoadingInitial, setIsLoadingInitial] = useState(isEditing);
    const [isSaving, setIsSaving] = useState(false);
    const [calendarVisible, setCalendarVisible] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        if (!taskId) return;
        let isActive = true;
        setIsLoadingInitial(true);
        void fetchTaskById(taskId)
            .then((t) => {
                if (!isActive) return;
                setTitle(t.title);
                setCategory((t.category as TaskCategory) || 'Belajar');
                setRole((t.role as TaskRole) || 'Aktivitas Pendukung');
                setPlannedDate(t.planned_date.slice(0, 10));
                if ([15, 25, 50].includes(t.planned_minutes)) {
                    setDurationMode('preset');
                    setPlannedMinutes(t.planned_minutes);
                } else {
                    setDurationMode('custom');
                    setCustomMinutesText(String(t.planned_minutes));
                }
            })
            .catch((err) => {
                if (!isActive) return;
                const msg = err instanceof Error ? err.message : 'Gagal memuat data tugas.';
                setErrorMsg(msg);
            })
            .finally(() => {
                if (isActive) setIsLoadingInitial(false);
            });
        return () => {
            isActive = false;
        };
    }, [taskId]);

    useEffect(() => {
        let isActive = true;
        void fetchTasksByDate(plannedDate)
            .then((list) => {
                if (!isActive) return;
                const count = list.filter((t) => t.role === 'Prioritas Utama').length;
                setPriorityCount(count);
            })
            .catch(() => {
                // Abaikan silently untuk badge kuota
            });
        return () => {
            isActive = false;
        };
    }, [plannedDate]);

    const resolvedMinutes  =
        durationMode === 'preset'
            ? plannedMinutes
            : parseInt(customMinutesText, 10) || 0;

    const executeSave = async (overrideRole: TaskRole, startFocusAfter: boolean) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) {
            setErrorMsg('Judul target wajib diisi terlebih dahulu.');
            return;
        }
        if (cleanTitle.length > 255) {
            setErrorMsg('Judul target maksimal 255 karakter.');
            return;
        }
        if (resolvedMinutes <= 0) {
            setErrorMsg('Perkiraan waktu minimal 1 menit.');
            return;
        }

        setErrorMsg(null);
        setIsSaving(true);
        try {
            const saved = taskId
                ? await updateTask(taskId, {
                      title: cleanTitle,
                      category,
                      role: overrideRole,
                      planned_date: plannedDate,
                      planned_minutes: resolvedMinutes,
                  })
                : await createTask({
                      title: cleanTitle,
                      category,
                      role: overrideRole,
                      planned_date: plannedDate,
                      planned_minutes: resolvedMinutes,
                  });

            if (startFocusAfter) {
                navigation.navigate('MainTabs', {
                    screen: 'Focus',
                    params: {
                        taskId: saved.id,
                        taskTitle: saved.title,
                        plannedMinutes: saved.planned_minutes,
                    },
                });
            } else {
                navigation.goBack();
            }
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                Alert.alert(
                    'Slot Prioritas Penuh (3/3)',
                    'Slot Prioritas Utama pada tanggal ini sudah penuh. Simpan niat ini sebagai Aktivitas Pendukung saja?',
                    [
                        { text: 'Batal', style: 'cancel' },
                        {
                            text: 'Simpan sebagai Aktivitas Pendukung',
                            onPress: () => {
                                setRole('Aktivitas Pendukung');
                                void executeSave('Aktivitas Pendukung', startFocusAfter);
                            },
                        },
                    ]
                );
            } else {
                const msg = err instanceof Error ? err.message : 'Gagal menyimpan niat.';
                setErrorMsg(msg);
            }
        } finally {
            setIsSaving(false);
        }
    };

    const isCustomDate = plannedDate !== todayStr && plannedDate !== tomorrowStr;

    return (
        <SafeAreaView style={styles.safeArea}>
            {/* Header Modal */}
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

            {isLoadingInitial ? (
                <View>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {errorMsg ? (
                            <View style={styles.errorBox}>
                                <Text style={styles.errorText}>{errorMsg}</Text>
                            </View>
                        ) : null}

                        {/*Input Target */}
                        <View style={styles.card}>
                            <View style={styles.labelRow}>
                                <Text style={styles.cardLabel}>APA TARGET YANG MAU DICAPAI?</Text>
                                <Text style={styles.requiredTag}>Wajib diisi</Text>
                            </View>
                            <TextInput 
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Misal: Baca jurnal Bab 2, Jogging 15m..."
                                placeholderTextColor={COLORS.textSecondary}
                                maxLength={255}
                                style={styles.textInput}
                            />
                            <Text style={styles.helperHint}>
                                Fokus pada tindakan nyata yang bisa kamu selesaikan.
                            </Text>
                        </View>

                        {/* 4 Pilar Keseimbangan */}
                        <View style={styles.sectionHeader}> 
                            <Text style={styles.sectionTitle}>4 PILAR KESEIMBANGAN</Text>
                            <Text style={styles.sectionRight}>Pilih 1 Kategori</Text>
                        </View>

                        <View  style={styles.pillarGrid}>
                             {PILLAR_OPTIONS.map((item) => {
                                const active = category === item.key;
                                return (
                                    <Pressable
                                        key={item.key}
                                        style={[
                                            styles.pillarCard,
                                            active && { borderColor: item.color,
                                                 backgroundColor: '#FAFFF8'
                                            },
                                        ]}
                                        onPress={() => setCategory(item.key)}
                                    >
                                        <View style={[styles.pillarIcon, { backgroundColor: item.soft }]}>
                                            <Ionicons name={item.icon} size={18} color={item.color}/>
                                        </View>
                                        <View style={{ flex: 1}}>
                                            <Text style={styles.pillarName}>{item.key}</Text>
                                            <Text style={styles.pillarSub}>
                                                {item.subtitle}
                                            </Text>
                                        </View>
                                    </Pressable>
                                );
                             })}
                        </View>

                        {/* Peran Aktivitas */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>PERAN AKTIVITAS</Text>
                            <Text style={styles.sectionRightMuted}>Pilih bobot</Text>
                        </View>

                        <Pressable
                            style={[
                                styles.roleCard,
                                role === 'Prioritas Utama' && styles.roleCardActive,
                            ]}
                            onPress={() => setRole('Prioritas Utama')}
                        >
                            <View style={[styles.roleIcon, { backgroundColor: COLORS.yellowSoft }]}>
                                <Ionicons name="star" size={18} color={COLORS.orange} />
                            </View>
                            <View style={{ flex: 1}}>
                                <View style={styles.roleTop}>
                                    <Text style={styles.roleTitle}>Proritas Utama</Text>
                                    <View style={styles.roleBadgeOrange}>
                                        <Text style={styles.roleBadgeOrangeText}>3 Kuota</Text>
                                    </View>
                                </View>
                                <Text style={styles.roleDesc}>Tampil sebagai misi utama harian yang wajib dirayakan bila tuntas.</Text>
                            </View>
                            <Ionicons 
                                name={
                                    role === 'Prioritas Utama'
                                        ? 'checkmark-circle'
                                        : 'ellipse-outline'
                                }
                                size={22}
                                color={
                                    role === 'Prioritas Utama' ? COLORS.primary : COLORS.border
                                }
                            />
                        </Pressable>

                        <Pressable
                            style={[
                                styles.roleCard,
                                role === 'Aktivitas Pendukung' && styles.roleCardActive,
                            ]}
                            onPress={() => setRole('Aktivitas Pendukung')}
                        >
                            <View style={[styles.roleIcon, { backgroundColor: COLORS.surfaceMuted }]}>
                                <Ionicons name="leaf" size={18} color={COLORS.textSecondary}/>
                            </View>
                            <View style={{ flex: 1}}>
                                <View style={styles.roleTop}>
                                    <Text style={styles.roleTitle}>Akctivitas Pendukung</Text>
                                    <View style={styles.roleBadgeGray}>
                                        <Text style={styles.roleBadgeGrayText}>Fleksibel</Text>
                                    </View>
                                </View>
                                <Text style={styles.roleDesc}>
                                    Kerjakan jika energimu masih cukup. Tanpa beban jika ditunda!
                                </Text>
                            </View>
                            <Ionicons 
                                name={
                                    role === 'Aktivitas Pendukung'
                                        ? 'checkmark-circle'
                                        : 'ellipse-outline'
                                }
                                size={22}
                                color={
                                    role === 'Aktivitas Pendukung' ? COLORS.primary : COLORS.border
                                }
                            />
                        </Pressable>

                        {/* Perkiraan Waktu */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>PEKIRAAN WAKTU</Text>
                        </View>

                        <View style={styles.durationRow}>
                            {DURATION_PRESETS.map((d) => {
                                const active = durationMode === 'preset' && plannedMinutes === d.value;
                                return (
                                    <Pressable
                                        key={d.value}
                                        style={[styles.durationBtn, active && styles.durationBtnActive]}
                                        onPress={() => {
                                            setDurationMode('preset');
                                            setPlannedMinutes(d.value);
                                        }}
                                    >
                                        <Text
                                            style={[
                                                styles.durationVal,
                                                active && styles.durationTextActive,
                                            ]}
                                        >
                                            {d.label}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.durationSub,
                                                active && styles.durationTextActive,
                                            ]}
                                        >
                                            {d.sub}
                                        </Text>
                                    </Pressable>
                                );
                            })}

                            <Pressable
                                style={[
                                    styles.durationBtn,
                                    durationMode === 'custom' && styles.durationBtnActive,
                                ]}
                                onPress={() => setDurationMode('custom')}
                            >
                                <Text
                                    style={[
                                        styles.durationVal,
                                        durationMode === 'custom' && styles.durationTextActive,
                                    ]}
                                >
                                    Bebas
                                </Text>
                                <Text
                                    style={[
                                        styles.durationSub,
                                        durationMode === 'custom' && styles.durationTextActive,
                                    ]}
                                >
                                    Santai
                                </Text>
                            </Pressable>
                        </View>

                        {durationMode === 'custom' ? (
                            <View style={styles.customMinuteWrap}>
                                <Text style={styles.customMinuteLabel}>Durasi custom (menit):</Text>
                                 <TextInput
                                    value={customMinutesText}
                                    onChangeText={setCustomMinutesText}
                                    keyboardType="number-pad"
                                    maxLength={3}
                                    style={styles.customMinuteInput}
                                />
                            </View>
                        ): null}

                        {/* Kapan Dikerjakan */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>KAPAN DIKERJAKAN?</Text>
                        </View>

                        <View style={styles.dateRow}>
                            <Pressable
                                style={[
                                    styles.dateBtn,
                                    plannedDate === todayStr && styles.dateBtnActive,
                                ]}
                                onPress={() => setPlannedDate(todayStr)}
                            >
                                <Ionicons
                                    name="today-outline"
                                    size={16}
                                    color={plannedDate === todayStr ? '#FFFFFF' : COLORS.textPrimary}
                                />
                                <Text
                                    style={[
                                        styles.dateBtnText,
                                        plannedDate === todayStr && styles.dateBtnTextActive,
                                    ]}
                                >
                                    Hari Ini
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.dateBtn,
                                    plannedDate === tomorrowStr && styles.dateBtnActive,
                                ]}
                                onPress={() => setPlannedDate(tomorrowStr)}
                            >
                                <Ionicons
                                    name="arrow-redo-outline"
                                    size={16}
                                    color={
                                        plannedDate === tomorrowStr ? '#FFFFFF' : COLORS.textPrimary
                                    }
                                />
                                <Text
                                    style={[
                                        styles.dateBtnText,
                                        plannedDate === tomorrowStr && styles.dateBtnTextActive,
                                    ]}
                                >
                                    Besok
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[styles.calendarBtn, isCustomDate && styles.dateBtnActive]}
                                onPress={() => setCalendarVisible(true)}
                            >
                                <Ionicons
                                    name="calendar-outline"
                                    size={18}
                                    color={isCustomDate ? '#FFFFFF' : COLORS.textPrimary}
                                />
                            </Pressable>
                        </View>

                        {isCustomDate ? (
                            <Text style={styles.pickedDateInfo}>
                                Tanggal dipilih: {formatIndonesianDate(plannedDate)} ({plannedDate})
                            </Text>
                        ): null}

                        {/* Tips Ramah Hari Ini */}
                        <View style={styles.tipCard}>
                            <Text style={styles.tipTitle}>Tips Ramah Hari Ini</Text>
                            <Text style={styles.tipDesc}>
                                Jadwal kosong adalah ruang bernapas, bukan kemalasan. Membatasi niat harian membuat pikiranmu jauh lebih tenang & konsisten.
                            </Text>
                        </View>

                        {/* 2 Tombol CTA */}
                        <Pressable
                            style={[styles.ctaGreen, isSaving && styles.disabledBtn]}
                            onPress={() => void executeSave(role, false)}
                            disabled={isSaving}
                        >
                            {isSaving ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                                    <Text style={styles.ctaText}>
                                        {isEditing ? 'SIMPAN PERUBAHAN' : 'SIMPAN KE RENCANA'}
                                    </Text>
                                </>
                            )}
                        </Pressable>

                        <Pressable
                            style={[styles.ctaBlue, isSaving && styles.disabledBtn]}
                            onPress={() => void executeSave(role, true)}
                            disabled={isSaving}
                        >
                            <Ionicons name="timer" size={18} color="#FFFFFF" />
                            <Text style={styles.ctaText}>SIMPAN & MULAI FOKUS SEKARANG</Text>
                        </Pressable>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}

            <CalendarModal
                visible={calendarVisible}
                selectedDate={plannedDate}
                title="Pilih Tanggal Rencana"
                onSelectDate={setPlannedDate}
                onClose={() => setCalendarVisible(false)}
            />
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
    title: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
    tagline: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
    quotaPill: {
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
    },
    quotaText: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
    loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scrollContent: { padding: SPACING.md, paddingBottom: SPACING.lg * 2 },
    errorBox: {
        backgroundColor: COLORS.dangerSoft,
        borderWidth: 1,
        borderColor: COLORS.danger,
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        marginBottom: SPACING.sm,
    },
    errorText: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    cardLabel: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
    requiredTag: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
    textInput: {
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
    },
    helperHint: { marginTop: 8, fontSize: 12, color: COLORS.textSecondary },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.xs,
    },
    sectionTitle: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
    sectionRight: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
    sectionRightMuted: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
    pillarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: SPACING.md,
    },
    pillarCard: {
        width: '48.3%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        padding: 12,
    },
    pillarIcon: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pillarName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
    pillarSub: { fontSize: 11, color: COLORS.textSecondary },
    roleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
    },
    roleCardActive: {
        borderColor: COLORS.primary,
        backgroundColor: '#FAFFF5',
    },
    roleIcon: {
        width: 38,
        height: 38,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    roleTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    roleTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
    roleBadgeOrange: {
        backgroundColor: COLORS.orangeSoft,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: RADIUS.pill,
    },
    roleBadgeOrangeText: { fontSize: 11, fontWeight: '800', color: COLORS.orange },
    roleBadgeGray: {
        backgroundColor: COLORS.surfaceMuted,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: RADIUS.pill,
    },
    roleBadgeGrayText: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
    roleDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },
    durationRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: SPACING.sm,
    },
    durationBtn: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingVertical: 10,
        alignItems: 'center',
    },
    durationBtnActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primaryDark,
    },
    durationVal: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
    durationSub: { fontSize: 11, color: COLORS.textSecondary },
    durationTextActive: { color: '#FFFFFF' },
    customMinuteWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: SPACING.md,
    },
    customMinuteLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
    customMinuteInput: {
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
    dateRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: SPACING.xs,
    },
    dateBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingVertical: 12,
    },
    dateBtnActive: {
        backgroundColor: COLORS.blue,
        borderColor: '#1289C7',
    },
    dateBtnText: { fontSize: 13.5, fontWeight: '800', color: COLORS.textPrimary },
    dateBtnTextActive: { color: '#FFFFFF' },
    calendarBtn: {
        width: 48,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
    },
    pickedDateInfo: {
        marginTop: 4,
        marginBottom: SPACING.sm,
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.blue,
    },
    tipCard: {
        marginTop: SPACING.sm,
        marginBottom: SPACING.md,
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
    },
    tipTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
    tipDesc: { fontSize: 12.5, color: COLORS.textSecondary, lineHeight: 18 },
    ctaGreen: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        borderRadius: RADIUS.pill,
        paddingVertical: 15,
        marginBottom: SPACING.sm,
    },
    ctaBlue: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.blue,
        borderBottomWidth: 4,
        borderBottomColor: '#1289C7',
        borderRadius: RADIUS.pill,
        paddingVertical: 15,
    },
    ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', letterSpacing: 0.4 },
    disabledBtn: { opacity: 0.6 },
});