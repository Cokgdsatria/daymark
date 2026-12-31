import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../constants/theme';
import { DaymarkHeader } from './DaymarkHeader';
import { useThemeColors } from '../hooks/useThemeColors';

type ScreenShellProps = {
    headerSubtitle: string,
    onPressSettings?: () => void;
    onPressQuickFocus?: () => void;
    children: React.ReactNode;
};

export function ScreenShell({
    headerSubtitle,
    onPressSettings,
    onPressQuickFocus,
    children,
}: ScreenShellProps) {
    const { colors } = useThemeColors();

    return (
        <SafeAreaView 
            style={[styles.safeArea, { backgroundColor: colors.surface }]}
            edges={['top', 'left', 'right']}
        >
            <DaymarkHeader 
                subtitle={headerSubtitle}
                onPressSettings={onPressSettings}
                onPressQuickFocus={onPressQuickFocus}
            />
            <View 
                style={[styles.body, 
                { backgroundColor: colors.background }]}
            >
                {children}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    body: {
        flex: 1,
        padding: SPACING.md,
    },
});