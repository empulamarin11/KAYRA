import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
export const BadgeMedalItem = ({ badge }) => {
    return (<CardSurface tone={badge.unlocked ? 'amber' : 'surface'} radius="miniCard" padding={spacing.md} style={{ opacity: badge.unlocked ? 1 : 0.65 }}>
      <View style={styles.row}>
        <Typography variant="h1">{badge.emoji}</Typography>
        <View style={styles.info}>
          <View style={styles.header}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              {badge.title}
            </Typography>
            <BadgePill label={badge.unlocked ? 'Activa' : 'Por desbloquear'} tone={badge.unlocked ? 'emerald' : 'neutral'}/>
          </View>
          <Typography variant="caption" color={colors.mutedText}>
            {badge.description}
          </Typography>
        </View>
      </View>
    </CardSurface>);
};
const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    info: {
        flex: 1,
        gap: 4,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
});
