import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Activity, Moon, Phone } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { BiometricStatCard } from '../molecules/BiometricStatCard.jsx';
export const BehavioralBaselineCard = ({ kawsay, heartRateBpm, onCallLinea171, }) => {
    const isDeviated = kawsay.status === 'significant_deviation';
    return (<CardSurface tone={isDeviated ? 'amber' : 'surface'} radius="card" padding={spacing.lg} style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Typography variant="h2" color={colors.nightSlate}>
            Línea Base KAWSAY (7 días)
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            {kawsay.headline}
          </Typography>
        </View>
        <BadgePill label={`Similitud ${Math.round(kawsay.cosine_similarity * 100)}%`} tone={isDeviated ? 'amber' : 'emerald'} mono/>
      </View>

      <View style={styles.statsRow}>
        <BiometricStatCard label="Sueño promedio" value={`${kawsay.sleep_mean_hours.toFixed(1)} h`} hint="Base 7 días" icon={<Moon size={18} color={colors.primaryTeal}/>} tone="mint"/>
        <BiometricStatCard label="Pulso en reposo" value={`${heartRateBpm} lpm`} hint={`Ref: ${kawsay.hr_mean_bpm.toFixed(0)} lpm`} icon={<Activity size={18} color={colors.vitalEmerald}/>} tone="surface"/>
      </View>

      <Typography variant="body" color={colors.nightSlate}>
        {kawsay.recommendation}
      </Typography>

      <Button label="Línea 171 · Opción 6 (Apoyo MSP)" variant={isDeviated ? 'amber' : 'outline'} icon={<Phone size={18} color={isDeviated ? colors.nightSlate : colors.primaryTeal}/>} onPress={onCallLinea171}/>
    </CardSurface>);
};
const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    statsRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
});
