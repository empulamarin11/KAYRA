import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { UserRole } from '@/domain/models';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import {
  BadgePill,
  Divider,
  KayraLogo,
  Typography,
} from '@/presentation/components/atoms';
import { RoleSwitchPill } from '@/presentation/components/molecules';
import { NavTabConfig } from './BottomNavigationBar';

interface ResponsiveSidebarNavProps {
  tabs: NavTabConfig[];
  activeKey: string;
  onSelect: (key: string) => void;
  role: UserRole;
  uniqueId: string;
  onSwitchRole: () => void;
  onOpenSimulator: () => void;
}

export const ResponsiveSidebarNav: React.FC<ResponsiveSidebarNavProps> = ({
  tabs,
  activeKey,
  onSelect,
  role,
  uniqueId,
  onSwitchRole,
  onOpenSimulator,
}) => {
  return (
    <View style={styles.sidebar}>
      <View style={styles.brand}>
        <KayraLogo size={42} />
        <View>
          <Typography variant="h2" color={colors.nightSlate}>
            KAYRA
          </Typography>
          <Typography variant="micro" color={colors.mutedText}>
            RIKUY · KAWSAY
          </Typography>
        </View>
      </View>

      <BadgePill
        label={`${role === 'carrier' ? 'Portadora' : 'Cuidadora'} · ${uniqueId}`}
        tone="teal"
        mono
      />

      <Divider verticalMargin={4} />

      <View style={styles.navList}>
        {tabs.map((tab) => {
          const active = tab.key === activeKey;
          const iconColor = active ? colors.primaryTeal : colors.mutedText;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelect(tab.key)}
              style={({ pressed }) => [
                styles.navItem,
                active && styles.navItemActive,
                pressed && { opacity: 0.85 },
              ]}
            >
              {tab.icon(iconColor)}
              <Typography
                variant="bodyBold"
                color={active ? colors.primaryTeal : colors.nightSlate}
                style={{ flex: 1 }}
              >
                {tab.label}
              </Typography>
              {tab.badgeCount && tab.badgeCount > 0 ? (
                <BadgePill label={String(tab.badgeCount)} tone="coral" />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <RoleSwitchPill currentRole={role} onPress={onSwitchRole} />
        <Pressable onPress={onOpenSimulator} style={styles.simBtn}>
          <Typography variant="caption" color={colors.nightSlate}>
            ⚡ Simulador IoT ESP32
          </Typography>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 256,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.md,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  navList: {
    flex: 1,
    gap: spacing.xs,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.miniCard,
  },
  navItemActive: {
    backgroundColor: colors.mintTint,
  },
  footer: {
    gap: spacing.sm,
  },
  simBtn: {
    backgroundColor: colors.amberTint,
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    alignItems: 'center',
  },
});
