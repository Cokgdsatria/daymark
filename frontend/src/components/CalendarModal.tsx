import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { formatLocalYYYYMMDD, getTodayDateString } from '../utils/date';

type CalendarModalProps = {
    visible: boolean;
    selectedDate: string; // YYYY-MM-DD
    title?: string;
    onSelectDate: (ymd: string) => void;
    onClose: () => void;
};

const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function CalendarModal({
    visible,
    selectedDate,
    title = 'Pilih Tanggal',
    onSelectDate,
    onClose,
}: CalendarModalProps) {
    const todayStr = getTodayDateString();
    const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
    const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

    useEffect(() => {
        if (!visible) return;
        const base = selectedDate
            ? new Date(`${selectedDate.slice(0, 10)}T00:00:00`)
            : new Date();
        if (!Number.isNaN(base.getTime())) {
            setViewYear(base.getFullYear());
            setViewMonth(base.getMonth());
        }
    }, [visible, selectedDate]);

    const weeks = useMemo(() => {
        const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0=Min..6=Sab
        const leadingEmpty = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

        const list: (string | null)[] = [];
        for (let i = 0; i < leadingEmpty; i++) list.push(null);
        for (let d = 1; d <= daysInMonth; d++) {
            list.push(formatLocalYYYYMMDD(new Date(viewYear, viewMonth, d)));
        }
        while (list.length % 7 !== 0) list.push(null);

        const rows: (string | null)[][] = [];
        for (let i = 0; i < list.length; i += 7) {
            rows.push(list.slice(i, i + 7));
        }
        return rows;
    }, [viewYear, viewMonth]);

    const shiftMonth = (delta: number) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    };

    const handlePick = (ymd: string) => {
        onSelectDate(ymd);
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{title}</Text>
                        <Pressable
                            onPress={onClose}
                            style={styles.closeBtn}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Tutup kalender"
                        >
                            <Ionicons name="close" size={18} color={COLORS.textSecondary} />
                        </Pressable>
                    </View>

                    {/* Navigasi Tahun & Bulan */}
                    <View style={styles.navRow}>
                        <Pressable
                            style={styles.navBtn}
                            onPress={() => setViewYear((y) => y - 1)}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Tahun sebelumnya"
                        >
                            <Ionicons name="play-back" size={14} color={COLORS.textSecondary} />
                        </Pressable>
                        <Pressable
                            style={styles.navBtn}
                            onPress={() => shiftMonth(-1)}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Bulan sebelumnya"
                        >
                            <Ionicons name="chevron-back" size={18} color={COLORS.textPrimary} />
                        </Pressable>

                        <Text style={styles.monthLabel}>
                            {MONTH_NAMES[viewMonth]} {viewYear}
                        </Text>

                        <Pressable
                            style={styles.navBtn}
                            onPress={() => shiftMonth(1)}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Bulan berikutnya"
                        >
                            <Ionicons name="chevron-forward" size={18} color={COLORS.textPrimary} />
                        </Pressable>
                        <Pressable
                            style={styles.navBtn}
                            onPress={() => setViewYear((y) => y + 1)}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel="Tahun berikutnya"
                        >
                            <Ionicons name="play-forward" size={14} color={COLORS.textSecondary} />
                        </Pressable>
                    </View>

                    {/* Nama Hari */}
                    <View style={styles.weekRow}>
                        {WEEKDAYS.map((day) => (
                            <Text key={day} style={styles.weekLabel}>
                                {day}
                            </Text>
                        ))}
                    </View>

                    {/* Grid Baris Minggu x 7 Kolom */}
                    {weeks.map((week, rowIdx) => (
                        <View key={`week-${rowIdx}`} style={styles.gridRow}>
                            {week.map((ymd, colIdx) => {
                                if (!ymd) {
                                    return (
                                        <View
                                            key={`empty-${rowIdx}-${colIdx}`}
                                            style={styles.cell}
                                        />
                                    );
                                }
                                const dayNum = Number(ymd.slice(8, 10));
                                const isSelected = ymd === selectedDate.slice(0, 10);
                                const isToday = ymd === todayStr;

                                return (
                                    <Pressable
                                        key={ymd}
                                        style={styles.cell}
                                        onPress={() => handlePick(ymd)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Pilih tanggal ${dayNum} ${MONTH_NAMES[viewMonth]} ${viewYear}`}
                                        accessibilityState={{ selected: isSelected }}
                                    >
                                        <View
                                            style={[
                                                styles.dayCircle,
                                                isToday && styles.dayCircleToday,
                                                isSelected && styles.dayCircleSelected,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.dayText,
                                                    isToday && styles.dayTextToday,
                                                    isSelected && styles.dayTextSelected,
                                                ]}
                                            >
                                                {dayNum}
                                            </Text>
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}

                    <Pressable
                        style={styles.todayBtn}
                        onPress={() => handlePick(todayStr)}
                        accessibilityRole="button"
                        accessibilityLabel="Pilih tanggal hari ini"
                    >
                        <Text style={styles.todayBtnText}>Pilih Hari Ini</Text>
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
        justifyContent: 'center',
        padding: SPACING.md,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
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
    navRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.sm,
    },
    navBtn: {
        width: 34,
        height: 34,
        borderRadius: RADIUS.sm,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    monthLabel: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    weekRow: {
        flexDirection: 'row',
        marginBottom: 6,
    },
    weekLabel: {
        flex: 1,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    gridRow: {
        flexDirection: 'row',
    },
    cell: {
        flex: 1,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayCircle: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayCircleToday: {
        borderWidth: 1.5,
        borderColor: COLORS.blue,
    },
    dayCircleSelected: {
        backgroundColor: COLORS.primary,
    },
    dayText: {
        fontSize: 13.5,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    dayTextToday: {
        color: COLORS.blue,
    },
    dayTextSelected: {
        color: '#FFFFFF',
    },
    todayBtn: {
        marginTop: SPACING.sm,
        paddingVertical: 11,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.primarySoft,
        alignItems: 'center',
    },
    todayBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.primaryDark,
    },
});