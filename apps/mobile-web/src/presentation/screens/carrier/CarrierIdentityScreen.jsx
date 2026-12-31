import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { TEMA_VISUAL_POR_DEFECTO } from '../../../domain/identity/valueObjects.js';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { getViewportFormat } from '../../../infrastructure/theme/tokens.js';
import { MarcoFigma, useBordesFigma } from '../../components/atoms/MarcoFigma.jsx';
import { AlertBanner } from '../../components/molecules/AlertBanner.jsx';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { InterruptorKayra } from '../../components/atoms/InterruptorKayra.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { TramaOndas } from '../../components/atoms/TramaOndas.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { FondoTemaPersonal } from '../../components/organisms/FondoTemaPersonal.jsx';
import { SelectorTemaFondo } from '../../components/organisms/SelectorTemaFondo.jsx';
import { useAvisoNuevo } from '../../hooks/useAvisoNuevo.js';
import { useIdentity } from '../../hooks/useIdentity.js';

/** Colores exactos de Figma (A4 · Mi ID y privacidad). */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjetaId: '#E8F3EC',
  tarjeta: '#FFFCF5',
  pildora: '#E6F2EE',
  logoFondo: '#F8FAFC',
});

const sombraTarjeta = {
  shadowColor: '#0F766E',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 12 },
  elevation: 3,
};

/** Botón rojo con degradado "Llamar al 911" (#E11D48 → #9F1239). */
const BotonEmergencia = ({ onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Llamar al 911"
    style={({ pressed }) => [styles.botonEmergencia, pressed && styles.presionado]}
  >
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="degradadoEmergencia" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E11D48" />
          <Stop offset="1" stopColor="#9F1239" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#degradadoEmergencia)" />
    </Svg>
    <Typography variant="bodyBold" color="#FFFFFF" align="center" style={styles.texto16}>Llamar al 911</Typography>
  </Pressable>
);

const FilaPermiso = ({ etiqueta, valor, onCambio }) => (
  <View style={styles.filaPermiso}>
    <Typography variant="body" color={FIGMA.textoSuave} style={styles.textoPermiso}>{etiqueta}</Typography>
    <InterruptorKayra valor={valor} onCambio={onCambio} etiqueta={etiqueta} />
  </View>
);

/**
 * Pantalla A4 · Mi ID y privacidad (Portadora) según Figma, con sus variantes de tema
 * (Calma Andina, Atardecer Cálido, Bosque Sereno, Cielo Estelar).
 * - El tema se lee y guarda con el caso de uso CambiarTemaVisual (useIdentity), que guarda una copia
 *   local cuando el servidor no responde.
 * - Los permisos se cambian con updateConsent del store para que el resto de la app los vea al instante.
 */
export const CarrierIdentityScreen = () => {
  const carrier = useKayraStore((s) => s.snapshot.carrier);
  const caregiver = useKayraStore((s) => s.snapshot.caregiver);
  const consent = useKayraStore((s) => s.snapshot.consent);
  const updateConsent = useKayraStore((s) => s.updateConsent);
  const setBanner = useKayraStore((s) => s.setBanner);
  const switchRoleView = useKayraStore((s) => s.switchRoleView);
  const router = useRouter();
  const { width } = useWindowDimensions();
  // En el teléfono la pantalla dibuja su propio encabezado y fondo dentro del marco de Figma (390 de ancho).
  const esTelefono = getViewportFormat(width) === '9:16';
  const { top } = useBordesFigma();
  const banner = useAvisoNuevo();
  const [altoVisible, setAltoVisible] = useState(0);
  const { tema, temasDisponibles, cargarTema, cambiarTema } = useIdentity();
  // El fondo cambia al instante al tocar un tema; el guardado sigue en segundo plano.
  const [temaElegido, setTemaElegido] = useState(null);

  const miId = carrier.unique_id;
  const temaActivo = temaElegido || tema || TEMA_VISUAL_POR_DEFECTO;

  useEffect(() => {
    if (miId) cargarTema(miId);
  }, [miId, cargarTema]);

  const copiarId = async () => {
    await Clipboard.setStringAsync(miId);
    setBanner({
      id: `copiar-${Date.now()}`,
      tone: 'teal',
      title: 'ID copiado',
      message: `Comparte ${miId} solo con tus familiares de confianza.`,
    });
  };

  const elegirTema = (nuevo) => {
    setTemaElegido(nuevo);
    cambiarTema(miId, nuevo);
  };

  const cambiarVistaRol = async () => {
    await switchRoleView('caregiver');
    router.replace('/(caregiver)');
  };

  const contenido = (
    <View style={styles.raiz}>
      <View style={[styles.trama, esTelefono && styles.tramaTelefono]} pointerEvents="none">
        <TramaOndas />
      </View>

      <View style={styles.encabezado}>
        <View style={styles.marca}>
          <View style={styles.logo}>
            <KayraLogo size={34} />
          </View>
          <View style={styles.flex}>
            <Typography variant="h1" color={FIGMA.textoSuave} style={styles.titulo}>Mi ID y privacidad</Typography>
            <Typography variant="micro" color={FIGMA.textoSuave} style={styles.texto11}>{`Tu código · ${miId}`}</Typography>
          </View>
        </View>
        <Pressable onPress={cambiarVistaRol} accessibilityRole="button" accessibilityLabel="Cambiar vista de rol" style={styles.pildora}>
          <Typography variant="micro" color={FIGMA.verde} align="center" style={styles.texto11}>Cambiar vista de rol ⇄</Typography>
        </Pressable>
      </View>

      <View style={[styles.tarjeta, styles.tarjetaId]}>
        <Typography variant="micro" color={FIGMA.verde} style={styles.texto11}>ID de pulsera</Typography>
        <Typography variant="display" color={FIGMA.textoFuerte} style={styles.idGrande}>{miId}</Typography>
        <Typography variant="body" color={FIGMA.verde} style={styles.texto16}>
          {`Vinculado con ${caregiver.full_name} (${caregiver.unique_id})`}
        </Typography>
        <BotonClaro etiqueta="Copiar ID para familiar" onPress={copiarId} estilo={styles.botonCopiar}>
          <Typography variant="bodyBold" color={FIGMA.verde} style={styles.texto16}>Copiar ID para familiar</Typography>
        </BotonClaro>
      </View>

      <View style={styles.tarjeta}>
        <Typography variant="micro" color={FIGMA.verde} style={styles.texto11}>Tu privacidad</Typography>
        <FilaPermiso
          etiqueta="Compartir ubicación en ruta"
          valor={consent.share_realtime_location}
          onCambio={(valor) => updateConsent({ share_realtime_location: valor })}
        />
        <FilaPermiso
          etiqueta="Compartir estado emocional"
          valor={consent.share_biometrics_and_kawsay}
          onCambio={(valor) => updateConsent({ share_biometrics_and_kawsay: valor })}
        />
        <Typography variant="micro" color={FIGMA.textoSuave} style={styles.texto11}>Revocable en cualquier momento.</Typography>
      </View>

      <SelectorTemaFondo
        temas={temasDisponibles}
        activo={temaActivo}
        onElegir={elegirTema}
      />

      <View style={styles.tarjeta}>
        <Typography variant="micro" color={FIGMA.textoSuave} style={styles.texto11}>Si necesitas ayuda urgente</Typography>
        <BotonEmergencia onPress={kayraUseCases.callEcu911} />
      </View>
    </View>
  );

  if (!esTelefono) {
    return (
      <View>
        <FondoTemaPersonal tema={temaActivo} estilo={styles.fondo} />
        {contenido}
      </View>
    );
  }

  return (
    <MarcoFigma>
      <View style={styles.pantalla}>
        <FondoTemaPersonal tema={temaActivo} />
        <ScrollView onLayout={({ nativeEvent }) => setAltoVisible(nativeEvent.layout.height)} showsVerticalScrollIndicator={false}>
          <View style={[styles.vista, { minHeight: altoVisible, paddingTop: top + 4 }]}>
            {banner ? (
              <View style={styles.banner}>
                <AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)} />
              </View>
            ) : null}
            {contenido}
          </View>
        </ScrollView>
      </View>
    </MarcoFigma>
  );
};

