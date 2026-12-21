import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Task } from '../services/taskService';

type TaskActionSheetProps = {
    task: Task | null;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    onClose: () => void;
    onEdit: (task: Task) => void;
    onMoveUp?: (task: Task) => void;
    onMoveDown?: (task: Task) => void;
    onReschedulePickDate: (task: Task) => void;
    onDelete: (task: Task) => void;
};

export function TaskActionSheet({
    task,
    canMoveUp = false,
    canMoveDown = false,
    onClose,
    onEdit,
    onMoveUp,
    onMoveDown,
    onReschedulePickDate,
    onDelete,
}: TaskActionSheetProps) {
    if (!task) return null;

    const isPriority = task.role === 'Prioritas Utama';

    return (
        <Modal visible transparent animationType="fade" onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.handle} />
                    <Text style={styles.taskTitle} numberOfLines={2}>
                        {task.title}
                    </Text>

                    <Pressable
                        style={styles.actionRow}
                        onPress={() => {
                            onClose();
                            onEdit(task);
                        }}
                    >
                        <Ionicons name="create-outline" size={20} color={COLORS.textPrimary} />
                        <Text style={styles.actionText}>Edit Niat</Text>
                    </Pressable>

                    {isPriority && canMoveUp && onMoveUp ? (
                        <Pressable
                            style={styles.actionRow}
                            onPress={() => {
                                onClose();
                                onMoveUp(task);
                            }}
                        >
                            <Ionicons name="arrow-up-outline" size={20} color={COLORS.textPrimary} />
                            <Text style={styles.actionText}>Naikkan Urutan Slot</Text>
                        </Pressable>
                    ) : null}

                    {isPriority && canMoveDown && onMoveDown ? (
                        <Pressable
                            style={styles.actionRow}
                            onPress={() => {
                                onClose();
                                onMoveDown(task);
                            }}
                        >
                            <Ionicons
                                name="arrow-down-outline"
                                size={20}
                                color={COLORS.textPrimary}
                            />
                            <Text style={styles.actionText}>Turunkan Urutan Slot</Text>
                        </Pressable>
                    ) : null}

                    <Pressable
                        style={styles.actionRow}
                        onPress={() => {
                            onClose();
                            onReschedulePickDate(task);
                        }}
                    >
                        <Ionicons name="calendar-outline" size={20} color={COLORS.blue} />
                        <Text style={styles.actionText}>Pilih Tanggal Lain</Text>
                    </Pressable>

                    <Pressable
                        style={[styles.actionRow, styles.dangerRow]}
                        onPress={() => {
                            onClose();
                            onDelete(task);
                        }}
                    >
                        <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                        <Text style={[styles.actionText, styles.dangerText]}>Hapus Niat</Text>
                    </Pressable>

                    <Pressable style={styles.cancelBtn} onPress={onClose}>
                        <Text style={styles.cancelText}>Batal</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: RADIUS.lg,
        borderTopRightRadius: RADIUS.lg,
        padding: SPACING.md,
        paddingBottom: SPACING.lg,
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.border,
        marginBottom: SPACING.sm,
    },
    taskTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.surfaceMuted,
    },
    actionText: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    dangerRow: {
        borderBottomWidth: 0,
    },
    dangerText: {
        color: COLORS.danger,
        fontWeight: '700',
    },
    cancelBtn: {
        marginTop: SPACING.sm,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.textSecondary,
    },
});