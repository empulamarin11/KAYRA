import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BatteryMedium, Clock, Heart, MapPin, Wind } from 'lucide-react-native';
import { leerFecha } from '../../../domain/communication/solicitudesCuidado.js';
import { RikuyApiAdapter } from '../../../infrastructure/api/RikuyApiAdapter.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, FIGMA_ACCESO, TarjetaAcceso } from '../../components/molecules/AccesoUI.jsx';
import { BiometricStatCard } from '../../components/molecules/BiometricStatCard.jsx';
import { WatchdogStatusBar } from '../../components/molecules/WatchdogStatusBar.jsx';
import { DevicePairingCard } from '../../components/organisms/DevicePairingCard.jsx';
import { PantallaAtmosfera } from '../../components/templates/PantallaAtmosfera.jsx';
const INTERVALO_MS = 15000;
const rikuy = new RikuyApiAdapter();
const ESTADO_LECTURA = {
    ausente: 'Sin lectura',
    sin_contacto: 'Sin contacto con la piel',
    no_validada: 'Lectura sin validar',
    ultimo_conocido: 'Último valor conocido',
};
const formatearFecha = (fecha) => (fecha
    ? leerFecha(String(fecha)).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null);
/** Reúne en una sola vista la lectura de /rikuy (con calidad de cada sensor) o la del snapshot. */
const leerSensores = (capsula, telemetry) => {
    if (capsula?.sensores) {
        const { frecuenciaCardiaca, spo2, bateria, registradaEn } = capsula.sensores;
        const lectura = ({ valor, estado }) => ({ valor, nota: ESTADO_LECTURA[estado] });
        return { pulso: lectura(frecuenciaCardiaca), spo2: lectura(spo2), bateria: lectura(bateria), registradaEn };
    }
    // Sin recorded_at el servidor rellena valores de ejemplo: no se muestran como si fueran de la pulsera.
    const hayLectura = Boolean(telemetry.recorded_at);
    const lectura = (valor) => (hayLectura ? { valor } : { valor: null, nota: ESTADO_LECTURA.ausente });
    return {
        pulso: lectura(telemetry.heart_rate_bpm),
        spo2: lectura(telemetry.spo2_percent),
        bateria: lectura(telemetry.battery_percent),
        registradaEn: telemetry.recorded_at,
    };
};
const conUnidad = ({ valor }, unidad) => (valor === null || valor === undefined ? '--' : `${valor} ${unidad}`);
export const HardwareScreen = () => {
    const router = useRouter();
    const snapshot = useKayraStore((s) => s.snapshot);
    const backendOnline = useKayraStore((s) => s.backendOnline);
    const refreshSnapshot = useKayraStore((s) => s.refreshSnapshot);
    const restoreWatchdog = useKayraStore((s) => s.restoreWatchdogSignal);
    const simulateLost = useKayraStore((s) => s.simulateWatchdogSignalLost);
    const carrierId = snapshot.carrier.unique_id;
    const [capsula, setCapsula] = useState(null);
    const [actualizando, setActualizando] = useState(false);
    const actualizar = useCallback(async () => {
        const [estado] = await Promise.all([
            rikuy.obtenerEstadoCapsula(carrierId).catch(() => null),
            refreshSnapshot(),
        ]);
        return estado;
    }, [carrierId, refreshSnapshot]);
    useEffect(() => {
        let vigente = true;
        const ronda = () => actualizar().then((estado) => { if (vigente) setCapsula(estado); });
        setCapsula(null);
        void ronda();
        const temporizador = setInterval(ronda, INTERVALO_MS);
        return () => {
            vigente = false;
            clearInterval(temporizador);
        };
    }, [actualizar]);
    const handleRefresh = async () => {
        setActualizando(true);
        setCapsula(await actualizar());
        setActualizando(false);
    };
    const sensores = leerSensores(capsula, snapshot.telemetry);
    const bateriaBaja = sensores.bateria.valor !== null && sensores.bateria.valor <= 20;
    return (<PantallaAtmosfera id="atmosferaPulsera" titulo="Mi pulsera" subtitulo="Conexión, batería y sensores" volverA="Mi ruta segura" onVolver={() => router.replace('/(carrier)/route')}>
      <DevicePairingCard uniqueId={carrierId} ownerName={snapshot.carrier.full_name} deviceMac={snapshot.carrier.device_mac} pairedName={`${snapshot.caregiver.full_name} (${snapshot.caregiver.unique_id})`} consentActive={snapshot.consent.is_active} showHardwareLink={false}/>
      <WatchdogStatusBar watchdog={snapshot.watchdog} onSimulateLost={simulateLost} onRestore={restoreWatchdog}/>

      <View style={styles.grid}>
        <BiometricStatCard label="Batería" value={conUnidad(sensores.bateria, '%')} hint={sensores.bateria.nota || (bateriaBaja ? 'Carga la pulsera pronto' : 'Carga suficiente')} tone={bateriaBaja ? 'amber' : 'surface'} icon={<BatteryMedium size={18} color={bateriaBaja ? '#B45309' : colors.primaryTeal}/>}/>
        <BiometricStatCard label="Pulso" value={conUnidad(sensores.pulso, 'lpm')} hint={sensores.pulso.nota || 'Sensor MAX30102'} icon={<Heart size={18} color={colors.empathyCoral}/>}/>
        <BiometricStatCard label="Oxígeno (SpO₂)" value={conUnidad(sensores.spo2, '%')} hint={sensores.spo2.nota || 'Sensor MAX30102'} icon={<Wind size={18} color={colors.primaryTeal}/>}/>
      </View>

      <TarjetaAcceso>
        <View style={styles.row}>
          <Clock size={18} color={colors.primaryTeal}/>
          <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={{ flex: 1 }}>
            {sensores.registradaEn ? `Última lectura: ${formatearFecha(sensores.registradaEn)}` : 'La pulsera todavía no ha enviado lecturas.'}
          </Typography>
        </View>
        <View style={styles.row}>
          <MapPin size={18} color={colors.primaryTeal}/>
          <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={{ flex: 1 }}>
            {snapshot.watchdog.last_location.label || 'Sin ubicación guardada'}
          </Typography>
        </View>
        {!backendOnline ? (<Typography variant="caption" color="#B45309">
            Sin conexión con el servidor: ves los últimos datos guardados o de demostración.
          </Typography>) : null}
        <BotonSuave etiqueta="Actualizar ahora" cargando={actualizando} onPress={handleRefresh}/>
      </TarjetaAcceso>
      <BotonPrincipalAcceso etiqueta="Configurar mis zonas" flecha onPress={() => router.push('/(carrier)/geofences')}/>
    </PantallaAtmosfera>);
};
const styles = StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
