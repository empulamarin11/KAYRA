import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { BellRing } from 'lucide-react-native';
import { colors, getViewportFormat, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import { BadgePill, CardSurface, Typography } from '@/presentation/components/atoms';
import {
  ActiveRequestCard,
  EventTimelineList,
} from '@/presentation/components/organisms';

export const CaregiverRequestsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const format = getViewportFormat(width);
  const isWide = format !== '9:16';

  const snapshot = useKayraStore((s) => s.snapshot);
  const acceptCareRequest = useKayraStore((s) => s.acceptCareRequest);

  return (
    <View style={[styles.root, isWide && styles.rootWide]}>
      <View style={[styles.col, isWide && { flex: 1 }]}>
        <CardSurface radius="card" padding={spacing.lg} style={styles.headerCard}>
          <View style={styles.rowBetween}>
            <View style={styles.titleRow}>
              <BellRing size={20} color={colors.primaryTeal} />
              <Typography variant="h2" color={colors.nightSlate}>
                Solicitudes Prioritarias
              </Typography>
            </View>
            <BadgePill
              label={`${snapshot.care_requests.length} registradas`}
              tone={snapshot.care_requests.length > 0 ? 'coral' : 'teal'}
            />
          </View>
          <Typography variant="caption" color={colors.mutedText}>
            Aquí llegan al instante los avisos &quot;Mamá, necesito hablar&quot; y &quot;Mamá, voy por acá · Acompáñeme&quot;.
          </Typography>
        </CardSurface>

        {snapshot.care_requests.length === 0 ? (
          <CardSurface tone="mint" radius="card" padding={spacing.lg}>
            <Typography variant="body" color={colors.primaryTeal}>
              Sin solicitudes pendientes en este momento. Todo en orden con {snapshot.carrier.full_name}.
            </Typography>
          </CardSurface>
        ) : (
          snapshot.care_requests.map((req) => (
            <ActiveRequestCard
              key={req.request_id}
              request={req}
              onAcceptCall={() => acceptCareRequest(req, 'in_call')}
              onComplete={() => acceptCareRequest(req, 'completed')}
            />
          ))
        )}
      </View>

      <View style={[styles.col, isWide && { flex: 1 }]}>
        <EventTimelineList events={snapshot.timeline} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  rootWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  col: {
    gap: spacing.lg,
  },
  headerCard: {
    gap: spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
