import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

type ReflectionPromptCardProps = {
    stepNumber: number;
    badgeColor: string;
    title: string;
    subtitle: string;
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    editable?: boolean;
};

export const ReflectionPromptCard = React.memo(function ReflectionPromptCard({
    stepNumber,
    badgeColor,
    title,
    subtitle,
    placeholder,
    value,
    onChangeText,
    editable = true,
}: ReflectionPromptCardProps) {
    return (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                <View style={[styles.stepBadge, { backgroundColor: badgeColor }]}>
                    <Text style={styles.stepText}>{stepNumber}</Text>
                </View>
                <View style={styles.titleCol}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.subtitle}>{subtitle}</Text>
                </View>
            </View>

            <TextInput 
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={COLORS.textSecondary}
                multiline
                textAlignVertical="top"
                editable={editable}
                style={styles.input}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginBottom: SPACING.sm,
    },
    stepBadge: {
        width: 28,
        height: 28,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    stepText: {
        color: '#FFFFFF',
        fontSize: 13.5,
        fontWeight: '800',
    },
    titleCol: {
        flex: 1,
    },
    title: {
        fontSize: 15.5,
        fontWeight: '800',
        color: COLORS.textPrimary,
        lineHeight: 21,
    },
    subtitle: {
        marginTop: 2,
        fontSize: 12.5,
        color: COLORS.textSecondary,
        lineHeight: 18,
    },
    input: {
        minHeight: 92,
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: COLORS.textPrimary,
        lineHeight: 20,
    },
});