import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BatteryMedium, ChevronRight, Droplet, HeartPulse, MapPin, ShieldAlert, ShieldCheck, Wifi, WifiOff } from 'lucide-react-native';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../../components/atoms/Typography.jsx';
import { FIGMA_ACCESO } from '../../components/molecules/AccesoUI.jsx';
import { PantallaAtmosfera } from '../../components/templates/PantallaAtmosfera.jsx';
import { useRutaSegura } from '../../hooks/useRutaSegura.js';

/** Calidad de cada lectura, tal como la marca el backend de Rikuy. */
const NOTA_LECTURA = Object.freeze({
  ausente: 'Sin lectura',
  sin_contacto: 'Sin contacto con la piel',
  no_validada: 'Lectura sin validar',
  ultimo_conocido: 'Último valor conocido',
});
const ORIGEN = Object.freeze({ modulo_gps: 'GPS del módulo', telefono: 'GPS del teléfono', respaldo_configurado: 'Ubicación de respaldo', desconocido: 'Punto de prueba' });

/** "hace 4 s", "hace 2 min"… o null si no hay fecha. */
const haceCuanto = (desdeIso, ahora) => {
  const instante = Date.parse(desdeIso ?? '');
  if (!Number.isFinite(instante)) return null;
  const segundos = Math.max(0, Math.round((ahora - instante) / 1000));
  if (segundos < 60) return `hace ${segundos} s`;
  if (segundos < 3600) return `hace ${Math.floor(segundos / 60)} min`;
  return `hace ${Math.floor(segundos / 3600)} h`;
};

const leer = (lectura, unidad) => {
  const valor = lectura?.valor;
  const hayValor = valor !== null && valor !== undefined;
  return {
    texto: hayValor ? `${Math.round(valor)} ${unidad}` : '--',
    valor: hayValor ? valor : null,
    nota: NOTA_LECTURA[lectura?.estado] ?? null,
  };
};

const Dato = ({ etiqueta, valor, nota, icono, fondoIcono, tono }) => (
  <View style={[styles.dato, tono === 'ambar' && styles.datoAmbar]} accessible accessibilityLabel={`${etiqueta}: ${valor}. ${nota}`}>
    <View style={styles.filaDato}>
      <View style={[styles.iconoDato, { backgroundColor: fondoIcono }]}>{icono}</View>
      <Typography variant="caption" color={FIGMA_ACCESO.textoFuerte}>{etiqueta}</Typography>
    </View>
    <Typography variant="display" color={FIGMA_ACCESO.textoFuerte} style={styles.valor}>{valor}</Typography>
    <Typography variant="micro" color={FIGMA_ACCESO.textoSuave} numberOfLines={1}>{nota}</Typography>
  </View>
);

/**
 * Pantalla 08 · Cápsula de Camila (Integrante 2), sobre "Mi pulsera" de Jordan.
 * Cinco bloques: título con logo, estado de la pulsera, sensores (2 × 2), ubicación (lleva a Zonas) y alertas.
 * Los datos llegan en tiempo real con useRutaSegura (WebSocket de Rikuy + respaldo cada 15 s).
 */
