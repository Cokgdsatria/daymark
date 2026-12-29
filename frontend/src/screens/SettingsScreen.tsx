import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { fetchWeeklySummaryCached, WeeklySummary } from '../services/balanceService';
import { exportMyData, UpdateProfilePayload } from '../services/profileService';
import { supabase } from '../services/supabase';

const FOCUS_PRESETS = [15, 25, 50];
const THEME_OPTIONS: { key: NonNullable<UpdateProfilePayload['theme']>; label: string }[] = [
    { key: 'calm', label: 'Terang Tenang' },
    { key: 'high_contrast', label: 'Kontras' },
    { key: 'system', label: 'Sistem' },
];
const TIMEZONE_PRESETS = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'];

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DM';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function SettingsScreen() {
    const {
        user,
        profile,
        isLoadingProfile,
        profileError,
        refreshProfile,
        updateProfileSettings,
        deleteAccountData,
        openOnboarding,
        biometricEnabled,
        biometricSupported,
        toggleBiometricLock,
        signOut,
    } = useAuth();

    const [summary, setSummary] = useState<WeeklySummary | null>(null);
    const [isSavingPref, setIsSavingPref] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    // Modal Edit Profil
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editName, setEditName] = useState('');
    const [editTimezone, setEditTimezone] = useState('Asia/Jakarta');

    // Modal Ubah Kata Sandi
    const [pwdModalVisible, setPwdModalVisible] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSavingPwd, setIsSavingPwd] = useState(false);

    // Modal Hapus Seluruh Data
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    useFocusEffect(
        useCallback(() => {
            let isActive = true;
            void fetchWeeklySummaryCached()
                .then((res) => {
                    if (isActive) setSummary(res.data);
                })
                .catch(() => {
                    // Abaikan silently untuk mini-stat
                });
            return () => {
                isActive = false;
            };
        }, [])
    );

    const displayName =
        profile?.display_name ||
        (typeof user?.user_metadata?.display_name === 'string' &&
            user.user_metadata.display_name) ||
        'Pengguna DAYMARK';

    const defaultMinutes = profile?.default_focus_minutes ?? 25;
    const currentTheme = profile?.theme || 'calm';
    const notifEnabled = profile?.notifications_enabled ?? true;

    const handlePatchPreference = async (payload: UpdateProfilePayload) => {
        setIsSavingPref(true);
        const { error } = await updateProfileSettings(payload);
        setIsSavingPref(false);
        if (error) {
            Alert.alert('Gagal Menyimpan', error);
        }
    };

    const handleOpenEditProfile = () => {
        setEditName(displayName === 'Pengguna DAYMARK' ? '' : displayName);
        setEditTimezone(profile?.timezone || 'Asia/Jakarta');
        setEditModalVisible(true);
    };

    const handleSaveProfileModal = async () => {
        const cleanName = editName.trim();
        if (!cleanName) {
            Alert.alert('Nama Kosong', 'Nama panggilan tidak boleh kosong.');
            return;
        }
        await handlePatchPreference({ display_name: cleanName, timezone: editTimezone });
        setEditModalVisible(false);
    };

    const handleChangePassword = async () => {
        if (newPassword.length < 6) {
            Alert.alert('Terlalu Pendek', 'Kata sandi baru minimal 6 karakter.');
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('Tidak Cocok', 'Konfirmasi kata sandi harus sama.');
            return;
        }
        setIsSavingPwd(true);
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        setIsSavingPwd(false);
        if (error) {
            Alert.alert('Gagal Mengubah Sandi', error.message);
            return;
        }
        setNewPassword('');
        setConfirmPassword('');
        setPwdModalVisible(false);
        Alert.alert('Berhasil', 'Kata sandi kamu telah diperbarui.');
    };

    const handleExportData = async () => {
        setIsExporting(true);
        try {
            const exported = await exportMyData();
            const jsonText = JSON.stringify(exported, null, 2);
            await Share.share({
                title: 'Salinan Data DAYMARK',
                message: jsonText,
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Gagal mengekspor data.';
            Alert.alert('Ekspor Gagal', msg);
        } finally {
            setIsExporting(false);
        }
    };

    const handleConfirmDeleteAccount = async () => {
        if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') {
            Alert.alert('Konfirmasi Belum Sesuai', 'Ketik kata HAPUS untuk melanjutkan.');
            return;
        }
        setIsDeleting(true);
        const { error } = await deleteAccountData();
        setIsDeleting(false);
        if (error) {
            Alert.alert('Gagal Menghapus Data', error);
            return;
        }
        setDeleteModalVisible(false);
    };

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await signOut();
        setIsLoggingOut(false);
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Kartu Profil Atas */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarWrap}>
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarInitials}>{getInitials(displayName)}</Text>
                        </View>
                        <View style={styles.leafBadge}>
                            <Ionicons name="leaf" size={13} color="#FFFFFF" />
                        </View>
                    </View>

                    <Text style={styles.accountName}>{displayName}</Text>
                    <Text style={styles.accountEmail}>{user?.email ?? '-'}</Text>

                    <View style={styles.rolePill}>
                        <Ionicons name="leaf-outline" size={13} color={COLORS.primaryDark} />
                        <Text style={styles.rolePillText}>Pejuang Ritme Tenang</Text>
                    </View>

                    {isLoadingProfile ? (
                        <ActivityIndicator style={{ marginTop: 10 }} color={COLORS.primary} />
                    ) : profileError ? (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{profileError}</Text>
                            <Pressable onPress={() => void refreshProfile()} style={styles.retryBtn}>
                                <Text style={styles.retryText}>Coba Muat Ulang</Text>
                            </Pressable>
                        </View>
                    ) : null}

                    <Pressable style={styles.editProfileBtn} onPress={handleOpenEditProfile}>
                        <Ionicons name="pencil" size={14} color={COLORS.blue} />
                        <Text style={styles.editProfileText}>Edit Profil</Text>
                    </Pressable>
                </View>

                {/* 3 Kartu Statistik Mini (Tanpa Streak Gamifikasi) */}
                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <View style={[styles.statIcon, { backgroundColor: COLORS.primarySoft }]}>
                            <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                        </View>
                        <Text style={styles.statVal}>{summary?.total_completed ?? 0}</Text>
                        <Text style={styles.statLabel}>Misi Selesai</Text>
                    </View>

                    <View style={styles.statCard}>
                        <View style={[styles.statIcon, { backgroundColor: COLORS.blueSoft }]}>
                            <Ionicons name="hourglass" size={18} color={COLORS.blue} />
                        </View>
                        <Text style={styles.statVal}>{summary?.total_focus_minutes ?? 0}m</Text>
                        <Text style={styles.statLabel}>Fokus Minggu</Text>
                    </View>

                    <View style={styles.statCard}>
                        <View style={[styles.statIcon, { backgroundColor: COLORS.orangeSoft }]}>
                            <Ionicons name="timer" size={18} color={COLORS.orange} />
                        </View>
                        <Text style={styles.statVal}>{defaultMinutes}m</Text>
                        <Text style={styles.statLabel}>Fokus Default</Text>
                    </View>
                </View>

                {/* Pengaturan Ritme & Preferensi */}
                <Text style={styles.sectionTitle}>Pengaturan Ritme & Fokus</Text>
                <View style={styles.groupCard}>
                    <View style={styles.prefBlock}>
                        <Text style={styles.settingTitle}>Durasi Fokus Default</Text>
                        <Text style={styles.settingDesc}>
                            Dipakai otomatis saat membuka timer Fokus & Tambah Niat.
                        </Text>
                        <View style={styles.chipRow}>
                            {FOCUS_PRESETS.map((mins) => {
                                const active = defaultMinutes === mins;
                                return (
                                    <Pressable
                                        key={mins}
                                        style={[styles.choiceChip, active && styles.choiceChipActive]}
                                        onPress={() =>
                                            void handlePatchPreference({
                                                default_focus_minutes: mins,
                                            })
                                        }
                                        disabled={isSavingPref}
                                    >
                                        <Text
                                            style={[
                                                styles.choiceText,
                                                active && styles.choiceTextActive,
                                            ]}
                                        >
                                            {mins} Menit
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.prefBlock}>
                        <Text style={styles.settingTitle}>Preferensi Tampilan</Text>
                        <Text style={styles.settingDesc}>
                            Zona waktu aktif: {profile?.timezone ?? 'Asia/Jakarta'}
                        </Text>
                        <View style={styles.chipRow}>
                            {THEME_OPTIONS.map((opt) => {
                                const active = currentTheme === opt.key;
                                return (
                                    <Pressable
                                        key={opt.key}
                                        style={[styles.choiceChip, active && styles.choiceChipActive]}
                                        onPress={() =>
                                            void handlePatchPreference({ theme: opt.key })
                                        }
                                        disabled={isSavingPref}
                                    >
                                        <Text
                                            style={[
                                                styles.choiceText,
                                                active && styles.choiceTextActive,
                                            ]}
                                        >
                                            {opt.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.switchRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>Pengingat Lembut</Text>
                            <Text style={styles.settingDesc}>
                                Notifikasi santai tanpa tekanan
                            </Text>
                        </View>
                        <Switch
                            value={notifEnabled}
                            onValueChange={(val) =>
                                void handlePatchPreference({ notifications_enabled: val })
                            }
                            disabled={isSavingPref}
                            trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
                            thumbColor={notifEnabled ? COLORS.primary : '#FFFFFF'}
                        />
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.switchRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>Kunci dengan Face ID / Passcode</Text>
                            <Text style={styles.settingDesc}>
                                {biometricSupported
                                    ? 'Minta verifikasi 1x saat aplikasi baru dibuka.'
                                    : 'Perangkat ini belum mengaktifkan biometrik/passcode.'}
                            </Text>
                        </View>
                        <Switch
                            value={biometricSupported && biometricEnabled}
                            onValueChange={(val) => void toggleBiometricLock(val)}
                            disabled={!biometricSupported}
                            trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
                            thumbColor={
                                biometricEnabled && biometricSupported ? COLORS.primary : '#FFFFFF'
                            }
                        />
                    </View>
                </View>

                {/* Akun & Data */}
                <Text style={styles.sectionTitle}>Akun & Data</Text>
                <View style={styles.groupCard}>
                    <Pressable style={styles.menuRow} onPress={openOnboarding}>
                        <View style={[styles.menuIcon, { backgroundColor: COLORS.primarySoft }]}>
                            <Ionicons name="compass-outline" size={18} color={COLORS.primaryDark} />
                        </View>
                        <Text style={styles.menuText}>Panduan DAYMARK (Onboarding)</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                    </Pressable>

                    <View style={styles.divider} />

                    <Pressable style={styles.menuRow} onPress={() => setPwdModalVisible(true)}>
                        <View style={[styles.menuIcon, { backgroundColor: COLORS.blueSoft }]}>
                            <Ionicons name="lock-closed" size={18} color={COLORS.blue} />
                        </View>
                        <Text style={styles.menuText}>Ubah Kata Sandi</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                    </Pressable>

                    <View style={styles.divider} />

                    <Pressable
                        style={styles.menuRow}
                        onPress={() => void handleExportData()}
                        disabled={isExporting}
                    >
                        <View style={[styles.menuIcon, { backgroundColor: COLORS.orangeSoft }]}>
                            <Ionicons name="download-outline" size={18} color={COLORS.orange} />
                        </View>
                        <Text style={styles.menuText}>
                            {isExporting ? 'Menyiapkan salinan data...' : 'Ekspor Salinan Data (JSON)'}
                        </Text>
                        {isExporting ? (
                            <ActivityIndicator size="small" color={COLORS.orange} />
                        ) : (
                            <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                        )}
                    </Pressable>

                    <View style={styles.divider} />

                    <Pressable
                        style={styles.menuRow}
                        onPress={() =>
                            Alert.alert(
                                'Tentang DAYMARK',
                                'DAYMARK MVP v1.0\nPendamping produktivitas tenang berbasis 3 Prioritas Utama dan 4 Pilar Keseimbangan Hidup.'
                            )
                        }
                    >
                        <View style={[styles.menuIcon, { backgroundColor: COLORS.purpleSoft }]}>
                            <Ionicons name="information-circle" size={18} color={COLORS.purple} />
                        </View>
                        <Text style={styles.menuText}>Tentang DAYMARK</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                    </Pressable>
                </View>

                {/* Tombol Keluar & Hapus Data */}
                <Pressable
                    style={styles.logoutButton}
                    onPress={handleLogout}
                    disabled={isLoggingOut}
                >
                    {isLoggingOut ? (
                        <ActivityIndicator color={COLORS.danger} />
                    ) : (
                        <>
                            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
                            <Text style={styles.logoutText}>KELUAR AKUN</Text>
                        </>
                    )}
                </Pressable>

                <Pressable
                    style={styles.deleteDataBtn}
                    onPress={() => {
                        setDeleteConfirmText('');
                        setDeleteModalVisible(true);
                    }}
                >
                    <Text style={styles.deleteDataText}>Hapus Seluruh Data & Reset Akun</Text>
                </Pressable>
            </ScrollView>

            {/* Modal Edit Profil */}
            <Modal visible={editModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Edit Profil</Text>
                        <Text style={styles.modalLabel}>Nama Panggilan</Text>
                        <TextInput
                            value={editName}
                            onChangeText={setEditName}
                            placeholder="Masukkan nama panggilan"
                            style={styles.modalInput}
                        />
                        <Text style={styles.modalLabel}>Zona Waktu</Text>
                        <View style={styles.chipRow}>
                            {TIMEZONE_PRESETS.map((tz) => {
                                const active = editTimezone === tz;
                                return (
                                    <Pressable
                                        key={tz}
                                        style={[styles.choiceChip, active && styles.choiceChipActive]}
                                        onPress={() => setEditTimezone(tz)}
                                    >
                                        <Text
                                            style={[
                                                styles.choiceText,
                                                active && styles.choiceTextActive,
                                            ]}
                                        >
                                            {tz.replace('Asia/', '')}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.modalCancelBtn}
                                onPress={() => setEditModalVisible(false)}
                            >
                                <Text style={styles.modalCancelText}>Batal</Text>
                            </Pressable>
                            <Pressable
                                style={styles.modalSaveBtn}
                                onPress={() => void handleSaveProfileModal()}
                                disabled={isSavingPref}
                            >
                                <Text style={styles.modalSaveText}>Simpan</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal Ubah Kata Sandi */}
            <Modal visible={pwdModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Ubah Kata Sandi</Text>
                        <Text style={styles.modalLabel}>Kata Sandi Baru</Text>
                        <TextInput
                            value={newPassword}
                            onChangeText={setNewPassword}
                            secureTextEntry
                            placeholder="Minimal 6 karakter"
                            style={styles.modalInput}
                        />
                        <Text style={styles.modalLabel}>Konfirmasi Kata Sandi</Text>
                        <TextInput
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry
                            placeholder="Ulangi kata sandi baru"
                            style={styles.modalInput}
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.modalCancelBtn}
                                onPress={() => setPwdModalVisible(false)}
                            >
                                <Text style={styles.modalCancelText}>Batal</Text>
                            </Pressable>
                            <Pressable
                                style={styles.modalSaveBtn}
                                onPress={() => void handleChangePassword()}
                                disabled={isSavingPwd}
                            >
                                <Text style={styles.modalSaveText}>
                                    {isSavingPwd ? 'Menyimpan...' : 'Simpan'}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal Hapus Seluruh Data */}
            <Modal visible={deleteModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={[styles.modalTitle, { color: COLORS.danger }]}>
                            Hapus Seluruh Data?
                        </Text>
                        <Text style={styles.deleteWarnDesc}>
                            Semua tugas, sesi fokus, refleksi, dan profil kamu akan dihapus
                            permanen dari server serta perangkat. Ketik{' '}
                            <Text style={{ fontWeight: '800' }}>HAPUS</Text> untuk konfirmasi.
                        </Text>
                        <TextInput
                            value={deleteConfirmText}
                            onChangeText={setDeleteConfirmText}
                            placeholder="Ketik HAPUS"
                            autoCapitalize="characters"
                            style={styles.modalInput}
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.modalCancelBtn}
                                onPress={() => setDeleteModalVisible(false)}
                                disabled={isDeleting}
                            >
                                <Text style={styles.modalCancelText}>Batal</Text>
                            </Pressable>
                            <Pressable
                                style={styles.modalDangerBtn}
                                onPress={() => void handleConfirmDeleteAccount()}
                                disabled={isDeleting}
                            >
                                <Text style={styles.modalSaveText}>
                                    {isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    scrollContent: { padding: SPACING.md, paddingBottom: SPACING.lg * 2 },
    profileCard: {
        backgroundColor: '#F5FDF0',
        borderRadius: RADIUS.lg,
        borderWidth: 1.5,
        borderColor: COLORS.primaryBorder,
        padding: SPACING.md,
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    avatarWrap: { position: 'relative', marginBottom: 10 },
    avatarCircle: {
        width: 72,
        height: 72,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.primarySoft,
        borderWidth: 3,
        borderColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitials: { fontSize: 24, fontWeight: '800', color: COLORS.primaryDark },
    leafBadge: {
        position: 'absolute',
        right: -2,
        bottom: -2,
        width: 26,
        height: 26,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.primary,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    accountName: { fontSize: 19, fontWeight: '800', color: COLORS.textPrimary },
    accountEmail: { marginTop: 2, fontSize: 13, color: COLORS.textSecondary },
    rolePill: {
        marginTop: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: COLORS.primarySoft,
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: RADIUS.pill,
    },
    rolePillText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
    editProfileBtn: {
        marginTop: 12,
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingVertical: 10,
    },
    editProfileText: { fontSize: 13.5, fontWeight: '800', color: COLORS.textPrimary },
    errorBox: {
        marginTop: 10,
        width: '100%',
        backgroundColor: COLORS.dangerSoft,
        padding: SPACING.sm,
        borderRadius: RADIUS.sm,
    },
    errorText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
    retryBtn: { marginTop: 6 },
    retryText: { fontSize: 12, color: COLORS.blue, fontWeight: '700' },
    statsRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: SPACING.md,
    },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingVertical: 12,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    statIcon: {
        width: 34,
        height: 34,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    statVal: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
    statLabel: { marginTop: 2, fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    groupCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: SPACING.md,
        marginBottom: SPACING.md,
    },
    prefBlock: { paddingVertical: 12 },
    chipRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
    choiceChip: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: RADIUS.sm,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        backgroundColor: COLORS.background,
        alignItems: 'center',
    },
    choiceChipActive: {
        backgroundColor: COLORS.primarySoft,
        borderColor: COLORS.primary,
    },
    choiceText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
    choiceTextActive: { color: COLORS.primaryDark, fontWeight: '800' },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },
    settingInfo: { flex: 1, paddingRight: 12 },
    settingTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
    settingDesc: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
    divider: { height: 1, backgroundColor: COLORS.surfaceMuted },
    menuRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 13,
    },
    menuIcon: {
        width: 34,
        height: 34,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuText: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.dangerSoft,
        borderWidth: 1.5,
        borderColor: COLORS.danger,
    },
    logoutText: { color: COLORS.danger, fontSize: 14.5, fontWeight: '800', letterSpacing: 0.3 },
    deleteDataBtn: { marginTop: 14, alignItems: 'center', paddingVertical: 8 },
    deleteDataText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'center',
        padding: SPACING.md,
    },
    modalCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
    },
    modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 10 },
    modalLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.textSecondary, marginTop: 8 },
    modalInput: {
        marginTop: 6,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14.5,
        color: COLORS.textPrimary,
        backgroundColor: COLORS.background,
    },
    deleteWarnDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 6 },
    modalActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: SPACING.md,
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
    },
    modalCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
    modalSaveBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
    },
    modalDangerBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.danger,
        alignItems: 'center',
    },
    modalSaveText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
