import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const ONBOARDING_PREFIX = 'daymark:onboarding:v1:';

export async function hasSeenOnboarding(userId: string): Promise<boolean> {
    try {
        const val = await AsyncStorage.getItem(`${ONBOARDING_PREFIX}${userId}`);
        return val === 'done';
    } catch {
        return true;
    }
}

export async function markOnboardingSeen(userId: string): Promise<void> {
    try {
        await AsyncStorage.setItem(`${ONBOARDING_PREFIX}${userId}`, 'done');
    } catch {
        // Abaikan error storage
    }
}

type OnboardingModalProps = {
    visible: boolean;
    onClose: () => void;
};

const SLIDES = [
    {
        icon: 'star' as const,
        iconBg: COLORS.primarySoft,
        iconColor: COLORS.primaryDark,
        badge: 'LANGKAH 1 · 3 PRIORITAS',
        title: 'Pilih Maksimal 3 Prioritas Utama',
        desc: 'Daripada menumpuk puluhan tugas yang bikin kewalahan, DAYMARK membatasi 3 misi utama per hari agar energimu terfokus dan tenang.',
    },
    {
        icon: 'grid' as const,
        iconBg: COLORS.blueSoft,
        iconColor: COLORS.blue,
        badge: 'LANGKAH 2 · 4 PILAR HIDUP',
        title: 'Jaga Keseimbangan Tanpa Sempurna',
        desc: 'Kelompokkan niatmu ke 4 pilar: Belajar, Kesehatan, Relasi, dan Me-Time. Kamu bisa memantau proporsinya dengan bahasa yang suportif.',
    },
    {
        icon: 'leaf' as const,
        iconBg: COLORS.orangeSoft,
        iconColor: COLORS.orange,
        badge: 'LANGKAH 3 · RITME SANTAI',
        title: 'Fokus Tenang & Refleksi Tanpa Beban',
        desc: 'Gunakan Mode Sesi Tenang saat bekerja, geser tugas ke besok tanpa rasa bersalah, dan tutup hari dengan refleksi singkat.',
    },
];

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
    const [step, setStep] = useState(0);
    const current = SLIDES[step];
    const isLast = step === SLIDES.length - 1;

    const handleClose = () => {
        setStep(0);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={handleClose}
        >
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.container}>
                    <View style={styles.topRow}>
                        <View style={styles.brandPill}>
                            <Text style={styles.brandText}>PANDUAN DAYMARK</Text>
                        </View>
                        <Pressable onPress={handleClose} hitSlop={8}>
                            <Text style={styles.skipText}>Lewati</Text>
                        </Pressable>
                    </View>

                    <View style={styles.centerCard}>
                        <View style={[styles.iconWrap, { backgroundColor: current.iconBg }]}>
                            <Ionicons name={current.icon} size={46} color={current.iconColor} />
                        </View>

                        <Text style={styles.badgeText}>{current.badge}</Text>
                        <Text style={styles.title}>{current.title}</Text>
                        <Text style={styles.desc}>{current.desc}</Text>

                        <View style={styles.dotsRow}>
                            {SLIDES.map((_, idx) => (
                                <View
                                    key={idx}
                                    style={[styles.dot, idx === step && styles.dotActive]}
                                />
                            ))}
                        </View>
                    </View>

                    <View style={styles.bottomRow}>
                        {step > 0 ? (
                            <Pressable
                                style={styles.backBtn}
                                onPress={() => setStep((s) => Math.max(0, s - 1))}
                            >
                                <Text style={styles.backBtnText}>Kembali</Text>
                            </Pressable>
                        ) : (
                            <View style={{ width: 92 }} />
                        )}

                        <Pressable
                            style={styles.nextBtn}
                            onPress={() => {
                                if (isLast) {
                                    handleClose();
                                } else {
                                    setStep((s) => s + 1);
                                }
                            }}
                        >
                            <Text style={styles.nextBtnText}>
                                {isLast ? 'MULAI SEKARANG' : 'LANJUT'}
                            </Text>
                            <Ionicons
                                name={isLast ? 'checkmark-circle' : 'arrow-forward'}
                                size={18}
                                color="#FFFFFF"
                            />
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, padding: SPACING.lg, justifyContent: 'space-between' },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    brandPill: {
        backgroundColor: COLORS.primarySoft,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
    },
    brandText: { fontSize: 11, fontWeight: '800', color: COLORS.primaryDark, letterSpacing: 0.4 },
    skipText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
    centerCard: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.lg,
        alignItems: 'center',
    },
    iconWrap: {
        width: 92,
        height: 92,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.md,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '800',
        color: COLORS.primaryDark,
        letterSpacing: 0.5,
        marginBottom: 8,
    },
    title: {
        fontSize: 21,
        fontWeight: '800',
        color: COLORS.textPrimary,
        textAlign: 'center',
        lineHeight: 28,
    },
    desc: {
        marginTop: 12,
        fontSize: 14.5,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    dotsRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: SPACING.lg,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.border,
    },
    dotActive: {
        width: 24,
        backgroundColor: COLORS.primary,
    },
    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    backBtn: {
        width: 92,
        paddingVertical: 14,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        alignItems: 'center',
    },
    backBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
    nextBtn: {
        flex: 1,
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
    nextBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800', letterSpacing: 0.4 },
});