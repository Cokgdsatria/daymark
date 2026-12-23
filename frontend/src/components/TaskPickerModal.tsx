import React, { useMemo } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Task } from '../services/taskService';

type TaskPickerModalProps = {
    visible: boolean;
    tasks: Task[];
    selectedTaskId: string | null;
    isLoading: boolean;
    onSelect: (task: Task) => void;
    onClose: () => void;
};

export function TaskPickerModal({
    visible,
    tasks,
    selectedTaskId,
    isLoading,
    onSelect,
    onClose,
}: TaskPickerModalProps) {
    const availableTasks = useMemo(
        () => tasks.filter((t) => t.status !== 'selesai'),
        [tasks]
    );

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.handle} />
                    <View style={styles.header}>
                        <Text style={styles.title}>Pilih Target Fokus Hari Ini</Text>
                        <Pressable onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={18} color={COLORS.textSecondary}/>
                        </Pressable>
                    </View>

                    {isLoading ? (
                        <ActivityIndicator style={{ marginVertical: 24 }} color={COLORS.primary} />
                    ) : availableTasks.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Text style={styles.emptyText}>
                                Belum ada tugas aktif hari ini Tambahkan niat baru di menu
                                Rencana terlebih dahulu.
                            </Text>
                        </View>
                    ) : (
                        <ScrollView
                            style={styles.list}
                            showsVerticalScrollIndicator={false}
                        >
                            {availableTasks.map((task) => {
                                const active = task.id === selectedTaskId;
                                return (
                                    <Pressable
                                        key={task.id}
                                        style={[styles.item, active && styles.itemActive]}
                                        onPress={() => {
                                            onSelect(task);
                                            onClose();
                                        }}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.itemMeta}>
                                                {task.category.toUpperCase()} · {task.planned_minutes}{' '}
                                                menit · {task.role}
                                            </Text>
                                            <Text style={styles.itemTitle} numberOfLines={2}>
                                                {task.title}
                                            </Text>
                                        </View>
                                        <Ionicons
                                            name={
                                                active
                                                    ? 'checkmark-circle'
                                                    : 'chevron-forward'
                                            }
                                            size={20}
                                            color={active ? COLORS.primary : COLORS.textSecondary}
                                        />
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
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
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: RADIUS.lg,
        borderTopRightRadius: RADIUS.lg,
        padding: SPACING.md,
        paddingBottom: SPACING.lg,
        maxHeight: '72%',
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.border,
        marginBottom: SPACING.sm,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.sm,
    },
    title: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    closeBtn: {
        width: 30,
        height: 30,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    list: {
        marginTop: 4,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: SPACING.sm,
        borderRadius: RADIUS.md,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
        marginBottom: 8,
    },
    itemActive: {
        borderColor: COLORS.primary,
        backgroundColor: COLORS.primarySoft,
    },
    itemMeta: {
        fontSize: 11,
        fontWeight: '700',
        color: COLORS.textSecondary,
        marginBottom: 3,
    },
    itemTitle: {
        fontSize: 14.5,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    emptyBox: {
        paddingVertical: SPACING.lg,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 13.5,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
})