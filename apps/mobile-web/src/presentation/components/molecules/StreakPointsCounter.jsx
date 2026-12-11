import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { spacing } from '../../../infrastructure/theme/tokens.js';
export const StreakPointsCounter = ({ points, streakDays, }) => {
    return (<View style={styles.row}>
      <BadgePill label={`🔥 ${streakDays} días`} tone="amber"/>
      <BadgePill label={`✨ ${points} pts`} tone="emerald"/>
    </View>);
};
const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
});
