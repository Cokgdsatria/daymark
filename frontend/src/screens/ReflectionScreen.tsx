import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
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
import { OfflineBanner } from '../components/OfflineBanner';
import { ReflectionHistorySection } from '../components/ReflectionHistorySection';
import { ReflectionPromptCard } from '../components/ReflectionPromptCard';
import { ScreenShell } from '../components/ScreenShell';
import { LoadingState } from '../components/StateView';
import { WeeklyBalanceSection } from '../components/WeeklyBalanceSection';
import { COLORS, HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useThemeColors } from '../hooks/useThemeColors';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { fetchWeeklySummaryCached, WeeklySummary } from '../services/balanceService';
import {
    fetchReflectionByDateCached,
    fetchReflectionsByRangeCached,
    Reflection,
    saveReflectionByDate,
} from '../services/reflectionService';
import {
    formatIndonesianDate,
    formatLocalYYYYMMDD,
    getCurrentWeekRange,
    getTodayDateString,
} from '../utils/date';
import { getReflectionEncouragement } from '../utils/encouragement';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Reflection'>,
    NativeStackScreenProps<RootStackParamList>
>;

type ReflectionTab = 'daily' | 'summary';

function shiftDateYmd(ymd: string, deltaDays: number): string {
    const base = new Date(`${ymd.slice(0, 10)}T00:00:00`);
    base.setDate(base.getDate() + deltaDays);
    return formatLocalYYYYMMDD(base);
}

