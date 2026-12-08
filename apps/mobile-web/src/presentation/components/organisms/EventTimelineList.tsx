import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { TimelineEvent } from '@/domain/models';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import {
  BadgePill,
  CardSurface,
  StatusDot,
  Typography,
} from '@/presentation/components/atoms';

interface EventTimelineListProps {
  events: TimelineEvent[];
}

export const EventTimelineList: React.FC<EventTimelineListProps> = ({ events }) => {
  const toneForSeverity = (sev: string) => {
    if (sev === 'critical') return 'coral';
    if (sev === 'warning') return 'amber';
    if (sev === 'positive') return 'emerald';
    return 'teal';
  };

  return (
    <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
      <View style={styles.header}>
        <Clock size={18} color={colors.primaryTeal} />
        <Typography variant="h2" color={colors.nightSlate}>
          Bitácora Cronológica
        </Typography>
      </View>

      <View style={styles.list}>
        {events.slice(0, 8).map((ev) => {
          const tone = toneForSeverity(ev.severity);
          return (
            <View key={ev.event_id} style={styles.item}>
              <StatusDot tone={tone} size={8} pulsing={ev.severity === 'critical'} />
              <View style={styles.copy}>
                <View style={styles.top}>
                  <Typography variant="bodyBold" color={colors.nightSlate} style={{ flex: 1 }}>
                    {ev.title}
                  </Typography>
                  <BadgePill label={ev.category} tone={tone} />
                </View>
                <Typography variant="caption" color={colors.mutedText}>
                  {ev.detail}
                </Typography>
              </View>
            </View>
          );
        })}
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
