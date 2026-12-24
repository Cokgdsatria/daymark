import React from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

type FinishSessionModalProps = {
    visible: boolean;
    taskTitle: string;
    isTimeUp: boolean;
    isSubmitting: boolean;
    onFinish: (options: { markTaskCompleted: boolean; finishEarly: boolean }) => void;
    onClose: () => void
};

export function FinishSessionModal({
    visible,
    taskTitle,
    isTimeUp,
    isSubmitting,
    onFinish,
    onClose,
}: FinishSessionModalProps) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <Pressable
                style={styles.backdrop}
                onPress={() => {
                    if (!isSubmitting) onClose();
                }}
            >
                <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.badge}>
                        <Ionicons 
                            name={isTimeUp ? 'checkmark-done-circle' : 'flag'}
                            size={24}
                            color={COLORS.primaryDark} 
                        />
                    </View>

                    <Text style={styles.title}>
                        {isTimeUp ? 'Waktu Fokus Tercapai!' : 'Selesaikan Sesi Fokus?'}
                    </Text>
                    <Text style={styles.subtitle} numberOfLines={2}>
                        Target: {taskTitle}
                    </Text>

                    {isSubmitting ? (
                        <ActivityIndicator 
                            style={{ marginVertical: 20 }}
                            size="large"
                            color={COLORS.primary}
                        />
                    ) : (
                        <View style={styles.actions}>
                            <Pressable 
                                style={styles.primaryBtn}
                                onPress={() =>
                                    onFinish({ markTaskCompleted: true, finishEarly: false })
                                }
                            >
                                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF"/>
                                <Text style={styles.primaryBtnText}>
                                    Selesai & Tandai Tugas Selesai
                                </Text>
                            </Pressable>

                            <Pressable
                                style={styles.secondaryBtn}
                                onPress={() =>
                                    onFinish({ markTaskCompleted: false, finishEarly: false })
                                }
                            >
                                <Ionicons name="time-outline" size={18} color={COLORS.blue}/>
                                <View  style={{ flex: 1 }}>
                                    <Text style={styles.secondaryBtnTitle}>
                                        Selesaikan Sesi Saja
                                    </Text>
                                    <Text style={styles.secondaryBtnDesc}
                                    >
                                        Catat durasi fokus, tugas tetap aktif untuk nanti.
                                    </Text>
                                </View>
                            </Pressable>

                            {!isTimeUp ? (      
                                <Pressable
                                    style={styles.earlyBtn}
                                    onPress={() =>
                                        onFinish({ markTaskCompleted: false, finishEarly: true })
                                    }
                                >
                                    <Ionicons 
                                        name="cafe-outline"
                                        size={18}
                                        color={COLORS.orange}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.earlyBtnTitle}>
                                            Akhiri Lebih Awal
                                        </Text>
                                        <Text style={styles.earlyBtnDesc}>
                                            Istirahat dulu tanpa memaksa tugas selesai.
                                        </Text>
                                    </View>
                                </Pressable>
                            ): null}

                            <Pressable style={styles.cancelBtn} onPress={onClose}>
                                <Text style={styles.cancelText}>Kembali ke Timer</Text>
                            </Pressable>
                        </View>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'center',
        padding: SPACING.md,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        alignItems: 'center',
    },
    badge: {
        width: 48,
        height: 48,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.xs,
    },
    title: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.textPrimary,
        textAlign: 'center',
    },
    subtitle: {
        marginTop: 4,
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.md,
    },
    actions: {
        width: '100%',
        gap: 10,
    },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        borderRadius: RADIUS.md,
        paddingVertical: 14,
        paddingHorizontal: 12,
    },
    primaryBtnText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '800',
    },
    secondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: COLORS.blueSoft,
        borderWidth: 1.5,
        borderColor: COLORS.blue,
        borderRadius: RADIUS.md,
        padding: 12,
    },
    secondaryBtnTitle: {
        fontSize: 13.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    secondaryBtnDesc: {
        marginTop: 2,
        fontSize: 11.5,
        color: COLORS.textSecondary,
    },
    earlyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: COLORS.orangeSoft,
        borderWidth: 1.5,
        borderColor: COLORS.orange,
        borderRadius: RADIUS.md,
        padding: 12,
    },
    earlyBtnTitle: {
        fontSize: 13.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    earlyBtnDesc: {
        marginTop: 2,
        fontSize: 11.5,
        color: COLORS.textSecondary,
    },
    cancelBtn: {
        marginTop: 4,
        paddingVertical: 10,
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 13.5,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
})