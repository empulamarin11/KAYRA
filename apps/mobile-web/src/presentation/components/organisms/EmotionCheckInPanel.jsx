import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { EmotionOptionButton } from '../molecules/EmotionOptionButton.jsx';

const EMOTIONS = [
    { key: 'Tranquila', label: 'Tranquila', tone: 'mint' },
    { key: 'Quiero hablar', label: 'Quiero hablar', tone: 'coral' },
    { key: 'Necesito calma', label: 'Necesito calma', tone: 'amber' },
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
                        label={item.label}
                        tone={item.tone}
                        selected={selectedEmotion === item.key}
                        onPress={() => onSelectEmotion(item.key)}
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
        gap: spacing.sm,
    },
});