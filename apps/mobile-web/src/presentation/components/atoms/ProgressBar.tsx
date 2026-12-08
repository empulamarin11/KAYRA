import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii } from '@/infrastructure/theme/tokens';

interface ProgressBarProps {
  current: number;
  goal: number;
  fillColor?: string;
  height?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  goal,
  fillColor = colors.warmAmber,
  height = 10,
}) => {
  const ratio = goal > 0 ? Math.min(1, Math.max(0, current / goal)) : 0;

  return (
    <View style={[styles.track, { height }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(ratio * 100)}%`,
            backgroundColor: fillColor,
            height,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: '#E2E8F0',
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: radii.pill,
  },
});
