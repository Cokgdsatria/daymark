import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';

type FocusTimerRingProps = {
    remainingSeconds: number;
    totalSeconds: number;
    statusLabel: string;
    phase: 'idle' | 'running' | 'paused';
};

const RING_SIZE = 236;
const HALF_SIZE = RING_SIZE / 2;
const STROKE_WIDTH = 14;

function formatMMSS(seconds: number): string {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export const FocusTimerRing = React.memo(function FocusTimerRing({
    remainingSeconds,
    totalSeconds,
    statusLabel,
    phase,
}: FocusTimerRingProps) {
    const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 1;

    const rightRatio = Math.min(progress, 0.5) * 2;
    const leftRatio = Math.max(0, progress - 0.5) * 2;

    const rightRotate = `${-135 + rightRatio * 180}deg`;
    const leftRotate = `${-135 + leftRatio * 180}deg`;

    const ringColor = phase === 'paused' ? COLORS.orange : COLORS.primary;

    return (
        <View style={styles.wrap}>
            {/* Track abu-abu */}
            <View style={styles.track} />

            {/* Setengah lingkaran kanan (12 -> 6) */}
            <View style={styles.rightClip}>
                <View 
                    style={[
                        styles.rightArc,
                        {
                            borderTopColor: ringColor,
                            borderRightColor: ringColor,
                            transform: [{ rotate: rightRotate }],
                        },
                    ]}
                />
            </View>

            {/* Setengah lingkaran kiri (6 -> 12) */}
            <View style={styles.leftClip}>
                <View 
                    style={[
                        styles.leftArc,
                        {
                            borderBottomColor: ringColor,
                            borderLeftColor: ringColor,
                            transform: [{ rotate: leftRotate }],
                        },
                    ]}
                />
            </View>

            {/* Konten Tengah */}
            <View style={styles.centerContent}>
                <View style={styles.modePill}>
                    <View 
                        style={[
                            styles.statusDot,
                            {
                                backgroundColor:
                                    phase === 'running'
                                        ? COLORS.primary
                                        : phase === 'paused'
                                          ? COLORS.orange
                                          : COLORS.textSecondary,
                            },
                        ]}
                    />
                    <Text style={styles.modePillText}>MODE SESI TENANG</Text>
                </View>

                <Text style={styles.timeText}>{formatMMSS(remainingSeconds)}</Text>
                <Text style={styles.statusLabel}>{statusLabel}</Text>
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    wrap: {
        width: RING_SIZE,
        height: RING_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
    },
    track: {
        position: 'absolute',
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: HALF_SIZE,
        borderWidth: STROKE_WIDTH,
        borderColor: COLORS.border,
    },
    rightClip: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: HALF_SIZE,
        height: RING_SIZE,
        overflow: 'hidden',
    },
    rightArc: {
        position: 'absolute',
        top: 0,
        left: -HALF_SIZE,
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: HALF_SIZE,
        borderWidth: STROKE_WIDTH,
        borderBottomColor: 'transparent',
        borderLeftColor: 'transparent',
    },
    leftClip: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: HALF_SIZE,
        height: RING_SIZE,
        overflow: 'hidden',
    },
    leftArc: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: HALF_SIZE,
        borderWidth: STROKE_WIDTH,
        borderTopColor: 'transparent',
        borderRightColor: 'transparent',
    },
    centerContent: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 18,
    },
    modePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: RADIUS.pill,
        marginBottom: 8,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: RADIUS.pill,
    },
    modePillText: {
        fontSize: 10,
        fontWeight: '800',
        color: COLORS.primaryDark,
        letterSpacing: 0.4,
    },
    timeText: {
        fontSize: 44,
        fontWeight: '800',
        color: COLORS.textPrimary,
        fontVariant: ['tabular-nums'],
    },
    statusLabel: {
        marginTop: 6,
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
});

