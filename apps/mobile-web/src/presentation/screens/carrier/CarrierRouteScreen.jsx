import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Calculator, Radio, ShieldCheck } from 'lucide-react-native';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { IconWrapper } from '../../components/atoms/IconWrapper.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { InteractiveGeoMap } from '../../components/organisms/InteractiveGeoMap.jsx';
export const CarrierRouteScreen = () => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isWide = format !== '9:16';
    const snapshot = useKayraStore((s) => s.snapshot);
    const setStealthVisible = useKayraStore((s) => s.setStealthModeVisible);
    return (<View style={[styles.root, isWide && styles.rootWide]}>
      <View style={[styles.mapCol, isWide && { flex: 1.3 }]}>
        <InteractiveGeoMap telemetry={snapshot.telemetry} geofences={snapshot.geofences} watchdogStatus={snapshot.watchdog.status} carrierName={snapshot.carrier.full_name}/>
      </View>

      <View style={[styles.sideCol, isWide && { flex: 0.9 }]}>
        <CardSurface tone={snapshot.watchdog.status === 'signal_lost' ? 'amber' : 'mint'} radius="card" padding={spacing.lg} style={styles.card}>
          <View style={styles.row}>
            <IconWrapper bg="#CCFBF1" size={42}>
              <Radio size={20} color={colors.primaryTeal}/>
            </IconWrapper>
            <View style={{ flex: 1 }}>
              <Typography variant="h2" color={colors.nightSlate}>
                Continuidad Watchdog 60s
              </Typography>
              <Typography variant="caption" color={colors.mutedText}>
                Respaldo automático vía SMS si pierdes datos móviles
              </Typography>
            </View>
            <BadgePill label={snapshot.watchdog.status === 'online' ? 'Activo' : 'SMS Enviado'} tone={snapshot.watchdog.status === 'online' ? 'emerald' : 'amber'}/>
          </View>
          <Typography variant="body" color={colors.nightSlate}>
            {snapshot.watchdog.status === 'signal_lost'
            ? snapshot.watchdog.sms_fallback_message ||
                'Señal interrumpida: última ubicación enviada por SMS a Mamá Elena.'
            : `Última ubicación segura: ${snapshot.watchdog.last_location.label}.`}
          </Typography>
        </CardSurface>

        <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.card}>
          <View style={styles.row}>
            <IconWrapper bg="#F1F5F9" size={42}>
              <ShieldCheck size={20} color={colors.primaryTeal}/>
            </IconWrapper>
            <View style={{ flex: 1 }}>
              <Typography variant="h2" color={colors.nightSlate}>
                Modo Silencioso Discreto
              </Typography>
              <Typography variant="caption" color={colors.mutedText}>
                Camufla la app como una calculadora funcional; mantén &quot;=&quot; 3s para volver.
              </Typography>
            </View>
          </View>
          <Button label="Activar Modo Silencioso Discreto" variant="primary" icon={<Calculator size={18} color={colors.white}/>} onPress={() => setStealthVisible(true)}/>
        </CardSurface>
      </View>
    </View>);
};
const styles = StyleSheet.create({
    root: {
        gap: spacing.lg,
    },
    rootWide: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    mapCol: {
        gap: spacing.lg,
    },
    sideCol: {
        gap: spacing.lg,
    },
    card: {
        gap: spacing.md,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
});