export function ReflectionScreen({ navigation }: Props) {
    const { colors, isHighContrast } = useThemeColors();
    const todayStr = getTodayDateString();
    const currentWeek = getCurrentWeekRange();

    const [activeTab, setActiveTab] = useState<ReflectionTab>('daily');
    const [selectedDate, setSelectedDate] = useState<string>(todayStr);
    const [calendarVisible, setCalendarVisible] = useState(false);

    // State Tab Refleksi Harian
    const [wentWell, setWentWell] = useState('');
    const [feltHeavy, setFeltHeavy] = useState('');
    const [adjustTomorrow, setAdjustTomorrow] = useState('');
    const [hasSavedRecord, setHasSavedRecord] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDailyOffline, setIsDailyOffline] = useState(false);
    const [dailySyncedAt, setDailySyncedAt] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    // State Tab Ringkasan & Riwayat
    const [weekStart, setWeekStart] = useState(currentWeek.from);
    const [weeklySummary, setWeeklySummary] = useState<WeeklySummary | null>(null);
    const [historyList, setHistoryList] = useState<Reflection[]>([]);
    const [isLoadingSummary, setIsLoadingSummary] = useState(false);
    const [isRefreshingSummary, setIsRefreshingSummary] = useState(false);
    const [isSummaryOffline, setIsSummaryOffline] = useState(false);
    const [summarySyncedAt, setSummarySyncedAt] = useState<number | null>(null);
    const [summaryError, setSummaryError] = useState<string | null>(null);

    const loadReflection = useCallback(async (dateYmd: string) => {
        setIsLoading(true);
        setErrorMsg(null);
        setSavedMsg(null);
        try {
            return await fetchReflectionByDateCached(dateYmd);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Gagal memuat catatan refleksi.';
            setErrorMsg(msg);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const loadSummaryAndHistory = useCallback(
        async (startYmd: string, isPullRefresh = false) => {
            if (isPullRefresh) {
                setIsRefreshingSummary(true);
            } else {
                setIsLoadingSummary(true);
            }
            setSummaryError(null);
            try {
                const endYmd = shiftDateYmd(startYmd, 6);
                const [summaryRes, historyRes] = await Promise.all([
                    fetchWeeklySummaryCached(startYmd),
                    fetchReflectionsByRangeCached(startYmd, endYmd),
                ]);
                return {
                    summaryRes: summaryRes.data,
                    historyRes: historyRes.data,
                    fromCache: summaryRes.fromCache || historyRes.fromCache,
                    syncedAt: summaryRes.syncedAt ?? historyRes.syncedAt,
                };
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : 'Gagal memuat ringkasan & riwayat.';
                setSummaryError(msg);
                return null;
            } finally {
                setIsLoadingSummary(false);
                setIsRefreshingSummary(false);
            }
        },
        []
    );

    useFocusEffect(
        useCallback(() => {
            if (activeTab !== 'daily') return;
            let isActive = true;

            void loadReflection(selectedDate).then((res) => {
                if (!isActive || !res) return;
                const data = res.data;
                setIsDailyOffline(res.fromCache);
                setDailySyncedAt(res.syncedAt);
                setWentWell(data.went_well ?? '');
                setFeltHeavy(data.felt_heavy ?? '');
                setAdjustTomorrow(data.adjust_tomorrow ?? '');
                setHasSavedRecord(Boolean(data.id));
            });

            return () => {
                isActive = false;
            };
        }, [activeTab, selectedDate, loadReflection])
    );

    useFocusEffect(
        useCallback(() => {
            if (activeTab !== 'summary') return;
            let isActive = true;

            void loadSummaryAndHistory(weekStart, false).then((res) => {
                if (!isActive || !res) return;
                setWeeklySummary(res.summaryRes);
                setHistoryList(res.historyRes);
                setIsSummaryOffline(res.fromCache);
                setSummarySyncedAt(res.syncedAt);
            });

            return () => {
                isActive = false;
            };
        }, [activeTab, weekStart, loadSummaryAndHistory])
    );

    useEffect(() => {
        if (savedMsg) {
            setSavedMsg(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wentWell, feltHeavy, adjustTomorrow]);

    const handleSave = async () => {
        const cleanWentWell = wentWell.trim();
        const cleanFeltHeavy = feltHeavy.trim();
        const cleanAdjustTomorrow = adjustTomorrow.trim();

        if (!cleanWentWell && !cleanFeltHeavy && !cleanAdjustTomorrow) {
            setErrorMsg('Isi minimal 1 catatan dulu sebelum menyimpan.');
            setSavedMsg(null);
            return;
        }

        setErrorMsg(null);
        setSavedMsg(null);
        setIsSaving(true);
        try {
            const res = await saveReflectionByDate(selectedDate, {
                went_well: cleanWentWell,
                felt_heavy: cleanFeltHeavy,
                adjust_tomorrow: cleanAdjustTomorrow,
            });
            setWentWell(res.data.went_well ?? '');
            setFeltHeavy(res.data.felt_heavy ?? '');
            setAdjustTomorrow(res.data.adjust_tomorrow ?? '');
            setHasSavedRecord(true);
            setSavedMsg(res.message || 'Refleksi berhasil disimpan.');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal menyimpan refleksi.';
            setErrorMsg(msg);
        } finally {
            setIsSaving(false);
        }
    };

    const handleRefreshSummary = useCallback(async () => {
        const res = await loadSummaryAndHistory(weekStart, true);
        if (res) {
            setWeeklySummary(res.summaryRes);
            setHistoryList(res.historyRes);
            setIsSummaryOffline(res.fromCache);
            setSummarySyncedAt(res.syncedAt);
        }
    }, [weekStart, loadSummaryAndHistory]);

    const handleSelectHistoryDate = useCallback((ymd: string) => {
        setSelectedDate(ymd);
        setActiveTab('daily');
    }, []);

    const isToday = selectedDate === todayStr;
    const wisdomQuote = getReflectionEncouragement(selectedDate);

    return (
        <ScreenShell
            headerSubtitle="REFLEKSI"
            onPressSettings={() => navigation.navigate('Settings')}
            onPressQuickFocus={() => navigation.navigate('Focus')}
        >
            {/* Segmented Tab: Refleksi Harian | Ringkasan & Riwayat */}
            <View
                style={[
                    styles.tabWrap,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: isHighContrast ? 1.5 : 1,
                    },
                ]}
            >
                <Pressable
                    style={[
                        styles.tabBtn,
                        activeTab === 'daily' && { backgroundColor: colors.primary },
                    ]}
                    onPress={() => setActiveTab('daily')}
                    accessibilityRole="tab"
                    accessibilityLabel="Tab Refleksi Harian"
                    accessibilityState={{ selected: activeTab === 'daily' }}
                >
                    <Ionicons
                        name="create-outline"
                        size={15}
                        color={activeTab === 'daily' ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            { color: colors.textSecondary },
                            activeTab === 'daily' && styles.tabTextActive,
                        ]}
                    >
                        Refleksi Harian
                    </Text>
                </Pressable>

                <Pressable
                    style={[
                        styles.tabBtn,
                        activeTab === 'summary' && { backgroundColor: colors.primary },
                    ]}
                    onPress={() => setActiveTab('summary')}
                    accessibilityRole="tab"
                    accessibilityLabel="Tab Ringkasan dan Riwayat"
                    accessibilityState={{ selected: activeTab === 'summary' }}
                >
                    <Ionicons
                        name="analytics-outline"
                        size={15}
                        color={activeTab === 'summary' ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            { color: colors.textSecondary },
                            activeTab === 'summary' && styles.tabTextActive,
                        ]}
                    >
                        Ringkasan & Riwayat
                    </Text>
                </Pressable>
            </View>

            {activeTab === 'summary' ? (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshingSummary}
                            onRefresh={() => void handleRefreshSummary()}
                            tintColor={COLORS.primary}
                        />
                    }
                >
                    {/* Navigasi Minggu */}
                    <View style={styles.dateBar}>
                        <Pressable
                            style={[styles.dateArrowBtn, { borderColor: colors.border }]}
                            onPress={() => setWeekStart((w) => shiftDateYmd(w, -7))}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Minggu sebelumnya"
                        >
                            <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
                        </Pressable>

                        <Pressable
                            style={[styles.dateCenterBtn, { borderColor: colors.border }]}
                            onPress={() => setWeekStart(currentWeek.from)}
                            accessibilityRole="button"
                            accessibilityLabel="Kembali ke minggu ini"
                        >
                            <Ionicons name="calendar-outline" size={15} color={colors.blue} />
                            <Text style={[styles.dateCenterText, { color: colors.textPrimary }]}>
                                {formatIndonesianDate(weekStart)} –{' '}
                                {formatIndonesianDate(shiftDateYmd(weekStart, 6))}
                            </Text>
                        </Pressable>

                        <Pressable
                            style={[styles.dateArrowBtn, { borderColor: colors.border }]}
                            onPress={() => setWeekStart((w) => shiftDateYmd(w, 7))}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Minggu berikutnya"
                        >
                            <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
                        </Pressable>
                    </View>

                    <OfflineBanner
                        visible={isSummaryOffline}
                        syncedAt={summarySyncedAt}
                        onRetry={() => void handleRefreshSummary()}
                    />

                    {summaryError ? (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{summaryError}</Text>
                        </View>
                    ) : null}

                    {isLoadingSummary && !weeklySummary ? (
                        <LoadingState label="Memuat ringkasan & riwayat refleksi..." />
                    ) : (
                        <>
                            {weeklySummary ? (
                                <WeeklyBalanceSection summary={weeklySummary} />
                            ) : null}

                            <ReflectionHistorySection
                                reflections={historyList}
                                onSelectDate={handleSelectHistoryDate}
                                onPressWriteToday={() => handleSelectHistoryDate(todayStr)}
                            />
                        </>
                    )}
                </ScrollView>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.scrollContent}
                    >
                        {/* Bar Pemilih Tanggal */}
                        <View style={styles.dateBar}>
                            <Pressable
                                style={[styles.dateArrowBtn, { borderColor: colors.border }]}
                                onPress={() => setSelectedDate((d) => shiftDateYmd(d, -1))}
                                hitSlop={HIT_SLOP}
                                accessibilityRole="button"
                                accessibilityLabel="Tanggal sebelumnya"
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={18}
                                    color={colors.textPrimary}
                                />
                            </Pressable>

                            <Pressable
                                style={[styles.dateCenterBtn, { borderColor: colors.border }]}
                                onPress={() => setCalendarVisible(true)}
                                accessibilityRole="button"
                                accessibilityLabel="Pilih tanggal refleksi di kalender"
                            >
                                <Ionicons
                                    name="calendar-outline"
                                    size={15}
                                    color={colors.blue}
                                />
                                <Text style={[styles.dateCenterText, { color: colors.textPrimary }]}>
                                    {isToday
                                        ? `Hari Ini · ${formatIndonesianDate(selectedDate)}`
                                        : formatIndonesianDate(selectedDate)}
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[styles.dateArrowBtn, { borderColor: colors.border }]}
                                onPress={() => setSelectedDate((d) => shiftDateYmd(d, 1))}
                                hitSlop={HIT_SLOP}
                                accessibilityRole="button"
                                accessibilityLabel="Tanggal berikutnya"
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color={colors.textPrimary}
                                />
                            </Pressable>
                        </View>

                        {/* Banner Pemberhentian Tenang */}
                        <View style={styles.banner}>
                            <View style={styles.bannerIcon}>
                                <Ionicons name="happy" size={22} color="#FFFFFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.bannerTitle}>PEMBERHENTIAN TENANG</Text>
                                <Text style={styles.bannerText}>
                                    Jeda & Kenali Ritmemu! Tidak ada jawaban salah atau benar.
                                    Kamu sudah berjuang hari ini!
                                </Text>
                            </View>
                        </View>

                        <OfflineBanner
                            visible={isDailyOffline}
                            syncedAt={dailySyncedAt}
                            onRetry={() => {
                                void loadReflection(selectedDate).then((res) => {
                                    if (!res) return;
                                    const data = res.data;
                                    setIsDailyOffline(res.fromCache);
                                    setDailySyncedAt(res.syncedAt);
                                    setWentWell(data.went_well ?? '');
                                    setFeltHeavy(data.felt_heavy ?? '');
                                    setAdjustTomorrow(data.adjust_tomorrow ?? '');
                                    setHasSavedRecord(Boolean(data.id));
                                });
                            }}
                        />

                        {errorMsg ? (
                            <View style={styles.errorBox}>
                                <Text style={styles.errorText}>{errorMsg}</Text>
                            </View>
                        ) : null}

                        {savedMsg ? (
                            <View style={styles.successBox}>
                                <Ionicons
                                    name="checkmark-circle"
                                    size={18}
                                    color={COLORS.primaryDark}
                                />
                                <Text style={styles.successText}>{savedMsg}</Text>
                            </View>
                        ) : null}

                        {isLoading ? (
                            <LoadingState label="Memuat catatan refleksi..." />
                        ) : (
                            <>
                                <ReflectionPromptCard
                                    stepNumber={1}
                                    badgeColor={COLORS.primary}
                                    title="Apa yang berjalan baik hari ini?"
                                    subtitle="Hal kecil atau langkah berarti yang layak kamu apresiasi."
                                    placeholder="Misal: Berhasil fokus nulis skripsi 25 menit dan sempat makan siang tenang..."
                                    value={wentWell}
                                    onChangeText={setWentWell}
                                    editable={!isSaving && !isDailyOffline}
                                />

                                <ReflectionPromptCard
                                    stepNumber={2}
                                    badgeColor={COLORS.danger}
                                    title="Apa yang terasa berat?"
                                    subtitle="Beri ruang untuk kelelahan tanpa menghukum diri sendiri."
                                    placeholder="Misal: Merasa lelah setelah kelas siang atau kurang fokus sore hari..."
                                    value={feltHeavy}
                                    onChangeText={setFeltHeavy}
                                    editable={!isSaving && !isDailyOffline}
                                />

                                <ReflectionPromptCard
                                    stepNumber={3}
                                    badgeColor={COLORS.orange}
                                    title="Apa yang ingin disesuaikan besok?"
                                    subtitle="Eksperimen lembut untuk membuat hari esok lebih lapang."
                                    placeholder="Misal: Tidur lebih awal jam 23.00, tidak perlu memaksa semua selesai..."
                                    value={adjustTomorrow}
                                    onChangeText={setAdjustTomorrow}
                                    editable={!isSaving && !isDailyOffline}
                                />

                                <Pressable
                                    style={[
                                        styles.saveBtn,
                                        (isSaving || isDailyOffline) && styles.disabledBtn,
                                    ]}
                                    onPress={() => void handleSave()}
                                    disabled={isSaving || isDailyOffline}
                                >
                                    {isSaving ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={20}
                                                color="#FFFFFF"
                                            />
                                            <Text style={styles.saveBtnText}>
                                                {hasSavedRecord
                                                    ? 'PERBARUI REFLEKSI'
                                                    : 'SIMPAN REFLEKSI HARI INI'}
                                            </Text>
                                        </>
                                    )}
                                </Pressable>

                                <View style={styles.privacyRow}>
                                    <Ionicons
                                        name="lock-closed"
                                        size={13}
                                        color={COLORS.primaryDark}
                                    />
                                    <Text style={styles.privacyText}>
                                        Tersimpan aman & privat di akun DAYMARK kamu
                                    </Text>
                                </View>

                                <View style={styles.wisdomCard}>
                                    <View style={styles.wisdomIcon}>
                                        <Ionicons name="star" size={20} color="#FFFFFF" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.wisdomQuote, { color: colors.textPrimary }]}>
                                            "{wisdomQuote}"
                                        </Text>
                                        <Text style={[styles.wisdomLabel, { color: colors.orange }]}>
                                            PESAN BIJAK HARIAN
                                        </Text>
                                    </View>
                                </View>
                            </>
                        )}
                    </ScrollView>
                </KeyboardAvoidingView>
            )}

            <CalendarModal
                visible={calendarVisible}
                selectedDate={selectedDate}
                title="Pilih Tanggal Refleksi"
                onSelectDate={setSelectedDate}
                onClose={() => setCalendarVisible(false)}
            />
        </ScreenShell>
    );
}