export const HardwareScreen = () => {
  const router = useRouter();
  const carrier = useKayraStore((s) => s.snapshot.carrier);
  const nombre = carrier.full_name.split(' ')[0];
  const { ruta } = useRutaSegura();
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  const continuidad = ruta?.continuidad ?? null;
  const sinSenal = Boolean(continuidad?.sinSenal);
  const sensores = ruta?.sensores ?? null;
  const ultimoLatido = haceCuanto(continuidad?.ultimoLatidoEn, ahora);
  const enLinea = Boolean(ultimoLatido) && !sinSenal;

  const bateria = leer(sensores?.bateria, '%');
  const bateriaBaja = bateria.valor !== null && bateria.valor <= 20;
  const pulso = leer(sensores?.frecuenciaCardiaca, 'lpm');
  const spo2 = leer(sensores?.spo2, '%');
  const posicion = ruta?.posicion ?? null;
  const alertas = ruta?.alertasAbiertas ?? [];

  return (
    <PantallaAtmosfera id="atmosferaPulsera" titulo={`Cápsula de ${nombre}`} subtitulo="" conMarca volverA="Mi ruta segura" onVolver={() => (router.canGoBack() ? router.back() : router.replace('/(carrier)/route'))}>
      <View style={styles.tarjeta} accessibilityLiveRegion="polite">
        <View style={[styles.iconoGrande, { backgroundColor: enLinea ? FIGMA_ACCESO.menta : colors.amberTint }]}>
          {enLinea ? <Wifi size={20} color={FIGMA_ACCESO.acento} /> : <WifiOff size={20} color="#92400E" />}
        </View>
        <View style={styles.flex}>
          <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte}>{`Pulsera de ${nombre}`}</Typography>
          <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
            {ultimoLatido ? `Último latido ${ultimoLatido}` : 'La pulsera todavía no envía lecturas'}
          </Typography>
        </View>
        <View style={[styles.pildora, { backgroundColor: enLinea ? FIGMA_ACCESO.menta : colors.amberTint }]}>
          <View style={[styles.punto, { backgroundColor: enLinea ? colors.vitalEmerald : colors.warmAmber }]} />
          <Typography variant="micro" color={enLinea ? FIGMA_ACCESO.acento : '#92400E'}>{enLinea ? 'En línea' : sinSenal ? 'Sin señal' : 'Sin datos'}</Typography>
        </View>
      </View>

      <View style={styles.grilla}>
        <Dato etiqueta="Batería" valor={bateria.texto} nota={bateria.nota || (bateriaBaja ? 'Carga la pulsera pronto' : 'Carga suficiente')} tono={bateriaBaja ? 'ambar' : null}
          icono={<BatteryMedium size={16} color={bateriaBaja ? '#B45309' : FIGMA_ACCESO.acento} />} fondoIcono={bateriaBaja ? colors.amberTint : FIGMA_ACCESO.menta} />
        <Dato etiqueta="Pulso" valor={pulso.texto} nota={pulso.nota || 'Sensor MAX30102'}
          icono={<HeartPulse size={16} color={colors.empathyCoral} />} fondoIcono={colors.coralTint} />
        <Dato etiqueta="SpO₂" valor={spo2.texto} nota={spo2.nota || 'Referencial, no clínico'}
          icono={<Droplet size={16} color="#0369A1" />} fondoIcono="#E0F2FE" />
        <Dato etiqueta="Continuidad" valor={`${continuidad?.umbralSegundos ?? 60} s`} nota={sinSenal ? 'Sin señal: avisamos a tu familia' : 'Watchdog activo'} tono={sinSenal ? 'ambar' : null}
          icono={<Wifi size={16} color={FIGMA_ACCESO.acento} />} fondoIcono={FIGMA_ACCESO.menta} />
      </View>

      <Pressable onPress={() => router.push('/(carrier)/geofences')} accessibilityRole="button" accessibilityLabel="Ver mis zonas seguras" style={({ pressed }) => [styles.tarjeta, pressed && styles.presionado]}>
        <View style={[styles.iconoGrande, { backgroundColor: FIGMA_ACCESO.menta }]}><MapPin size={20} color={FIGMA_ACCESO.textoFuerte} /></View>
        <View style={styles.flex}>
          <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte} numberOfLines={1}>
            {posicion
              ? (posicion.etiqueta || (ruta?.riesgo?.geocerca ? `En ${ruta.riesgo.geocerca.nombre}` : `${posicion.latitud.toFixed(5)}, ${posicion.longitud.toFixed(5)}`))
              : 'Sin ubicación todavía'}
          </Typography>
          <Typography variant="caption" color={FIGMA_ACCESO.textoSuave} numberOfLines={1}>
            {posicion ? `${sinSenal ? 'Última ubicación conocida' : ORIGEN[posicion.origen] ?? 'Ubicación'}${ultimoLatido ? ` · ${ultimoLatido}` : ''}` : 'Toca para ver tus zonas'}
          </Typography>
        </View>
        <Typography variant="micro" color={FIGMA_ACCESO.acento}>Zonas</Typography>
        <ChevronRight size={18} color={FIGMA_ACCESO.acento} />
      </Pressable>

      <View style={[styles.alertas, alertas.length > 0 && styles.alertasAbiertas]} accessibilityLiveRegion="polite">
        {alertas.length > 0 ? <ShieldAlert size={18} color="#BE123C" /> : <ShieldCheck size={18} color={FIGMA_ACCESO.acento} />}
        <Typography variant="bodyBold" color={alertas.length > 0 ? '#BE123C' : FIGMA_ACCESO.acento}>
          {alertas.length > 0 ? `${alertas.length} ${alertas.length === 1 ? 'alerta abierta' : 'alertas abiertas'} · tu familia ya fue avisada` : 'Sin alertas abiertas · todo tranquilo'}
        </Typography>
      </View>
    </PantallaAtmosfera>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 22, backgroundColor: colors.white, shadowColor: '#0F766E', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  iconoGrande: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pildora: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
  punto: { width: 7, height: 7, borderRadius: 4 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  dato: { flexGrow: 1, flexBasis: '45%', gap: 4, padding: spacing.md, borderRadius: 22, backgroundColor: colors.white, shadowColor: '#0F766E', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  datoAmbar: { backgroundColor: colors.amberTint },
  filaDato: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  iconoDato: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  valor: { fontSize: 30, lineHeight: 36 },
  alertas: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: 18, backgroundColor: FIGMA_ACCESO.menta, marginBottom: spacing.xl },
  alertasAbiertas: { backgroundColor: colors.coralTint },
  presionado: { opacity: 0.85 },
});
