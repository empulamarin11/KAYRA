import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Heart, HeartPulse } from 'lucide-react-native';
import { colors, getViewportFormat, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import {
  BadgePill,
  Button,
  CardSurface,
  Typography,
} from '@/presentation/components/atoms';
import {
  BiometricStatCard,
  HeaderGreeting,
  IdSyncBadge,
  WatchdogStatusBar,
} from '@/presentation/components/molecules';
import { InteractiveGeoMap } from '@/presentation/components/organisms';

export const CaregiverLiveScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const format = getViewportFormat(width);
  const isWide = format !== '9:16';

  const snapshot = useKayraStore((s) => s.snapshot);
  const simulateWatchdogLost = useKayraStore((s) => s.simulateWatchdogSignalLost);
  const restoreWatchdog = useKayraStore((s) => s.restoreWatchdogSignal);
  const sendAffectionTouch = useKayraStore((s) => s.sendAffectionTouch);
  const [touchSentPulse, setTouchSentPulse] = useState(false);

  const handleTouch = async () => {
    setTouchSentPulse(true);
    await sendAffectionTouch();
    setTimeout(() => setTouchSentPulse(false), 2400);
  };

  return (
    <View style={styles.root}>
      <CardSurface radius="feature" padding={spacing.lg} style={styles.heroCard}>
        <HeaderGreeting
          name={snapshot.caregiver.full_name}
          subtitle={`Acompañando en tiempo real a ${snapshot.carrier.full_name}`}
          initials="ME"
          rightSlot={
            <IdSyncBadge
              uniqueId={snapshot.caregiver.unique_id}
              pairedName={`${snapshot.carrier.full_name} (${snapshot.carrier.unique_id})`}
              isOnline={snapshot.watchdog.status === 'online'}
            />
          }
        />
      </CardSurface>

      {/* WatchdogStatusBar con botón "Simular sin señal" */}
      <WatchdogStatusBar
        watchdog={snapshot.watchdog}
        onSimulateLost={simulateWatchdogLost}
        onRestore={restoreWatchdog}
      />

      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={[styles.col, isWide && { flex: 1.25 }]}>
          <InteractiveGeoMap
            telemetry={snapshot.telemetry}
            geofences={snapshot.geofences}
            watchdogStatus={snapshot.watchdog.status}
            carrierName={snapshot.carrier.full_name}
          />
        </View>

        <View style={[styles.col, isWide && { flex: 0.9 }]}>
          <CardSurface
            tone={snapshot.latest_emotion === 'Quiero hablar' ? 'coral' : 'mint'}
            radius="card"
            padding={spacing.lg}
            style={styles.emotionCard}
          >
            <View style={styles.rowBetween}>
              <Typography variant="h2" color={colors.nightSlate}>
                Estado Emocional en Vivo
              </Typography>
              <BadgePill
                label={snapshot.latest_emotion}
                tone={snapshot.latest_emotion === 'Quiero hablar' ? 'coral' : 'emerald'}
              />
            </View>
            <Typography variant="body" color={colors.mutedText}>
              {snapshot.carrier.full_name} eligió &quot;{snapshot.latest_emotion}&quot; en su último check-in KAWSAY.
            </Typography>
            <View style={styles.statsRow}>
              <BiometricStatCard
                label="Pulso actual"
                value={`${snapshot.telemetry.heart_rate_bpm} lpm`}
                icon={<HeartPulse size={18} color={colors.primaryTeal} />}
              />
            </View>
          </CardSurface>

          <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.touchCard}>
            <Typography variant="h2" color={colors.nightSlate}>
              💚 Toque de Cariño Háptico
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Envía un doble pulso de vibración suave a la cápsula ESP32-C3 de {snapshot.carrier.full_name}.
            </Typography>
            <Button
              label={
                touchSentPulse
                  ? '💚 Toque enviado · Pulsera vibrando...'
                  : 'Enviar toque de cariño (vibrar pulsera)'
              }
              variant={touchSentPulse ? 'emerald' : 'primary'}
              icon={<Heart size={18} color={colors.white} />}
              onPress={handleTouch}
            />
          </CardSurface>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  heroCard: {
    gap: spacing.sm,
  },
  columns: {
    gap: spacing.lg,
  },
  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  col: {
    gap: spacing.lg,
  },
  emotionCard: {
    gap: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  touchCard: {
    gap: spacing.md,
  },
});
