import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { MapPin, Watch, WifiOff } from 'lucide-react-native';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { geocercaParaRuta } from '../../../infrastructure/api/safetyApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { RutaSeguraMap } from '../../components/organisms/RutaSeguraMap.jsx';
import { useGeofences } from '../../hooks/useGeofences.js';
import { useRutaSegura } from '../../hooks/useRutaSegura.js';

/** Colores y medidas del Figma A2 · Mi ruta segura (nodo 1:1807). */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  identidad: '#E7F7EF',
  pildoraRol: '#E6F2EE',
  botonSuave: '#E5F2ED',
  degradadoInicio: '#0F766E',
  degradadoFin: '#115E59',
  ambarFondo: '#FEF3C7',
  ambarTexto: '#92400E',
});

/**
 * Pantalla A2 · Mi ruta segura (Portadora). Integrante 2.
 * Los datos vienen de useRutaSegura → ConsultarRutaSegura → cliente API de Rikuy.
 * Del store solo usa acciones ya existentes: pedir acompañamiento, Modo Silencioso y cambiar de rol.
 */
export const CarrierRouteScreen = () => {
  const router = useRouter();
  const { ruta: rutaConsultada, error } = useRutaSegura();
  const portadoraId = useKayraStore((s) => s.snapshot?.carrier?.unique_id);
  const { zonas, sonDemo } = useGeofences(portadoraId);
  // Si la Portadora ya configuró sus zonas, el mapa muestra esas y no las de demostración.
  const ruta = useMemo(
    () => (rutaConsultada && !sonDemo ? { ...rutaConsultada, geocercas: zonas.map(geocercaParaRuta) } : rutaConsultada),
    [rutaConsultada, sonDemo, zonas],
  );
  const nombrePortadora = useKayraStore((s) => s.snapshot?.carrier?.full_name || 'Camila');
  const nombreCuidadora = useKayraStore((s) => s.snapshot?.caregiver?.full_name || 'mamá');
  const sendCareRequest = useKayraStore((s) => s.sendCareRequest);
  const setStealthVisible = useKayraStore((s) => s.setStealthModeVisible);
  const switchRoleView = useKayraStore((s) => s.switchRoleView);
  const [avisoEnviado, setAvisoEnviado] = useState(false);
  const sinSenal = Boolean(ruta?.continuidad?.sinSenal);

  const avisarCuidadora = async () => {
    await sendCareRequest('accompany_route');
    setAvisoEnviado(true);
  };

  const cambiarRol = async () => {
    await switchRoleView('caregiver');
    router.replace('/(caregiver)');
  };

  return (
    <View style={styles.raiz}>
      <View style={styles.encabezado}>
        <View style={styles.titulo}>
          <View style={styles.identidad}>
            <KayraLogo size={34} />
          </View>
          <Typography variant="display" color={FIGMA.textoFuerte} style={styles.textoTitulo}>Mi ruta segura</Typography>
        </View>
        <Pressable onPress={cambiarRol} accessibilityRole="button" accessibilityLabel="Cambiar vista de rol" style={({ pressed }) => [styles.pildoraRol, pressed && styles.presionado]}>
          <Typography variant="micro" color={colors.primaryTeal} style={styles.textoRol}>Cambiar vista de rol ⇄</Typography>
        </Pressable>
      </View>

      <RutaSeguraMap ruta={ruta} nombrePortadora={nombrePortadora} />

      {sinSenal ? (
        <View style={styles.aviso} accessibilityRole="alert">
          <WifiOff size={18} color={FIGMA.ambarTexto} />
          <Typography variant="caption" color={FIGMA.ambarTexto} style={styles.textoAviso}>
            {`Tu pulsera perdió señal. ${nombreCuidadora} ve tu última ubicación conocida, no una posición en vivo.`}
          </Typography>
        </View>
      ) : null}
      {error && !ruta ? (
        <Typography variant="caption" color={colors.empathyCoral}>{`No pudimos cargar tu ruta: ${error}`}</Typography>
      ) : null}

      <Pressable
        onPress={avisarCuidadora}
        accessibilityRole="button"
        accessibilityLabel="Avísale a mamá que vas por esta ruta"
        style={({ pressed }) => [styles.botonSuave, pressed && styles.presionado]}
      >
        <MapPin size={18} color={FIGMA.textoFuerte} style={styles.iconoBoton} />
        <Typography variant="h3" color={FIGMA.textoFuerte} align="center" style={styles.textoBotonSuave}>
          {avisoEnviado ? 'Aviso enviado a mamá ✓' : 'Avísale a mamá'}
        </Typography>
      </Pressable>

      <Pressable
        onPress={() => setStealthVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Activar Modo Silencioso"
        style={({ pressed }) => [styles.botonPrincipal, pressed && styles.presionado]}
      >
        <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="degradadoModoSilencioso" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={FIGMA.degradadoInicio} />
              <Stop offset="1" stopColor={FIGMA.degradadoFin} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#degradadoModoSilencioso)" />
        </Svg>
        <Typography variant="h3" color={colors.white} align="center" style={styles.textoBotonPrincipal}>Modo Silencioso</Typography>
      </Pressable>

      <View style={styles.accesos}>
        <BotonClaro etiqueta="Configurar mis zonas" onPress={() => router.push('/(carrier)/geofences')} estilo={styles.acceso}>
          <MapPin size={16} color={colors.primaryTeal} />
          <TextoFigma talla={14} fuerte color={colors.primaryTeal}>Mis zonas</TextoFigma>
        </BotonClaro>
        <BotonClaro etiqueta="Ver estado de mi pulsera" onPress={() => router.push('/(carrier)/hardware')} estilo={styles.acceso}>
          <Watch size={16} color={colors.primaryTeal} />
          <TextoFigma talla={14} fuerte color={colors.primaryTeal}>Mi pulsera</TextoFigma>
        </BotonClaro>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  raiz: { width: '100%', maxWidth: 430, alignSelf: 'center', gap: 14 },
  encabezado: { gap: 10 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  identidad: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FIGMA.identidad,
  },
  textoTitulo: { fontSize: 30, lineHeight: 34, fontWeight: '700', flexShrink: 1 },
  pildoraRol: {
    alignSelf: 'flex-start',
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 14,
    justifyContent: 'center',
    backgroundColor: FIGMA.pildoraRol,
  },
  textoRol: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: FIGMA.ambarFondo,
  },
  textoAviso: { flex: 1 },
  botonSuave: {
    height: 60,
    borderRadius: 24,
    justifyContent: 'center',
    backgroundColor: FIGMA.botonSuave,
  },
  iconoBoton: { position: 'absolute', left: 16 },
  textoBotonSuave: { fontSize: 17, lineHeight: 22 },
  botonPrincipal: {
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center',
    shadowColor: '#115E59',
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  textoBotonPrincipal: { fontSize: 16, lineHeight: 20 },
  accesos: { flexDirection: 'row', gap: 10 },
  acceso: { flex: 1, flexDirection: 'row', gap: 8 },
  presionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
