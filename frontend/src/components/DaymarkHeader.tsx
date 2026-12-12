import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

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
    return (
        <View style={styles.header}>
            <View style={styles.brandGroup}>
                <View style={styles.logoCircle}>
                    <Ionicons name="leaf" size={20} color="#FFFFFF" />    
                </View>   
                <View>
                    <Text style={styles.brandTitle}>DAYMARK</Text>
                    <Text style={styles.brandSubtitle}>{subtitle}</Text>
                </View>
            </View>

            <View style={styles.actions}>
                {onPressSettings ? (
                    <Pressable
                        onPress={onPressSettings}
                        style={styles.iconButton}
                        accessibilityLabel="Buka Pengaturan"
                    >
                        <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                ): null}

                {onPressQuickFocus ? (
                    <Pressable
                        onPress={onPressQuickFocus}
                        style={[styles.iconButton, styles.focusQuickButton]}
                        accessibilityLabel="Mulai Fokus Cepat"
                    >
                        <Ionicons name="flash" size={18} color="#FFFFFF" />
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
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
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
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    brandTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: COLORS.textPrimary,
        letterSpacing: 0.4,
    },
     brandSubtitle: {
        fontSize: 11,
        fontWeight: '700',
        color: COLORS.primaryDark,
        letterSpacing: 0.6,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    iconButton: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    focusQuickButton: {
        backgroundColor: '#FACC15',
    },
});