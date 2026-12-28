import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Activity, AlertTriangle, HeartPulse, MapPinned, RotateCcw, Siren, Wifi, WifiOff, X } from 'lucide-react-native';
import { safetyComposition } from '../../../infrastructure/composition/safetyComposition';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { EVENTO_SIMULADO } from '../../../application/safety/simularEventoCapsula';
import { Typography } from '../atoms/Typography.jsx';

/** Paleta KAYRA usada en A2 y A5 del Figma. */
const KAYRA = Object.freeze({
  fondo: '#F8FAFC',
  texto: '#163C36',
  textoSuave: '#506B65',
  tarjeta: '#FFFFFF',
  menta: '#E8F3EC',
  verde: '#0F766E',
  ambarFondo: '#FEF3C7',
  ambarTexto: '#92400E',
  coralFondo: '#FFE4E6',
  coralTexto: '#9F1239',
});

const RESULTADO = Object.freeze({
  rikuy: 'Enviado al backend Rikuy ✓',
  local: 'Solo demo local · Rikuy no disponible',
  soloLocal: 'Demo local',
  error: 'No se pudo enviar',
});

/** Tarjeta de un evento simulado: título, explicación, botón y resultado del último disparo. */
const Evento = ({ icono: Icono, titulo, detalle, etiqueta, tono, resultado, onPress }) => (
  <View style={styles.tarjeta}>
    <View style={[styles.icono, { backgroundColor: tono.fondo }]}>
      <Icono size={18} color={tono.texto} />
    </View>
    <View style={styles.cuerpo}>
      <Typography variant="bodyBold" color={KAYRA.texto}>{titulo}</Typography>
      <Typography variant="caption" color={KAYRA.textoSuave}>{detalle}</Typography>
      <View style={styles.filaBoton}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={({ pressed }) => [styles.boton, { backgroundColor: tono.fondo }, pressed && styles.presionado]}>
          <Typography variant="caption" color={tono.texto} style={styles.textoBoton}>{etiqueta}</Typography>
        </Pressable>
        {resultado ? <Typography variant="micro" color={KAYRA.textoSuave} style={styles.resultado}>{resultado}</Typography> : null}
      </View>
    </View>
  </View>
);

const TONO = Object.freeze({
  coral: { fondo: KAYRA.coralFondo, texto: KAYRA.coralTexto },
  ambar: { fondo: KAYRA.ambarFondo, texto: KAYRA.ambarTexto },
  menta: { fondo: KAYRA.menta, texto: KAYRA.verde },
});

/**
 * Simulador IoT ESP32-C3 (Integrante 2). Dispara eventos de la cápsula sin hardware:
 * actualiza la demo local (store) y además envía la lectura al backend Rikuy mediante
 * el caso de uso SimularEventoCapsula, para probar las reglas reales de caída, pánico y geocercas.
 * @param {{composicion?: object}} [props] - Composición falsa para pruebas.
 */
