import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { EmotionOptionButton } from '../molecules/EmotionOptionButton.jsx';

const EMOTIONS = [
    { key: 'Tranquila', emotion: 'Tranquila', emoji: '🌿' },
    { key: 'Quiero hablar', emotion: 'Quiero hablar', emoji: '💬' },
    { key: 'Necesito calma', emotion: 'Necesito calma', emoji: '🫧' },
];

export const EmotionCheckInPanel = ({ selectedEmotion, onSelectEmotion }) => {
    return (
        <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.card}>
            <Typography variant="h2" color={colors.nightSlate}>
                ¿Cómo te sientes hoy?
            </Typography>
            <View style={styles.options}>
                {EMOTIONS.map((item) => (
                    <EmotionOptionButton
                        key={item.key}
                        emotion={item.emotion}
                        emoji={item.emoji}
                        selected={selectedEmotion === item.emotion}
                        onPress={() => onSelectEmotion(item.emotion)}
                    />
                ))}
            </View>
        </CardSurface>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    options: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
});