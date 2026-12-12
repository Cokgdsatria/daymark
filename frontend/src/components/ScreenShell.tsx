import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../constants/theme';
import { DaymarkHeader } from './DaymarkHeader';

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
    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <DaymarkHeader 
                subtitle={headerSubtitle}
                onPressSettings={onPressSettings}
                onPressQuickFocus={onPressQuickFocus}
            />
            <View style={styles.body}>{children}</View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: COLORS.surface,
    },
    body: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: SPACING.md,
    },
});