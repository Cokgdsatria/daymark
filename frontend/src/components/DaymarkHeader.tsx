import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useThemeColors } from '../hooks/useThemeColors';
import { useTheme } from '@react-navigation/native';

type DaymarkHeaderProps = {
    subtitle: string;
    onPressSettings?: () => void;
    onPressQuickFocus?: () => void;
};

export function DaymarkHeader({
    subtitle,
    onPressSettings,
    onPressQuickFocus,
}: DaymarkHeaderProps) {
    const { colors, isHighContrast } = useThemeColors();

    return (
        <View style={[
                styles.header,
                {
                    backgroundColor: colors.surface,
                    borderBottomColor: colors.border,
                    borderBottomWidth: isHighContrast ? 1.5 : 1,
                },
            ]}
        >
            <View style={styles.brandGroup} accessible accessibilityRole="header">
                <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
                    <Ionicons name="leaf" size={20} color="#FFFFFF" />    
                </View>   
                <View>
                    <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>
                        DAYMARK
                    </Text>
                    <Text style={[styles.brandSubtitle, { color: colors.primaryDark }]}>
                        {subtitle}
                    </Text>
                </View>
            </View>

            <View style={styles.actions}>
                {onPressSettings ? (
                    <Pressable
                        onPress={onPressSettings}
                        hitSlop={HIT_SLOP}
                        style={[styles.iconButton, { backgroundColor: colors.surfaceMuted }]}
                        accessibilityRole="button"
                        accessibilityLabel="Buka Pengaturan"
                    >
                        <Ionicons 
                            name="settings-outline"
                            size={20}
                            color={colors.textSecondary}
                        />
                    </Pressable>
                ): null}

                {onPressQuickFocus ? (
                    <Pressable
                        onPress={onPressQuickFocus}
                        hitSlop={HIT_SLOP}
                        style={[styles.iconButton, styles.focusQuickButton]}
                        accessibilityRole="button"
                        accessibilityLabel="Mulai Sesi Fokus Cepat"
                    >
                        <Ionicons name="flash" size={18} color="#1E293B" />
                    </Pressable>
                ): null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
    },
    brandGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    logoCircle: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    brandTitle: {
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    brandSubtitle: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.6,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    iconButton: {
        width: 38,
        height: 38,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    focusQuickButton: {
        backgroundColor: '#FACC15',
    },
});