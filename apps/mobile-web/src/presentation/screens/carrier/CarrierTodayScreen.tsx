import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { BatteryCharging, HeartPulse } from 'lucide-react-native';
import { colors, getViewportFormat, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import { BadgePill, CardSurface, Typography } from '@/presentation/components/atoms';
import {
  BiometricStatCard,
  HeaderGreeting,
  IdSyncBadge,
} from '@/presentation/components/molecules';
import {
  DirectCareActionsPanel,
  EmotionCheckInPanel,
} from '@/presentation/components/organisms';

export const CarrierTodayScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const format = getViewportFormat(width);
  const isWide = format !== '9:16';

  const snapshot = useKayraStore((s) => s.snapshot);
  const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);
  const sendCareRequest = useKayraStore((s) => s.sendCareRequest);

  return (
    <View style={styles.root}>
      {/* 1. Saludo + ID sincronizado + Puntos */}
      <CardSurface tone="surface" radius="feature" padding={spacing.lg} style={styles.heroCard}>
        <HeaderGreeting
          name={snapshot.carrier.full_name}
          subtitle={`Cuidada y conectada con ${snapshot.caregiver.full_name}`}
          initials={snapshot.carrier.full_name.slice(0, 1).toUpperCase()}
          rightSlot={
            <BadgePill
              label={`✨ ${snapshot.gamification.calm_points} pts`}
              tone="amber"
            />
          }
        />
        <View style={styles.badgeWrap}>
          <IdSyncBadge
            uniqueId={snapshot.carrier.unique_id}
            pairedName={snapshot.caregiver.full_name}
            isOnline={snapshot.watchdog.status === 'online'}
          />
        </View>
      </CardSurface>

      {/* Grid adaptativo 1 col (9:16) o 2 cols (1:1 y 16:9) */}
      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={[styles.col, isWide && { flex: 1.1 }]}>
          {/* 2. Selector emocional (+20 pts) */}
          <EmotionCheckInPanel
            selectedEmotion={snapshot.latest_emotion}
            onSelectEmotion={submitEmotionCheckIn}
          />

          {/* 3. Mini-estado de pulsera */}
          <View style={styles.miniRow}>
            <BiometricStatCard
              label="Pulsera RIKUY"
              value={`${snapshot.telemetry.heart_rate_bpm} lpm`}
              hint="MAX30102 estable"
              icon={<HeartPulse size={18} color={colors.primaryTeal} />}
              tone="mint"
            />
            <BiometricStatCard
              label="Batería Cápsula"
              value={`${snapshot.telemetry.battery_percent}%`}
              hint={snapshot.watchdog.status === 'online' ? 'Watchdog OK' : 'Sin señal'}
              icon={<BatteryCharging size={18} color={colors.vitalEmerald} />}
              tone="surface"
            />
          </View>
        </View>

        <View style={[styles.col, isWide && { flex: 0.9 }]}>
          {/* 4. Botones táctiles de cuidado directo */}
          <DirectCareActionsPanel
            onNeedToTalk={() => sendCareRequest('need_to_talk')}
            onAccompanyRoute={() => sendCareRequest('accompany_route')}
          />

          <CardSurface tone="mint" radius="card" padding={spacing.md}>
            <Typography variant="caption" color={colors.primaryTeal}>
              💚 Tu pulsera recibe un toque de cariño con vibración suave cada vez que {snapshot.caregiver.full_name} te envía un abrazo digital.
            </Typography>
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
    gap: spacing.md,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  miniRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
