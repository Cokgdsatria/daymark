import { useMemo } from 'react';
import { getThemeColors, ThemeColors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';

export function useThemeColors(): {
    colors: ThemeColors;
    isHighContrast: boolean;
} {
    const { profile } = useAuth();
    const theme = profile?.theme ?? 'calm_light';

    return useMemo(
        () => ({
            colors: getThemeColors(theme),
            isHighContrast: theme === 'high_contrast',
        }),
        [theme]
    );
}