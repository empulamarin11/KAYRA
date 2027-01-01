import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LocateFixed, MapPin, Watch, WifiOff } from 'lucide-react-native';
import { colors, getViewportFormat } from '../../../infrastructure/theme/tokens.js';
import { geocercaParaRuta } from '../../../infrastructure/api/safetyApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { IconoCambio, IconoPunto } from '../../components/atoms/IconosFigma.jsx';
import { LogoAcceso } from '../../components/atoms/LogoAcceso.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { AlertBanner } from '../../components/molecules/AlertBanner.jsx';
import { AvisoRetornoAsistente } from '../../components/molecules/AvisoRetornoAsistente.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { FondoCurvas } from '../../components/organisms/FondoCurvas.jsx';
import { RutaSeguraMap } from '../../components/organisms/RutaSeguraMap.jsx';
import { MarcoFigma, useBordesFigma } from '../../components/atoms/MarcoFigma.jsx';
import { useAvisoNuevo } from '../../hooks/useAvisoNuevo.js';
import { useGeofences } from '../../hooks/useGeofences.js';
import { usePortadoraActiva } from '../../hooks/usePortadoraActiva.js';
import { useRetornoAsistente } from '../../hooks/useRetornoAsistente.js';
import { useRutaSegura } from '../../hooks/useRutaSegura.js';
import { useGpsTelefono } from '../../hooks/useGpsTelefono.js';

/** Colores y medidas del Figma A2 · Mi ruta segura (nodo 1:1807). */
const FIGMA = Object.freeze({
  fondo: '#F3FCFA',
  textoFuerte: '#163C36',
  pildoraRol: '#E6F2EE',
  botonSuave: '#E5F2ED',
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
  const { width } = useWindowDimensions();
  const { top } = useBordesFigma();
  // En el teléfono esta pantalla dibuja su propio encabezado; en tablet y escritorio lo pone la plantilla.
  const esTelefono = getViewportFormat(width) === '9:16';
  const [altoVisible, setAltoVisible] = useState(0);
  const banner = useAvisoNuevo();
  const setBanner = useKayraStore((s) => s.setBanner);
  const { ruta: rutaConsultada, recorrido, error } = useRutaSegura();
  const gps = useGpsTelefono();
  const { portadoraId } = usePortadoraActiva();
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
  const retorno = useRetornoAsistente();
  const sinSenal = Boolean(ruta?.continuidad?.sinSenal);

  const avisarCuidadora = async () => {
    await sendCareRequest('accompany_route');
    setAvisoEnviado(true);
    retorno.programar('route');
  };

  const cambiarRol = async () => {
    await switchRoleView('caregiver');
    router.replace('/(caregiver)');
  };

  const contenido = (
    <>
      <View style={styles.titulo}>
        <LogoAcceso />
        <Typography color={FIGMA.textoFuerte} accessibilityRole="header" style={styles.textoTitulo}>Mi ruta segura</Typography>
      </View>
      <BotonClaro etiqueta="Cambiar vista de rol" onPress={cambiarRol} estilo={styles.pildoraRol}>
        <TextoFigma talla={11} alto={14} fuerte color={colors.primaryTeal}>Cambiar vista de rol</TextoFigma>
        <IconoCambio color={colors.primaryTeal} />
      </BotonClaro>

      {retorno.activo ? <AvisoRetornoAsistente onVolver={retorno.volver} /> : null}

      <RutaSeguraMap ruta={ruta} recorrido={recorrido} nombrePortadora={nombrePortadora} esDemostracion={sonDemo && !ruta?.enVivo} estilo={[styles.mapa, esTelefono && styles.mapaTelefono]} />

      {sinSenal ? (
        <View style={styles.aviso} accessibilityRole="alert">
          <WifiOff size={18} color={FIGMA.ambarTexto} />
          <TextoFigma talla={13} alto={18} color={FIGMA.ambarTexto} style={styles.textoAviso}>
            {`Tu pulsera perdió señal. ${nombreCuidadora} ve tu última ubicación conocida, no una posición en vivo.`}
          </TextoFigma>
        </View>
      ) : null}
      {error && !ruta ? (
        <TextoFigma talla={13} alto={18} color={colors.empathyCoral} style={styles.error}>{`No pudimos cargar tu ruta: ${error}`}</TextoFigma>
      ) : null}

      <Pressable
        onPress={avisarCuidadora}
        accessibilityRole="button"
        accessibilityLabel="Avísale a mamá que vas por esta ruta"
        style={({ pressed }) => [styles.botonSuave, pressed && styles.presionado]}
      >
        <View style={styles.iconoBoton}><IconoPunto color={FIGMA.textoFuerte} size={16} /></View>
        <TextoFigma talla={17} alto={22} fuerte color={FIGMA.textoFuerte} align="center">
          {avisoEnviado ? 'Aviso enviado a mamá ✓' : 'Avísale a mamá'}
        </TextoFigma>
      </Pressable>
      <BotonDegradado etiqueta="Modo Silencioso" onPress={() => setStealthVisible(true)} idDegradado="degradadoModoSilencioso" />
    </>
  );

  // No están en Figma: en el teléfono quedan debajo de la primera vista, al deslizar.
  const textoGps = {
    buscando: 'Buscando GPS del celular…',
    activo: gps.precisionMetros != null ? `GPS del celular en vivo · ±${Math.round(gps.precisionMetros)} m` : 'GPS del celular en vivo',
    sin_permiso: 'Permite la ubicación para usar el GPS',
    error: 'No se pudo leer el GPS · toca para reintentar',
  }[gps.fase] ?? 'Usar el GPS de mi celular';
  const accesos = (
    <View style={styles.bloqueAccesos}>
      <BotonClaro
        etiqueta={gps.activo ? 'Apagar el GPS del celular' : 'Usar el GPS de mi celular'}
        onPress={gps.alternar}
        estilo={[styles.acceso, styles.gps, gps.activo && styles.gpsActivo]}
      >
        <LocateFixed size={16} color={gps.activo ? colors.white : colors.primaryTeal} />
        <TextoFigma talla={14} fuerte color={gps.activo ? colors.white : colors.primaryTeal}>{textoGps}</TextoFigma>
      </BotonClaro>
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

  if (!esTelefono) return <View style={styles.columna}>{contenido}{accesos}</View>;
  return (
    <MarcoFigma>
      <ScrollView style={styles.pantalla} onLayout={({ nativeEvent }) => setAltoVisible(nativeEvent.layout.height)} showsVerticalScrollIndicator={false}>
        <View style={[styles.vista, { minHeight: altoVisible, paddingTop: top + 9 }]}>
          <FondoCurvas />
          {banner ? (
            <View style={styles.banner}>
              <AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)} />
            </View>
          ) : null}
          {contenido}
        </View>
        <View style={styles.masOpciones}>{accesos}</View>
      </ScrollView>
    </MarcoFigma>
  );
};

