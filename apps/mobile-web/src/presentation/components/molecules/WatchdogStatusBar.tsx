import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Radio, WifiOff } from 'lucide-react-native';
import { HeartbeatWatchdog } from '@/domain/models';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import {
  Button,
  CardSurface,
  StatusDot,
  Typography,
} from '@/presentation/components/atoms';

interface WatchdogStatusBarProps {
  watchdog: HeartbeatWatchdog;
  onSimulateLost?: () => void;
  onRestore?: () => void;
}

export const WatchdogStatusBar: React.FC<WatchdogStatusBarProps> = ({
  watchdog,
  onSimulateLost,
  onRestore,
}) => {
  const isLost = watchdog.status === 'signal_lost';

  return (
    <CardSurface tone={isLost ? 'amber' : 'mint'} radius="card" padding={spacing.md}>
      <View style={styles.topRow}>
        <View style={styles.statusLeft}>
          <StatusDot tone={isLost ? 'amber' : 'emerald'} size={10} />
          {isLost ? (
            <WifiOff size={18} color="#B45309" />
          ) : (
            <Radio size={18} color={colors.primaryTeal} />
          )}
          <View style={styles.textGroup}>
            <Typography
              variant="bodyBold"
              color={isLost ? '#92400E' : colors.nightSlate}
            >
              {isLost
                ? `🟡 Watchdog 60s sin señal · ${watchdog.seconds_since_beat}s`
                : `🟢 Última conexión: Hace ${watchdog.seconds_since_beat}s · ${watchdog.battery_percent}% bat.`}
            </Typography>
            <Typography variant="caption" color={isLost ? '#B45309' : colors.mutedText}>
              {isLost
                ? `Última ubicación: ${watchdog.last_location.label} · Respaldo SMS enviado`
                : `Latido activo cada 60s · ${watchdog.last_location.label}`}
            </Typography>
          </View>
        </View>

        {isLost && onRestore ? (
          <Button
            label="Restablecer señal"
            variant="emerald"
            fullWidth={false}
            onPress={onRestore}
          />
        ) : onSimulateLost ? (
          <Button
            label="Simular sin señal"
            variant="amber"
            fullWidth={false}
            onPress={onSimulateLost}
          />
        ) : null}
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 220,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
});
