import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BottomTabItem } from '../molecules/BottomTabItem.jsx';
export const BottomNavigationBar = ({ tabs, activeKey, onSelect, }) => {
    return (<View style={styles.bar}>
      {tabs.map((tab) => {
            const active = tab.key === activeKey;
            const iconColor = active ? colors.primaryTeal : colors.mutedText;
            return (<BottomTabItem key={tab.key} label={tab.label} icon={tab.icon(iconColor)} active={active} badgeCount={tab.badgeCount} onPress={() => onSelect(tab.key)}/>);
        })}
    </View>);
};
const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.borderLight,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
});
