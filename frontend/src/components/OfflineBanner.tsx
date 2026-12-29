import React from 'react';
import { Pressable, StyleSheet, Text, View} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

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
    if (!visible) return null;

    return (
        <View style={styles.banner}>
            <View style={styles.leftRow}>
                <Ionicons name="cloud-offline-outline" size={18} color={COLORS.orange} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Mode Offline (Hanya Baca)</Text>
                    <Text style={styles.desc}>
                        Menampilkan data tersimpan{formatSyncTime(syncedAt)}
                    </Text>
                </View>
            </View>

            {onRetry ? (
                <Pressable style={styles.retryBtn} onPress={onRetry}>
                    <Text style={styles.retryText}>Sinkronkan</Text>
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
        backgroundColor: COLORS.yellowSoft,
        borderWidth: 1,
        borderColor: COLORS.orange,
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
        color: COLORS.textPrimary,
    },
    desc: {
        marginTop: 1,
        fontSize: 11.5,
        color: COLORS.textSecondary,
    },
    retryBtn: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.orange,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: RADIUS.sm,
    },
    retryText: {
        fontSize: 11.5,
        fontWeight: '800',
        color: COLORS.orange,
    },
});