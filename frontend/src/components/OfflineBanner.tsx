import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HIT_SLOP, RADIUS, SPACING } from '../constants/theme';
import { useThemeColors } from '../hooks/useThemeColors';

type OfflineBannerProps = {
    visible: boolean;
    syncedAt: number | null;
    onRetry?: () => void;
};

function formatSyncTime(timestampMs: number | null): string {
    if (!timestampMs) return '';
    const d = new Date(timestampMs);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return ` · Terakhir sinkron ${hh}:${mm}`;
}

export const OfflineBanner = React.memo(function OfflineBanner({
    visible,
    syncedAt,
    onRetry,
}: OfflineBannerProps) {
    const { colors } = useThemeColors();
    if (!visible) return null;

    return (
        <View
            style={[
                styles.banner,
                { backgroundColor: colors.yellowSoft, borderColor: colors.orange },
            ]}
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
        >
            <View style={styles.leftRow}>
                <Ionicons name="cloud-offline-outline" size={18} color={colors.orange} />
                <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>
                        Mode Offline (Hanya Baca)
                    </Text>
                    <Text style={[styles.desc, { color: colors.textSecondary }]}>
                        Menampilkan data tersimpan{formatSyncTime(syncedAt)}
                    </Text>
                </View>
            </View>

            {onRetry ? (
                <Pressable
                    style={[
                        styles.retryBtn,
                        { backgroundColor: colors.surface, borderColor: colors.orange },
                    ]}
                    onPress={onRetry}
                    hitSlop={HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel="Coba sinkronkan data kembali"
                >
                    <Text style={[styles.retryText, { color: colors.orange }]}>
                        Sinkronkan
                    </Text>
                </Pressable>
            ) : null}
        </View>
    );
});

const styles = StyleSheet.create({
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        borderWidth: 1.5,
        borderRadius: RADIUS.md,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: SPACING.sm,
    },
    leftRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
    },
    title: {
        fontSize: 12.5,
        fontWeight: '800',
    },
    desc: {
        marginTop: 1,
        fontSize: 11.5,
    },
    retryBtn: {
        borderWidth: 1.5,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: RADIUS.sm,
    },
    retryText: {
        fontSize: 11.5,
        fontWeight: '800',
    },
});