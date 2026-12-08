import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/infrastructure/theme/tokens';

interface DividerProps {
  verticalMargin?: number;
}

export const Divider: React.FC<DividerProps> = ({ verticalMargin = 8 }) => {
  return <View style={[styles.line, { marginVertical: verticalMargin }]} />;
};

const styles = StyleSheet.create({
  line: {
    height: 1,
    width: '100%',
    backgroundColor: colors.borderLight,
  },
});
