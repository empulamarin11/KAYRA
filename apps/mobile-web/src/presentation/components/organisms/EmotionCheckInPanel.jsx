import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { EmotionOptionButton } from '../molecules/EmotionOptionButton.jsx';
const OPTIONS = [
    { emotion: 'Tranquila', emoji: '🌿' },
    { emotion: 'Con energía', emoji: '☀️' },
    { emotion: 'Cansada', emoji: '🌙' },
    { emotion: 'Quiero hablar', emoji: '💬' },
];
export const EmotionCheckInPanel = ({ selectedEmotion, onSelectEmotion, }) => {
    return (<CardSurface radius="card" padding={spacing.lg} style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Typography variant="h2" color={colors.nightSlate}>
            ¿Cómo te sientes hoy?
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            Toca una opción para compartirla al instante con Mamá Elena
          </Typography>
        </View>
        <BadgePill label="+20 pts ✨" tone="emerald"/>
      </View>

      <View style={styles.grid}>
        {OPTIONS.map((opt) => (<EmotionOptionButton key={opt.emotion} emotion={opt.emotion} emoji={opt.emoji} selected={selectedEmotion === opt.emotion} onPress={() => onSelectEmotion(opt.emotion)}/>))}
      </View>
    </CardSurface>);
};
const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
});