// Medidas tomadas del marco de Figma de 390 × 844.
const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: FIGMA.fondo },
  vista: { paddingHorizontal: 20, paddingBottom: 32 },
  columna: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  banner: { marginBottom: 12 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textoTitulo: { flexShrink: 1, fontSize: 30, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal', lineHeight: 36, marginTop: -12 },
  pildoraRol: { alignSelf: 'flex-start', minHeight: 28, height: 28, flexDirection: 'row', gap: 3, marginTop: 17, borderWidth: 0, borderRadius: 14, paddingHorizontal: 13, backgroundColor: FIGMA.pildoraRol },
  mapa: { marginTop: 15, marginBottom: 13 },
  // Ocupa lo que sobra: 420 de alto en el marco de Figma y más o menos en otros teléfonos.
  mapaTelefono: { aspectRatio: undefined, flexGrow: 1, flexBasis: 320 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13, padding: 12, borderRadius: 16, backgroundColor: FIGMA.ambarFondo },
  textoAviso: { flex: 1 },
  error: { marginBottom: 13 },
  botonSuave: { height: 60, marginBottom: 14, borderRadius: 28, justifyContent: 'center', paddingLeft: 20, backgroundColor: FIGMA.botonSuave },
  iconoBoton: { position: 'absolute', left: 13, top: 15 },
  bloqueAccesos: { marginTop: 14, gap: 10 },
  accesos: { flexDirection: 'row', gap: 10 },
  gps: { flex: 0, justifyContent: 'center' },
  gpsActivo: { backgroundColor: colors.primaryTeal },
  masOpciones: { paddingHorizontal: 20, paddingBottom: 24 },
  acceso: { flex: 1, flexDirection: 'row', gap: 8 },
  presionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
