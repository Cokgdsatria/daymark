import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { TASK_CATEGORIES, TaskCategory } from '../services/taskService';

export type CategoryFilter = 'Semua' | TaskCategory;

type CategoryFilterBarProps = {
    selected: CategoryFilter;
    onSelect: (category: CategoryFilter) => void;
};

const OPTIONS: CategoryFilter[] = ['Semua', ...TASK_CATEGORIES];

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
                return (
                    <Pressable
                        key={item}
                        onPress={() => onSelect(item)}
                        style={[styles.chipText && styles.chipActive]}
                    >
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
        gap: 8,
        paddingVertical: 4,
    },
    chip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    chipActive: {
        backgroundColor: COLORS.primarySoft,
        borderColor: COLORS.primary,
    },
    chipText: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    chipTextActive: {
        color: COLORS.primaryDark,
    },
});