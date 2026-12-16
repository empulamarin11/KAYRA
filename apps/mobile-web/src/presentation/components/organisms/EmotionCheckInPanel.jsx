import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';

const EMOTIONS = [
    {
        key: 'Tranquila',
        emotion: 'Tranquila',
        emoji: '🍃',
        description: 'Me siento en paz y bien',
        effect: 'burst',
    },
    {
        key: 'Quiero hablar',
        emotion: 'Quiero hablar',
        emoji: '💬',
        description: 'Me gustaría conversar contigo',
        effect: 'burst',
    },
    {
        key: 'Necesito calma',
        emotion: 'Necesito calma',
        emoji: '🌬️',
        description: 'Busco un momento de respiro',
        effect: 'breeze',
    },
];

const BURST_VECTORS = [
    { dx: -68, dy: -44, rot: '-32deg' },
    { dx: 70, dy: -40, rot: '35deg' },
    { dx: -52, dy: 44, rot: '-24deg' },
    { dx: 58, dy: 46, rot: '28deg' },
    { dx: 0, dy: -60, rot: '12deg' },
    { dx: -16, dy: 56, rot: '-16deg' },
];

const BREEZE_VECTORS = [
    { dx: 92, dy: -22, rot: '8deg' },
    { dx: 104, dy: -6, rot: '0deg' },
    { dx: 84, dy: 14, rot: '-8deg' },
    { dx: 98, dy: 26, rot: '5deg' },
    { dx: 76, dy: -32, rot: '6deg' },
    { dx: 90, dy: 4, rot: '-4deg' },
];

function ensureWebAnimationStyles() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('kayra-single-emoji-fx')) return;

    const style = document.createElement('style');
    style.id = 'kayra-single-emoji-fx';
    style.textContent = `
      @keyframes kayraLeafBurst {
        0% {
          opacity: 0;
          transform: translate3d(0px, 0px, 0) scale(0.45) rotate(0deg);
        }
        22% {
          opacity: 1;
          transform: translate3d(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35), 0) scale(1.2) rotate(calc(var(--rot) * 0.5));
        }
        100% {
          opacity: 0;
          transform: translate3d(var(--dx), var(--dy), 0) scale(0.85) rotate(var(--rot));
        }
      }
      @keyframes kayraWindBreeze {
        0% {
          opacity: 0;
          transform: translate3d(-20px, 0px, 0) scale(0.9) rotate(0deg);
        }
        25% {
          opacity: 0.95;
          transform: translate3d(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35), 0) scale(1.05) rotate(calc(var(--rot) * 0.5));
        }
        100% {
          opacity: 0;
          transform: translate3d(var(--dx), var(--dy), 0) scale(0.95) rotate(var(--rot));
        }
      }
      .kayra-fx-burst {
        animation: kayraLeafBurst 720ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .kayra-fx-breeze {
        animation: kayraWindBreeze 1050ms ease-out forwards;
      }
    `;
    document.head.appendChild(style);
}

export const EmotionCheckInPanel = ({ selectedEmotion, onSelectEmotion }) => {
    const [fx, setFx] = useState(null);

    useEffect(() => {
        ensureWebAnimationStyles();
    }, []);

    const handleSelect = (item) => {
        ensureWebAnimationStyles();
        const id = `${Date.now()}-${Math.random()}`;
        const vectors = item.effect === 'breeze' ? BREEZE_VECTORS : BURST_VECTORS;

        setFx({
            id,
            emoji: item.emoji,
            effect: item.effect,
            vectors,
        });

        onSelectEmotion(item.emotion);

        setTimeout(() => {
            setFx((prev) => (prev && prev.id === id ? null : prev));
        }, 1100);
    };

    return (
        <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.card}>
            {fx && Platform.OS === 'web' && (
                <View pointerEvents="none" style={styles.overlay}>
                    {fx.vectors.map((vec, index) => (
                        <span
                            key={`${fx.id}-${index}`}
                            className={fx.effect === 'breeze' ? 'kayra-fx-breeze' : 'kayra-fx-burst'}
                            style={{
                                position: 'absolute',
                                left: fx.effect === 'breeze' ? `${10 + (index % 3) * 12}%` : `${42 + (index % 3) * 8}%`,
                                top: fx.effect === 'breeze' ? `${20 + (index % 3) * 22}%` : `${38 + (index % 2) * 16}%`,
                                fontSize: 24,
                                lineHeight: 1,
                                '--dx': `${vec.dx}px`,
                                '--dy': `${vec.dy}px`,
                                '--rot': vec.rot,
                                animationDelay: `${index * 45}ms`,
                            }}
                        >
                            {fx.emoji}
                        </span>
                    ))}
                </View>
            )}

            <Typography variant="h2" color={colors.nightSlate}>
                ¿Cómo te sientes hoy?
            </Typography>

            <View style={styles.options}>
                {EMOTIONS.map((item) => {
                    const isSelected = selectedEmotion === item.emotion;
                    const isTalk = item.emotion === 'Quiero hablar';
                    return (
                        <Pressable
                            key={item.key}
                            onPress={() => handleSelect(item)}
                            style={({ pressed }) => [
                                styles.rowCard,
                                {
                                    backgroundColor: isSelected
                                        ? isTalk
                                            ? colors.coralTint
                                            : colors.mintTint
                                        : colors.surface,
                                    borderColor: isSelected
                                        ? isTalk
                                            ? colors.empathyCoral
                                            : colors.primaryTeal
                                        : colors.borderLight,
                                    opacity: pressed ? 0.92 : 1,
                                },
                            ]}
                        >
                            <Text style={styles.emoji}>{item.emoji}</Text>
                            <View style={styles.rowText}>
                                <Typography
                                    variant="bodyBold"
                                    color={
                                        isSelected
                                            ? isTalk
                                                ? colors.empathyCoral
                                                : colors.primaryTeal
                                            : colors.nightSlate
                                    }
                                >
                                    {item.emotion}
                                </Typography>
                                <Typography variant="caption" color={colors.textSecondary}>
                                    {item.description}
                                </Typography>
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        </CardSurface>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
        overflow: 'hidden',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99,
        elevation: 99,
    },
    options: {
        gap: spacing.sm,
    },
    rowCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + 2,
        borderRadius: radii.miniCard,
        borderWidth: 1.5,
    },
    emoji: {
        fontSize: 22,
    },
    rowText: {
        flex: 1,
        gap: 2,
    },
});