import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useThemeColors } from '../hooks/useThemeColors';

type LoadingStateProps = {
    label?: string;
};

export const LoadingState = React.memo(function LoadingState({
    label = 'Menyiapkan data...',
}: LoadingStateProps) {
    const { colors } = useThemeColors();

    return (
        <View
            style={styles.loadingWrap}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={label}
        >
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                {label}
            </Text>
        </View>
    )
});

type EmptyStateProps = {
    icon?: keyof typeof Ionicons.glyphMap;
    title?: string;
    description: string;
    actionLabel?: string;
    onPressAction?: () => void;
    actionDisabled?: boolean;
};

export const EmptyState = React.memo(function EmptyState({
    icon = 'leaf-outline',
    title,
    description,
    actionLabel,
    onPressAction,
    actionDisabled = false,
}: EmptyStateProps) {
      const { colors, isHighContrast } = useThemeColors();

      return (
        <View
            style={[
                styles.emptyCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: isHighContrast ? 1.5 : 1,
                }
            ]}
        >
            <View
                style={[styles.iconBadge, { backgroundColor: colors.primarySoft }]}
                importantForAccessibility="no-hide-descendants"
            >
                <Ionicons name={icon} size={20} color={colors.primaryDark} />
            </View>

            {title ? (
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                    {title}
                </Text>
            ) : null}

            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {description}
            </Text>

            {actionLabel && onPressAction ? (
                <Pressable
                    style={[
                        styles.actionBtn,
                        {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primaryBorder,
                        },
                        actionDisabled && styles.disabledOpacity,
                    ]}
                    onPress={onPressAction}
                    disabled={actionDisabled}
                    hitSlop={HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel={actionLabel}
                    accessibilityState={{ disabled: actionDisabled }}
                >
                    <Text style={[styles.actionBtnText, { color: colors.primaryDark }]}>
                        {actionLabel}
                    </Text>
                </Pressable>
            ) : null}
        </View>
      );
});

const styles = StyleSheet.create({
    loadingWrap: {
        paddingVertical: 28,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    loadingText: {
        fontSize: 13,
        fontWeight: '600',
    },
    emptyCard: {
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
        alignItems: 'center',
    },
    iconBadge: {
        width: 40,
        height: 40,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    emptyTitle: {
        fontSize: 14.5,
        fontWeight: '800',
        marginBottom: 4,
        textAlign: 'center',
    },
    emptyDesc: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 19,
    },
    actionBtn: {
        marginTop: 12,
        minHeight: 44,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionBtnText: {
        fontSize: 13,
        fontWeight: '800',
    },
    disabledOpacity: {
        opacity: 0.45,
    },
});