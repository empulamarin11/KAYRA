import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

const VISUAL_MAP = {
    big_hug: { main: '🤗', trail: ['🤍', '✨', '🤍'] },
    kiss_care: { main: '😘', trail: ['✨', '💫', '✨'] },
    calm_wave: { main: '🫧', trail: ['✦', '🩵', '✦'] },
};

export function EmotionGestureOverlay({ gesture, visible }) {
    const scale = useRef(new Animated.Value(0.18)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    const riseY = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!visible || !gesture || gesture === 'none') return;

        scale.setValue(0.18);
        opacity.setValue(0);
        riseY.setValue(24);

        Animated.sequence([
            Animated.parallel([
                Animated.spring(scale, {
                    toValue: 1.9,
                    friction: 4,
                    tension: 120,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 140,
                    useNativeDriver: true,
                }),
            ]),
            Animated.parallel([
                Animated.timing(riseY, {
                    toValue: -110,
                    duration: 1300,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: 1300,
                    useNativeDriver: true,
                }),
            ]),
        ]).start();
    }, [gesture, visible, scale, opacity, riseY]);

    const item = VISUAL_MAP[gesture];
    if (!visible || !item) return null;

    return (
        <View pointerEvents="none" style={styles.wrap}>
            <Animated.View
                style={{
                    opacity,
                    transform: [{ translateY: riseY }, { scale }],
                    alignItems: 'center',
                }}
            >
                <Text style={styles.mainEmoji}>{item.main}</Text>
                <View style={styles.trailRow}>
                    {item.trail.map((icon, idx) => (
                        <Text key={idx} style={styles.trailEmoji}>
                            {icon}
                        </Text>
                    ))}
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
    },
    mainEmoji: { fontSize: 84 },
    trailRow: { flexDirection: 'row', gap: 14, marginTop: -8 },
    trailEmoji: { fontSize: 22 },
});