export const IoTSimulatorDrawer = ({ composicion = safetyComposition } = {}) => {
  const open = useKayraStore((s) => s.simulatorDrawerOpen);
  const setOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
  const portadoraId = useKayraStore((s) => s.snapshot?.carrier?.unique_id);
  const telemetria = useKayraStore((s) => s.snapshot?.telemetry);
  const simulateFall = useKayraStore((s) => s.simulateFallDetection);
  const simulateDangerZone = useKayraStore((s) => s.simulateDangerZoneEntry);
  const simulateWatchdogLost = useKayraStore((s) => s.simulateWatchdogSignalLost);
  const restoreWatchdog = useKayraStore((s) => s.restoreWatchdogSignal);
  const simulate48hDeviation = useKayraStore((s) => s.simulateKawsay48hDeviation);
  const resetDemo = useKayraStore((s) => s.resetDemoState);
  const backendOnline = useKayraStore((s) => s.backendOnline);
  const [resultados, setResultados] = useState({});

  const marcar = (clave, texto) => setResultados((previos) => ({ ...previos, [clave]: texto }));

  /** Envía la lectura a Rikuy; la demo local ya se actualizó con la acción del store. */
  const enviarARikuy = async (clave, evento) => {
    marcar(clave, 'Enviando…');
    try {
      const coordenada = telemetria ? { latitud: telemetria.latitude, longitud: telemetria.longitude, etiqueta: telemetria.location_label } : undefined;
      const { enviado } = await composicion.simularEventoCapsula.ejecutar({ portadoraId, evento, coordenada });
      marcar(clave, enviado ? RESULTADO.rikuy : RESULTADO.local);
    } catch {
      marcar(clave, RESULTADO.error);
    }
  };

  const disparar = (clave, accionLocal, evento) => async () => {
    await accionLocal?.();
    if (evento) await enviarARikuy(clave, evento);
    else marcar(clave, RESULTADO.soloLocal);
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={styles.fondoOscuro}>
        <Pressable style={styles.zonaCerrar} onPress={() => setOpen(false)} accessibilityLabel="Cerrar simulador" />
        <View style={styles.panel}>
          <View style={styles.encabezado}>
            <View style={styles.cuerpo}>
              <Typography variant="h2" color={KAYRA.texto}>Simulador IoT · ESP32-C3</Typography>
              <Typography variant="caption" color={KAYRA.textoSuave}>Prueba la pulsera sin hardware físico</Typography>
            </View>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Cerrar" style={styles.cerrar}>
              <X size={20} color={KAYRA.texto} />
            </Pressable>
          </View>

          <View style={[styles.estado, { backgroundColor: backendOnline ? KAYRA.menta : KAYRA.ambarFondo }]}>
            <Typography variant="micro" color={backendOnline ? KAYRA.verde : KAYRA.ambarTexto} style={styles.textoBoton}>
              {backendOnline ? 'Backend conectado' : 'Sin backend · los eventos quedan en la demo local'}
            </Typography>
          </View>

          <ScrollView contentContainerStyle={styles.lista} showsVerticalScrollIndicator={false}>
            <Evento icono={AlertTriangle} tono={TONO.coral} titulo="Caída detectada" detalle="Impacto de 3.2 G seguido de reposo. Abre la cuenta regresiva de emergencia." etiqueta="Simular caída" resultado={resultados.caida} onPress={disparar('caida', simulateFall, EVENTO_SIMULADO.CAIDA)} />
            <Evento icono={Siren} tono={TONO.coral} titulo="Botón de pánico" detalle="Como si Camila presionara el botón físico de la pulsera." etiqueta="Simular pánico" resultado={resultados.panico} onPress={disparar('panico', null, EVENTO_SIMULADO.PANICO)} />
            <Evento icono={MapPinned} tono={TONO.ambar} titulo="Entrada a sector de precaución" detalle="Mueve la ubicación al Corredor Av. Occidental (punto de prueba)." etiqueta="Simular sector" resultado={resultados.sector} onPress={disparar('sector', simulateDangerZone, EVENTO_SIMULADO.SECTOR_PELIGROSO)} />
            <Evento icono={WifiOff} tono={TONO.ambar} titulo="Corte de señal · 60 s" detalle="La pulsera deja de enviar latidos. Se muestra la última ubicación conocida." etiqueta="Cortar señal" resultado={resultados.sinSenal} onPress={disparar('sinSenal', simulateWatchdogLost, null)} />
            <Evento icono={Wifi} tono={TONO.menta} titulo="Recuperar señal" detalle="Vuelve a enviar un latido normal desde la zona segura." etiqueta="Enviar latido" resultado={resultados.latido} onPress={disparar('latido', restoreWatchdog, EVENTO_SIMULADO.LATIDO)} />
            <Evento icono={Activity} tono={TONO.menta} titulo="Desviación KAWSAY 48 h" detalle="Evento de bienestar (módulo Kawsay)." etiqueta="Simular desviación" resultado={resultados.kawsay} onPress={disparar('kawsay', simulate48hDeviation, null)} />
          </ScrollView>

          <Pressable onPress={() => { resetDemo(); setResultados({}); }} accessibilityRole="button" accessibilityLabel="Reiniciar estado demo" style={({ pressed }) => [styles.reiniciar, pressed && styles.presionado]}>
            <RotateCcw size={16} color={KAYRA.verde} />
            <Typography variant="bodyBold" color={KAYRA.verde}>Reiniciar estado demo</Typography>
          </Pressable>
          <View style={styles.pie}>
            <HeartPulse size={14} color={KAYRA.textoSuave} />
            <Typography variant="micro" color={KAYRA.textoSuave}>{`Portadora ${portadoraId ?? '—'}`}</Typography>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fondoOscuro: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(11, 41, 38, 0.45)' },
  zonaCerrar: { flex: 1 },
  panel: {
    width: '92%',
    maxWidth: 400,
    backgroundColor: KAYRA.fondo,
    paddingHorizontal: 18,
    paddingTop: 48,
    paddingBottom: 20,
    gap: 12,
    borderTopLeftRadius: 30,
    borderBottomLeftRadius: 30,
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cerrar: { padding: 8, borderRadius: 999, backgroundColor: KAYRA.menta },
  estado: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  lista: { gap: 10, paddingBottom: 4 },
  tarjeta: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 24,
    backgroundColor: KAYRA.tarjeta,
    shadowColor: '#0F766E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  icono: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cuerpo: { flex: 1, gap: 3 },
  filaBoton: { marginTop: 8, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  boton: { height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center' },
  textoBoton: { fontWeight: '600' },
  resultado: { flexShrink: 1 },
  reiniciar: { height: 48, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: KAYRA.menta },
  pie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  presionado: { opacity: 0.82 },
});
