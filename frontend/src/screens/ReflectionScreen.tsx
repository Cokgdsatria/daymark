import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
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
import { ReflectionPromptCard } from '../components/ReflectionPromptCard';
import { ScreenShell } from '../components/ScreenShell';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
    fetchReflectionByDate,
    saveReflectionByDate,
} from '../services/reflectionService';
import {
    formatIndonesianDate,
    formatLocalYYYYMMDD,
    getTodayDateString,
} from '../utils/date';

type Props = CompositeScreenProps <
    BottomTabScreenProps<MainTabParamList, 'Reflection'>,
    NativeStackScreenProps<RootStackParamList>
>

type ReflectionTab = 'daily' | 'summary';

function shiftDateYmd(ymd: string, deltaDays: number): string {
    const base = new Date(`${ymd.slice(0, 10)}T00:00:00`);
    base.setDate(base.getDate() + deltaDays);
    return formatLocalYYYYMMDD(base);
}


export function ReflectionScreen({ navigation }: Props) {
    const todayStr = getTodayDateString();

    const [activeTab, setActiveTab] = useState<ReflectionTab>('daily');
    const [selectedDate, setSelectedDate] = useState<string>(todayStr);
    const [calendarVisible, setCalendarVisible] = useState(false);

    const [wentWell, setWentWell] = useState('');
    const [feltHeavy, setFeltHeavy] = useState('');
    const [adjustTomorrow, setAdjustTomorrow] = useState('');

    const [hasSavedRecord, setHasSavedRecord] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    const loadReflection  = useCallback(async (dateYmd: string) => {
        setIsLoading(true);
        setErrorMsg(null);
        setSavedMsg(null);
        try {
            const data = await fetchReflectionByDate(dateYmd);
            return data;
        } catch (err) {
            const msg = err instanceof Error ? err.message: 'Gagal memuat catatan refleksi';
            setErrorMsg(msg);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            if (activeTab !== 'daily') return;
            let isActive = true;

            void loadReflection(selectedDate).then((data) => {
                if (!isActive || !data) return;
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

    useEffect(() => {
        if (savedMsg) {
            setSavedMsg(null);
        }
    }, [wentWell, feltHeavy, adjustTomorrow ]);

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

    const isToday = selectedDate === todayStr;

    return (
        <ScreenShell
            headerSubtitle="REFLEKSI"
            onPressSettings={() => navigation.navigate('Settings')}
            onPressQuickFocus={() => navigation.navigate('Focus')}
        >
            {/* Segmented Tab: Refleksi Harian | Ringkasan & Riwayat */}
            <View style={styles.tabWrap}>
                <Pressable
                    style={[styles.tabBtn, activeTab === 'daily' && styles.tabBtnActive]}
                    onPress={() => setActiveTab('daily')}
                >
                    <Ionicons 
                        name="create-outline"
                        size={15}
                        color={activeTab === 'daily' ? '#FFFFFF' : COLORS.textSecondary}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            activeTab === 'daily' && styles.tabTextActive,
                        ]}
                    >
                        Refleksi Harian
                    </Text>
                </Pressable>

                <Pressable
                    style={[ styles.tabBtn, activeTab === 'summary' && styles.tabBtnActive ]}
                    onPress={() => setActiveTab('summary')}
                >
                    <Ionicons 
                        name="analytics-outline"
                        size={15}
                        color={activeTab === 'summary' ? '#FFFFFF' : COLORS.textSecondary}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            activeTab === 'summary' && styles.tabTextActive,
                        ]}
                    >
                        Ringkasan & Riwayat
                    </Text>
                </Pressable>
            </View>

            {activeTab === 'summary' ? (
                <View style={styles.placeholderCard}>
                    <View style={styles.placeholderIcon}>
                        <Ionicons name="sparkles" size={24} color={COLORS.blue} />
                    </View>
                    <Text style={styles.placeholderTitle}>
                        Riwayat & Keseimbangan 4 Pilar
                    </Text>
                    <Text style={styles.placeholderText}>
                        Tampilan riwayat refleksi tanggal sebelumnya dan ringkasan
                        keseimbangan 4 pilar mingguan akan dilengkapi di tahap Jumat, 11 Des.
                    </Text>
                </View>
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
                                style={styles.dateArrowBtn}
                                onPress={() => setSelectedDate((d) => shiftDateYmd(d, -1))}
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={18}
                                    color={COLORS.textPrimary}
                                />
                            </Pressable>

                            <Pressable
                                style={styles.dateCenterBtn}
                                onPress={() => setCalendarVisible(true)}
                            >
                                <Ionicons
                                    name="calendar-outline"
                                    size={15}
                                    color={COLORS.blue}
                                />
                                <Text style={styles.dateCenterText}>
                                    {isToday
                                        ? `Hari Ini · ${formatIndonesianDate(selectedDate)}`
                                        : formatIndonesianDate(selectedDate)}
                                </Text>
                            </Pressable>

                            <Pressable
                                style={styles.dateArrowBtn}
                                onPress={() => setSelectedDate((d) => shiftDateYmd(d, 1))}
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color={COLORS.textPrimary}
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
                        ) : null }

                        {isLoading ? (
                            <ActivityIndicator 
                                style={{ marginVertical: 32 }}
                                size="large"
                                color={COLORS.primary}
                            />
                        ) : (
                            <>
                                {/* 3 Kartu Prompt Opsional (Tanpa Chip, Diketik User) */}
                                <ReflectionPromptCard
                                    stepNumber={1}
                                    badgeColor={COLORS.primary}
                                    title="Apa yang berjalan baik hari ini?"
                                    subtitle="Hal kecil atau langkah berarti yang layak kamu apresiasi."
                                    placeholder="Misal: Berhasil fokus nulis skripsi 25 menit dan sempat makan siang tenang..."
                                    value={wentWell}
                                    onChangeText={setWentWell}
                                    editable={!isSaving}
                                />

                                <ReflectionPromptCard
                                    stepNumber={2}
                                    badgeColor={COLORS.danger}
                                    title="Apa yang terasa berat?"
                                    subtitle="Beri ruang untuk kelelahan tanpa menghukum diri sendiri."
                                    placeholder="Misal: Merasa lelah setelah kelas siang atau kurang fokus sore hari..."
                                    value={feltHeavy}
                                    onChangeText={setFeltHeavy}
                                    editable={!isSaving}
                                />

                                <ReflectionPromptCard
                                    stepNumber={3}
                                    badgeColor={COLORS.orange}
                                    title="Apa yang ingin disesuaikan besok?"
                                    subtitle="Eksperimen lembut untuk membuat hari esok lebih lapang."
                                    placeholder="Misal: Tidur lebih awal jam 23.00, tidak perlu memaksa semua selesai..."
                                    value={adjustTomorrow}
                                    onChangeText={setAdjustTomorrow}
                                    editable={!isSaving}
                                />

                                 {/* 1 Tombol Simpan Utama */}
                                <Pressable
                                    style={[
                                        styles.saveBtn,
                                        isSaving && styles.disabledBtn,
                                    ]}
                                    onPress={() => void handleSave()}
                                    disabled={isSaving}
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

                                {/* Kartu Pesan Bijak Harian */}
                                <View style={styles.wisdomCard}>
                                    <View style={styles.wisdomIcon}>
                                        <Ionicons
                                            name="star"
                                            size={20}
                                            color="#FFFFFF"
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.wisdomQuote}>
                                            "Menyadari batas diri bukanlah kegagalan, melainkan
                                            bentuk kebijaksanaan."
                                        </Text>
                                        <Text style={styles.wisdomLabel}>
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
    placeholderCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.lg,
        alignItems: 'center',
        marginTop: SPACING.sm,
    },
    placeholderIcon: {
        width: 48,
        height: 48,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.blueSoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.sm,
    },
    placeholderTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.textPrimary,
        textAlign: 'center',
    },
    placeholderText: {
        marginTop: 6,
        fontSize: 13.5,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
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
    }
});