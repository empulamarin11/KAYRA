import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Radio, WifiOff } from 'lucide-react-native';
import { CONSTANTES_DOMINIO_KAYRA } from '../../../domain/rules.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { StatusDot } from '../atoms/StatusDot.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { BotonSuave, FIGMA_ACCESO, TarjetaAcceso } from './AccesoUI.jsx';
const formatearTiempo = (segundos) => {
    const total = Math.max(0, Math.round(Number(segundos) || 0));
    if (total < 60)
        return `${total} s`;
    if (total < 3600)
        return `${Math.floor(total / 60)} min`;
    return total < 86400 ? `${Math.floor(total / 3600)} h` : `${Math.floor(total / 86400)} d`;
};
/** El servidor puede seguir marcando "online" sin haber recibido latidos: pasados 60 s se trata como sin señal. */
export const sinSenalReciente = (watchdog) => watchdog.status === 'signal_lost' || watchdog.seconds_since_beat > CONSTANTES_DOMINIO_KAYRA.WATCHDOG_TIMEOUT_SECONDS;
export const WatchdogStatusBar = ({ watchdog, onSimulateLost, onRestore, }) => {
    const isLost = sinSenalReciente(watchdog);
    return (<TarjetaAcceso durazno={isLost}>
      <View style={styles.topRow}>
        <View style={styles.statusLeft}>
          <StatusDot tone={isLost ? 'amber' : 'emerald'} size={10}/>
          {isLost ? (<WifiOff size={18} color="#B45309"/>) : (<Radio size={18} color={colors.primaryTeal}/>)}
          <View style={styles.textGroup} accessibilityLiveRegion="polite">
            <Typography variant="bodyBold" color={isLost ? '#92400E' : FIGMA_ACCESO.textoFuerte}>
              {isLost
            ? `Sin señal desde hace ${formatearTiempo(watchdog.seconds_since_beat)}`
            : `En línea · último latido hace ${formatearTiempo(watchdog.seconds_since_beat)} · batería ${watchdog.battery_percent}%`}
            </Typography>
            <Typography variant="caption" color={isLost ? '#B45309' : FIGMA_ACCESO.textoSuave}>
              {isLost
            ? `Última ubicación: ${watchdog.last_location.label}${watchdog.sms_fallback_sent ? ' · SMS de respaldo (simulado)' : ''}`
            : `Avisamos si pasan 60 s sin latido · ${watchdog.last_location.label}`}
            </Typography>
          </View>
        </View>

        {isLost && onRestore ? (<BotonSuave etiqueta="Restablecer señal" onPress={onRestore}/>) : onSimulateLost ? (<BotonSuave etiqueta="Simular sin señal" onPress={onSimulateLost}/>) : null}
      </View>
    </TarjetaAcceso>);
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
