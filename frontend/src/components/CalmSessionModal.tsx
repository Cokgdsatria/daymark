import React, { useEffect, useRef } from 'react';
import {
    ActivityIndicator,
    Animated,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView  } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { FocusTimerRing } from './FocusTimerRing';

type CalmSessionModalProps = {
    visible: boolean;
    taskTitle: string;
    phase: 'running' | 'paused';
    remainingSeconds: number;
    totalSeconds: number;
    isSubmitting: boolean;
    onPause: () => void;
    onResume: () => void;
    onRequestFinish: () => void;
    onExitCalmMode: () => void;
};

export function CalmSessionModal({
    visible,
    taskTitle,
    phase,
    remainingSeconds,
    totalSeconds,
    isSubmitting,
    onPause,
    onResume,
    onRequestFinish,
    onExitCalmMode,
}: CalmSessionModalProps) {
    const breathAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (!visible || phase !== 'running') {
            breathAnim.setValue(1);
            return;
        }

        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(breathAnim, {
                    toValue: 1.03,
                    duration: 2800,
                    useNativeDriver: true,
                }),
            ])
        );
        loop.start();

        return () => loop.stop();
    }, [visible, phase, breathAnim]);

    return (
        <Modal
            visible={visible}
            animationType="fade"
            presentationStyle="fullScreen"
            onRequestClose={onExitCalmMode}
        >
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.container}>
                    {/* Bar Atas Minimalis */}
                    <View style={styles.topBar}>
                        <View style={styles.calmBadge}>
                            <Ionicons 
                                name="leaf" size={14} color={COLORS.primaryDark}
                            />
                            <Text style={styles.calmBadgeText}>SESI TENANG</Text>
                        </View>

                        <Pressable style={styles.exitBtn} onPress={onExitCalmMode}>
                            <Ionicons 
                                name="contract-outline" size={15} color={COLORS.textSecondary}
                            />
                            <Text style={styles.exitBtnText}>Keluar Mode Tenang</Text>
                        </Pressable>
                    </View>

                    {/* Target Fokus */}
                    <View style={styles.targetSection}>
                        <Text style={styles.targetPrefix}>SEDANG FOKUS PADA</Text>
                        <Text style={styles.targetTitle} numberOfLines={2}>
                            {taskTitle}
                        </Text>
                    </View>

                    {/*Ring Timer + Breathing Animation */}
                    <Animated.View style={[styles.ringWrap, { transform: [{ scale: breathAnim }] }]}>
                        <FocusTimerRing 
                            remainingSeconds={remainingSeconds}
                            totalSeconds={totalSeconds}
                            statusLabel={
                                phase === 'running' ? 'Bernapas tenang, tetap fokus' : 'Dijeda sejenak'
                            }
                            phase={phase}
                        />
                    </Animated.View>

                    {/* Pesan Supportif */}
                    <Text style={styles.mantraText}>
                        "Tidak perlu terburu-buru. Satu langkah tenang jauh lebih bermakna"
                    </Text>

                    {/* Kontrol Inti */}
                    <View style={styles.actionRow}>
                        {phase === 'running' ? (
                            <Pressable
                                style={[styles.pauseBtn, isSubmitting && styles.disabled]}
                                onPress={onPause}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator 
                                        color={COLORS.textPrimary}
                                    />
                                ) : (
                                    <>
                                        <Ionicons name="pause" size={18} color={COLORS.textPrimary} />
                                        <Text style={styles.pauseText}>JEDA</Text>
                                    </>
                                )}
                            </Pressable>
                        ) : (
                            <Pressable
                                style={[styles.pauseBtn, isSubmitting && styles.disabled]}
                                onPress={onResume}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator  color={COLORS.textPrimary}/>
                                ) : (
                                    <>
                                        <Ionicons name="play" size={17} color={COLORS.textPrimary} />
                                        <Text style={styles.pauseText}>LANJUTKAN</Text>
                                    </>
                                )}
                            </Pressable>
                        )}

                        <Pressable
                            style={[styles.finishBtn, isSubmitting && styles.disabled]}
                            onPress={onRequestFinish}
                            disabled={isSubmitting}
                        >
                            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                            <Text style={styles.finishText}>SELESAIKAN</Text>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F3FAF0',
    },
    container: {
        flex: 1,
        padding: SPACING.lg,
        justifyContent: 'space-between',
    },
     topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    calmBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
    },
    calmBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        color: COLORS.primaryDark,
        letterSpacing: 0.4,
    },
    exitBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: RADIUS.pill,
    },
    exitBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    targetSection: {
        alignItems: 'center',
        paddingHorizontal: SPACING.sm,
    },
    targetPrefix: {
        fontSize: 11,
        fontWeight: '800',
        color: COLORS.textSecondary,
        letterSpacing: 0.8,
        marginBottom: 6,
    },
    targetTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: COLORS.textPrimary,
        textAlign: 'center',
        lineHeight: 26,
    },
    ringWrap: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    mantraText: {
        fontSize: 13.5,
        fontWeight: '600',
        color: COLORS.primaryDark,
        textAlign: 'center',
        lineHeight: 20,
        paddingHorizontal: SPACING.md,
    },
    actionRow: {
        flexDirection: 'row',
        gap: 12,
    },
    pauseBtn: {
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
        paddingVertical: 15,
    },
    pauseText: {
        fontSize: 14.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    finishBtn: {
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
    finishText: {
        fontSize: 14.5,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    disabled: {
        opacity: 0.55,
    },
})