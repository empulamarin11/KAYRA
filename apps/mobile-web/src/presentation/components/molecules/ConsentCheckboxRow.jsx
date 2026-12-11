import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { IconWrapper } from '../atoms/IconWrapper.jsx';
import { ToggleSwitch } from '../atoms/ToggleSwitch.jsx';
import { Typography } from '../atoms/Typography.jsx';
export const ConsentCheckboxRow = ({ title, description, value, onChange, }) => {
    return (<CardSurface tone={value ? 'mint' : 'surface'} radius="miniCard" padding={spacing.md}>
      <View style={styles.row}>
        <IconWrapper bg={value ? '#CCFBF1' : '#F1F5F9'} size={38}>
          <Lock size={18} color={value ? colors.primaryTeal : colors.mutedText}/>
        </IconWrapper>
        <View style={styles.copy}>
          <Typography variant="bodyBold" color={colors.nightSlate}>
            {title}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            {description}
          </Typography>
        </View>
        <ToggleSwitch value={value} onValueChange={onChange}/>
      </View>
    </CardSurface>);
};
const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    copy: {
        flex: 1,
        gap: 2,
    },
});
