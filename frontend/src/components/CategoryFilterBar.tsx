import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';
import { TASK_CATEGORIES, TaskCategory } from '../services/taskService';

export type CategoryFilter = 'Semua' | TaskCategory;

type CategoryFilterBarProps = {
    selected: CategoryFilter;
    onSelect: (category: CategoryFilter) => void;
};

const OPTIONS: CategoryFilter[] = ['Semua', ...TASK_CATEGORIES];

const PILLAR_DOT_COLOR: Record<TaskCategory, string> = {
    Belajar: COLORS.blue,
    Kesehatan: COLORS.primary,
    Relasi: COLORS.orange,
    'Me-Time': COLORS.purple,
};

export const CategoryFilterBar = React.memo(function CategoryFilterBar({
    selected,
    onSelect,
}: CategoryFilterBarProps) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
        >
            {OPTIONS.map((item) => {
                const active = selected === item;
                const dotColor =
                    item === 'Semua'
                        ? '#FFFFFF'
                        : active
                            ? '#FFFFFF'
                            : PILLAR_DOT_COLOR[item];

                return (
                    <Pressable
                        key={item}
                        onPress={() => onSelect(item)}
                        style={[styles.chip, active && styles.chipActive]}
                        accessibilityRole="tab"
                        accessibilityLabel={`Filter kategori ${item}`}
                        accessibilityState={{ selected: active }}
                    >
                         {item === 'Semua' ? (
                            <Ionicons
                                name="checkmark-circle"
                                size={15}
                                color={active ? '#FFFFFF' : COLORS.primary}
                            />
                        ) : (
                            <View style={[styles.dot, { backgroundColor: dotColor }]} />
                        )}

                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {item}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}); 

const styles = StyleSheet.create({
    row: {
        gap: 10,
        paddingVertical: 4,
        paddingRight: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderBottomWidth: 3,
        borderBottomColor: '#CBD5E1',
    },
    chipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primaryDark,
        borderBottomColor: COLORS.primaryDark,
    },
    dot: {
        width: 9,
        height: 9,
        borderRadius: RADIUS.pill,
    },
    chipText: {
        fontSize: 13.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    chipTextActive: {
        color: '#FFFFFF',
    },
});