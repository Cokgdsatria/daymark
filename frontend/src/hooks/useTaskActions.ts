import { useCallback, useState } from "react"
import { Alert } from 'react-native';
import {
    deleteTask,
    promoteTask,
    rescheduleTask,
    Task,
    TaskStatus,
    updateTask,
} from '../services/taskService';
import { getTomorrowDateString } from "../utils/date";

type UseTaskActionsParams = {
    tasks: Task[];
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
    onReload: () => Promise<void>;
};

export function useTaskActions({ tasks, setTasks, onReload }: UseTaskActionsParams) {
    const [swapSourceTask, setSwapSourceTask] = useState<Task | null>(null);
    const [actionSheetTask, setActionSheetTask] = useState<Task | null>(null);
    const [rescheduleTarget, setRescheduleTarget] = useState<Task | null>(null);

    const handleToggleDone = useCallback(
        async (task: Task) => {
            const prevStatus = task.status;
            const nextStatus: TaskStatus =
                task.status === 'selesai' ? 'belum dimulai' : 'selesai';

            setTasks((prev) =>
                prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
            );

            try {
                await updateTask(task.id, { status: nextStatus });
            } catch (err) {
                setTasks((prev) =>
                    prev.map((t) => (t.id === task.id ? { ...t, status: prevStatus } : t))
                );
                const msg = err instanceof Error ? err.message : 'Gagal memperbarui status tugas';

                Alert.alert('Gagal Memperbarui', msg)
            }
        },
        [setTasks]
    );

    const handleSwapPress = useCallback(
        async (task: Task) => {
            if (task.role === 'Prioritas Utama') {
                setSwapSourceTask((prev) => (prev?.id === task.id ? null : task));
                return;
            }

            const taskYmd = task.planned_date.slice(0, 10);
            const sameDayPriorities = tasks.filter(
                (t) =>
                    t.role === 'Prioritas Utama' &&
                    t.planned_date.slice(0, 10) === taskYmd
            );

            if (swapSourceTask) {
                if (swapSourceTask.planned_date.slice(0, 10) !== taskYmd) {
                    Alert.alert(
                        'Tanggal Berbeda',
                        'Penukaran hanya bisa dilakukan untuk tugas pada tanggal yang sama'
                    );
                    return;
                }
                try {
                    await promoteTask(task.id, swapSourceTask.id);
                    setSwapSourceTask(null);
                    await onReload();
                } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Gagal menukar prioritas.';
                    Alert.alert('Gagal Menukar', msg);
                }
                return;
            }

            if (sameDayPriorities.length >= 3) {
                Alert.alert(
                    'Slot Prioritas Penuh (3/3)',
                    'Ketuk tombol "Tukar" pada salah satu Prioritas Utama terlebih dahulu untuk memilih posisi yang ingin digantikan.'
                );
                return;
            }

            try {
                await promoteTask(task.id);
                await onReload();
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Gagal menaikkan prioritas.';
                Alert.alert('Gagal Memproses', msg);
            }
        },
        [tasks, swapSourceTask, onReload]
    );

    const handleRescheduleDate = useCallback(
        async (task: Task, targetYmd: string) => {
            try {
                await rescheduleTask(task.id, targetYmd);
                if (swapSourceTask?.id === task.id) {
                    setSwapSourceTask(null);
                }
                await onReload();
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : 'Gagal menjadwalkan ulang tugas.';
                Alert.alert('Tidak Dapat Digeser', msg);
            }
        },
        [swapSourceTask, onReload]
    );

    const handleRescheduleTomorrow = useCallback(
        (task: Task) => {
            void handleRescheduleDate(task, getTomorrowDateString());
        },
        [handleRescheduleDate]
    );

    const handleMovePriority = useCallback(
        async (task: Task, direction: 'up' | 'down') => {
            const taskYmd = task.planned_date.slice(0, 10);
            const sameDayPriorities = tasks
                .filter(
                    (t) =>
                        t.role === 'Prioritas Utama' &&
                        t.planned_date.slice(0, 10) === taskYmd
                )
                .sort((a, b) => a.position - b.position);

            const idx = sameDayPriorities.findIndex((t) => t.id === task.id);
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (idx < 0 || targetIdx < 0 || targetIdx >= sameDayPriorities.length) return;

            const neighbor = sameDayPriorities[targetIdx];
            const nextTaskPos = neighbor.position === task.position ? targetIdx : neighbor.position;
            const nextNeighborPos = neighbor.position === task.position ? idx : task.position;

            try {
                await Promise.all([
                    updateTask(task.id, { position: nextTaskPos }),
                    updateTask(neighbor.id, { position: nextNeighborPos }),
                ]);
                await onReload();
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Gagal mengubah urutan slot.';
                Alert.alert('Gagal Mengurutkan', msg);
            }
        },
        [tasks, onReload]
    );

    const handleDeleteTask = useCallback(
        (task: Task) => {
            Alert.alert('Hapus Niat?', `Yakin ingin menghapus "${task.title}"?`, [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: () => {
                        void deleteTask(task.id)
                            .then(() => {
                                setTasks((prev) => prev.filter((t) => t.id !== task.id));
                                if (swapSourceTask?.id === task.id) {
                                    setSwapSourceTask(null);
                                }
                            })
                            .catch((err) => {
                                const msg =
                                    err instanceof Error ? err.message : 'Gagal menghapus niat.';
                                Alert.alert('Gagal Menghapus', msg);
                            });
                    },
                },
            ]);
        },
        [setTasks, swapSourceTask]
    );

    const getPriorityMoveFlags = useCallback(
        (task: Task | null) => {
            if (!task || task.role !== 'Prioritas Utama') {
                return { canMoveUp: false, canMoveDown: false };
            }
            const taskYmd = task.planned_date.slice(0, 10);
            const sameDay = tasks
                .filter(
                    (t) =>
                        t.role === 'Prioritas Utama' &&
                        t.planned_date.slice(0, 10) === taskYmd
                )
                .sort((a, b) => a.position - b.position);
            const idx = sameDay.findIndex((t) => t.id === task.id);
            return {
                canMoveUp: idx > 0,
                canMoveDown: idx >= 0 && idx < sameDay.length - 1,
            };
        },
        [tasks]
    );

    return {
        swapSourceTask,
        clearSwapSource: () => setSwapSourceTask(null),
        actionSheetTask,
        setActionSheetTask,
        rescheduleTarget,
        setRescheduleTarget,
        handleToggleDone,
        handleSwapPress,
        handleRescheduleTomorrow,
        handleRescheduleDate,
        handleMovePriority,
        handleDeleteTask,
        getPriorityMoveFlags,
    };
}