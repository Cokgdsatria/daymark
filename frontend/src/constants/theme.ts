export const COLORS = {
    background: '#F7F9FB',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    textPrimary: '#1E293B',
    textSecondary: '#475569',
    border: '#D8E0EA',

    primary: '#58CC02',
    primaryDark: '#2E7D00',
    primarySoft: '#EAF9D6',
    primaryBorder: '#A3DC66',

    blue: '#0284C7',
    blueSoft: '#E8F7FE',

    orange: '#C25E00',
    orangeSoft: '#FFF4E5',

    purple: '#7E22CE',
    purpleSoft: '#F5EBFF',

    yellowSoft: '#FFF8DB',
    danger: '#DC2626',
    dangerSoft: '#FFEBEB',
} as const;

export const HIGH_CONTRAST_COLORS = {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#1E293B',
    border: '#475569',

    primary: '#3B8F00',
    primaryDark: '#1E5B00',
    primarySoft: '#DCFCE7',
    primaryBorder: '#15803D',

    blue: '#0369A1',
    blueSoft: '#E0F2FE',

    orange: '#9A3412',
    orangeSoft: '#FFEDD5',

    purple: '#6B21A8',
    purpleSoft: '#F3E8FF',

    yellowSoft: '#FEF9C3',
    danger: '#B91C1C',
    dangerSoft: '#FEE2E2',
} as const;

export type ThemeColors = {
    [K in keyof typeof COLORS]: string;
};

export function getThemeColors(theme?: string | null): ThemeColors {
    if (theme === 'high_contrast') {
        return HIGH_CONTRAST_COLORS;
    }
    return COLORS;
}

export const HIT_SLOP = {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
} as const;

export const RADIUS = {
    sm: 10,
    md: 14,
    lg: 18,
    pill: 999,
} as const;

export const SPACING = {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 24,
} as const;