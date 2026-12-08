import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '@/infrastructure/theme/tokens';

export type DotTone = 'emerald' | 'amber' | 'coral' | 'teal';

interface StatusDotProps {
  tone?: DotTone;
  size?: number;
  pulsing?: boolean;
}

const dotColorMap: Record<DotTone, string> = {
  emerald: colors.vitalEmerald,
  amber: colors.warmAmber,
  coral: colors.empathyCoral,
  teal: colors.primaryTeal,
};

export const StatusDot: React.FC<StatusDotProps> = ({
  tone = 'emerald',
  size = 10,
  pulsing = true,
}) => {
  const pulse = useRef(new Animated.Value(1)).current;
  const dotColor = dotColorMap[tone];

  useEffect(() => {
    if (!pulsing) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.8,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, pulsing]);

  return (
    <View style={[styles.wrap, { width: size * 2, height: size * 2 }]}>
      {pulsing ? (
        <Animated.View
          style={[
            styles.halo,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: dotColor,
              transform: [{ scale: pulse }],
            },
          ]}
        />
      ) : null}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: dotColor,
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  halo: {
    position: 'absolute',
    opacity: 0.3,
  },
});