const styles = StyleSheet.create({
  raiz: {
    gap: 10,
  },
  fondo: {
    top: -16,
    left: -16,
    right: -16,
    bottom: -32,
  },
  trama: {
    position: 'absolute',
    top: 0,
    right: -13,
  },
  // Figma: trama en x 255 de un marco de 390 → 17 del borde derecho (la vista ya tiene 20 de margen).
  tramaTelefono: {
    right: -3,
    top: -4,
  },
  pantalla: {
    flex: 1,
  },
  vista: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  banner: {
    marginBottom: 10,
  },
  flex: {
    flex: 1,
  },
  encabezado: {
    gap: 10,
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: FIGMA.logoFondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontSize: 27,
    lineHeight: 31,
    fontWeight: '700',
  },
  pildora: {
    alignSelf: 'flex-start',
    height: 28,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: FIGMA.pildora,
    justifyContent: 'center',
  },
  tarjeta: {
    backgroundColor: FIGMA.tarjeta,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 6,
    ...sombraTarjeta,
  },
  tarjetaId: {
    backgroundColor: FIGMA.tarjetaId,
  },
  idGrande: {
    fontSize: 31,
    lineHeight: 35,
    fontWeight: '700',
  },
  botonCopiar: {
    minHeight: 44,
    marginTop: 6,
    marginHorizontal: -4,
  },
  filaPermiso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoPermiso: {
    flex: 1,
    fontSize: 16,
    lineHeight: 20,
  },
  texto11: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
  texto16: {
    fontSize: 16,
    lineHeight: 20,
  },
  botonEmergencia: {
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginHorizontal: -4,
    shadowColor: '#9F1239',
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  presionado: {
    opacity: 0.85,
  },
});
