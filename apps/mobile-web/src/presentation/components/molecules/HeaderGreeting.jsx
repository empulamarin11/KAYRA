import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { AvatarCircle } from '../atoms/AvatarCircle.jsx';
import { Typography } from '../atoms/Typography.jsx';
export const HeaderGreeting = ({ name, subtitle, initials, rightSlot, }) => {
    return (<View style={styles.row}>
      <View style={styles.left}>
        <AvatarCircle initials={initials} size={46} bg={colors.primaryTeal}/>
        <View style={styles.textWrap}>
          <Typography variant="h1" color={colors.nightSlate}>
            Hola, {name}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            {subtitle}
          </Typography>
        </View>
      </View>
      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>);
};
const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        flexWrap: 'wrap',
    },
    left: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    textWrap: {
        gap: 2,
    },
});