const styles = StyleSheet.create({
    tabWrap: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 4,
        gap: 6,
        marginBottom: SPACING.sm,
    },
    tabBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: RADIUS.sm,
    },
    tabBtnActive: {
        backgroundColor: COLORS.primary,
    },
    tabText: {
        fontSize: 12.5,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    tabTextActive: {
        color: '#FFFFFF',
        fontWeight: '800',
    },
    scrollContent: {
        paddingBottom: SPACING.lg,
    },
    dateBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: SPACING.sm,
    },
    dateArrowBtn: {
        width: 38,
        height: 38,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dateCenterBtn: {
        flex: 1,
        height: 38,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
    },
    dateCenterText: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.blueSoft,
        borderRadius: RADIUS.lg,
        borderWidth: 1.5,
        borderColor: '#7DD3FC',
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    bannerIcon: {
        width: 40,
        height: 40,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.blue,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bannerTitle: {
        fontSize: 11.5,
        fontWeight: '800',
        color: COLORS.blue,
        letterSpacing: 0.4,
    },
    bannerText: {
        marginTop: 3,
        fontSize: 12.5,
        fontWeight: '600',
        color: COLORS.textPrimary,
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
    successBox: {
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
    successText: {
        flex: 1,
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.primaryDark,
    },
    saveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        borderRadius: RADIUS.lg,
        paddingVertical: 15,
    },
    disabledBtn: {
        opacity: 0.6,
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontSize: 14.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    privacyRow: {
        marginTop: SPACING.sm,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    privacyText: {
        fontSize: 11.5,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    wisdomCard: {
        marginTop: SPACING.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.yellowSoft,
        borderWidth: 1.5,
        borderColor: '#FCD34D',
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
    },
    wisdomIcon: {
        width: 40,
        height: 40,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.orange,
        alignItems: 'center',
        justifyContent: 'center',
    },
    wisdomQuote: {
        fontSize: 13,
        fontWeight: '700',
        fontStyle: 'italic',
        color: COLORS.textPrimary,
        lineHeight: 19,
    },
    wisdomLabel: {
        marginTop: 4,
        fontSize: 10.5,
        fontWeight: '800',
        color: COLORS.orange,
        letterSpacing: 0.4,
    },
});