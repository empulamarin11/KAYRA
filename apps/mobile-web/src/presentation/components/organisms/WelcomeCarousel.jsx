import React, { useCallback, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
import { useEscalaFigma } from '../atoms/MarcoFigma.jsx';

/**
 * Colores exactos del "Mazo de bienvenida" en Figma (01 · Bienvenida KAYRA).
 */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  bordeTarjeta: 'rgba(15, 118, 110, 0.08)',
  sombraTarjeta: '#0F766E',
  tarjetaCalma: '#FFFFF9',
  tarjetaSendero: '#F9FFFA',
});

/**
 * Diapositivas de los marcos Figma 01 · Bienvenida, 01B · Sendero seguro y 01C · Tu bienestar.
 * Las ilustraciones se exportaron de Figma a assets/onboarding (2x). fondoImagen = color base de la ilustración.
 */
export const DIAPOSITIVAS_BIENVENIDA = Object.freeze([
  Object.freeze({
    id: 'vinculo-familiar',
    imagen: require('../../../../assets/onboarding/bienvenida-1.png'),
    fondoImagen: '#F9E8D8',
    colorTarjeta: '#FFFDF8',
    titulo: 'Tu red de calma y cuidado, siempre cerca',
    descripcion: 'Envía abrazos, voz o video a quien más quieres en un toque',
  }),
  Object.freeze({
    id: 'sendero-seguro',
    imagen: require('../../../../assets/onboarding/bienvenida-2.png'),
    fondoImagen: '#DDEFE4',
    colorTarjeta: '#F9FFFA',
    titulo: 'Protección continua, incluso sin señal',
    descripcion: 'Ubicación en tiempo real y respaldo inteligente en cada camino',
  }),
  Object.freeze({
    id: 'tu-bienestar',
    imagen: require('../../../../assets/onboarding/bienvenida-3.png'),
    fondoImagen: '#E2ECE5',
    colorTarjeta: '#FFFFF9',
    titulo: 'Tu bienestar convertido en calma',
    descripcion: 'Respira, gana puntos y desbloquea recompensas cada semana',
  }),
]);

/** Ancho de la tarjeta en Figma (sobre un teléfono de 390). En pantallas grandes no crece más. */
const ANCHO_TARJETA_FIGMA = 342;
/** Espacio vertical del mazo (deja ver las tarjetas giradas) y de cada página. */
const ESPACIO_MAZO = spacing.lg;
const ESPACIO_PAGINA = spacing.xs;
/** Margen de la plantilla (AuthOnboardingTemplate usa spacing.lg a cada lado). */
// Márgenes laterales de la plantilla: 20 + 20 en el teléfono (Figma) y spacing.lg en tablet/escritorio.
const MARGEN_TELEFONO = 40;
const MARGEN_PLANTILLA = spacing.lg * 2;

const BotonFlecha = ({ direccion, deshabilitado, onPress }) => {
  const Icono = direccion === 'anterior' ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={direccion === 'anterior' ? 'Tarjeta anterior' : 'Tarjeta siguiente'}
      style={({ pressed }) => [styles.flecha, deshabilitado && styles.flechaDeshabilitada, pressed && styles.flechaPresionada]}
    >
      <Icono size={26} color={colors.primaryTeal} strokeWidth={2.6} />
    </Pressable>
  );
};

/**
 * Carrusel de bienvenida: mazo de 3 tarjetas (2 giradas detrás), deslizable, con flechas ‹ ›,
 * contador "1 de 3" y pista "Desliza para explorar". Solo presentación: no conoce casos de uso.
 * @param {{diapositivas?: ReadonlyArray<object>, onCambio?: (indice: number) => void}} props
 */
export const WelcomeCarousel = ({ diapositivas = DIAPOSITIVAS_BIENVENIDA, onCambio }) => {
  const [indice, setIndice] = useState(0);
  const [altoTarjeta, setAltoTarjeta] = useState(0);
  const desplazamiento = useRef(null);
  // Dentro de MarcoFigma la pantalla mide 390 de ancho aunque el teléfono sea más grande o más chico.
  const { width: anchoReal } = useWindowDimensions();
  const anchoVentana = anchoReal / useEscalaFigma();
  const margen = getViewportFormat(anchoReal) === '9:16' ? MARGEN_TELEFONO : MARGEN_PLANTILLA;

  // Medidas fijas en números (Android no respeta bien % dentro de un ScrollView horizontal).
  const anchoPagina = Math.min(anchoVentana - margen, 520);
  const anchoTarjeta = Math.min(anchoPagina - spacing.sm * 2, ANCHO_TARJETA_FIGMA + 40);
  const anchoImagen = anchoTarjeta - 20; // 10 px de borde interno a cada lado, como en Figma
  const altoImagen = Math.round((anchoImagen * 195) / 320);

  const posicionTrasera = {
    width: anchoTarjeta,
    height: altoTarjeta,
    left: (anchoPagina - anchoTarjeta) / 2,
    top: ESPACIO_MAZO + ESPACIO_PAGINA,
  };

  const irA = useCallback((nuevo) => {
    const destino = Math.max(0, Math.min(diapositivas.length - 1, nuevo));
    desplazamiento.current?.scrollTo({ x: destino * anchoPagina, animated: true });
    setIndice(destino);
    onCambio?.(destino);
  }, [anchoPagina, diapositivas.length, onCambio]);

  const alTerminarDeslizar = useCallback((evento) => {
    const nuevo = Math.round(evento.nativeEvent.contentOffset.x / anchoPagina);
    if (nuevo !== indice) {
      setIndice(nuevo);
      onCambio?.(nuevo);
    }
  }, [anchoPagina, indice, onCambio]);

  return (
    <View style={styles.raiz}>
      <View style={[styles.mazo, { width: anchoPagina }]}>
        {/* Tarjetas traseras: mismo tamaño que la frontal, desplazadas y giradas como en Figma
            (Un momento de calma: +10 px, -5.8°; Sendero seguro: -11 px / +21 px, +5.4°). */}
        {altoTarjeta > 0 ? (
          <>
            <View pointerEvents="none" style={[styles.trasera, posicionTrasera, { backgroundColor: FIGMA.tarjetaCalma, transform: [{ translateX: 10 }, { translateY: 2 }, { rotate: '-5.8deg' }] }]} />
            <View pointerEvents="none" style={[styles.trasera, posicionTrasera, { backgroundColor: FIGMA.tarjetaSendero, transform: [{ translateX: -11 }, { translateY: 21 }, { rotate: '5.4deg' }] }]} />
          </>
        ) : null}

        <ScrollView
          ref={desplazamiento}
          style={{ width: anchoPagina }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={alTerminarDeslizar}
          scrollEventThrottle={16}
          accessibilityLabel="Carrusel de bienvenida"
        >
          {diapositivas.map((diapositiva) => (
            <View key={diapositiva.id} style={[styles.pagina, { width: anchoPagina }]}>
              <View
                style={[styles.tarjeta, { width: anchoTarjeta, minHeight: altoTarjeta || undefined, backgroundColor: diapositiva.colorTarjeta }]}
                onLayout={(e) => {
                  const alto = Math.round(e.nativeEvent.layout.height);
                  if (alto > altoTarjeta) setAltoTarjeta(alto);
                }}
              >
                <View style={[styles.marcoImagen, { width: anchoImagen, height: altoImagen, backgroundColor: diapositiva.fondoImagen }]}>
                  <Image source={diapositiva.imagen} style={{ width: anchoImagen, height: altoImagen }} resizeMode="cover" accessibilityIgnoresInvertColors />
                </View>
                <View style={styles.textos}>
                  <Typography variant="h1" color={FIGMA.textoFuerte} style={styles.titulo}>
                    {diapositiva.titulo}
                  </Typography>
                  <Typography variant="body" color={FIGMA.textoSuave} style={styles.descripcion}>
                    {diapositiva.descripcion}
                  </Typography>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.controles}>
        <BotonFlecha direccion="anterior" deshabilitado={indice === 0} onPress={() => irA(indice - 1)} />
        <Typography variant="bodyBold" color={colors.primaryTeal} align="center" style={styles.contador} numberOfLines={1}>
          {`${indice + 1} de ${diapositivas.length}`}
        </Typography>
        <BotonFlecha direccion="siguiente" deshabilitado={indice === diapositivas.length - 1} onPress={() => irA(indice + 1)} />
      </View>
      <Typography variant="caption" color={FIGMA.textoSuave} align="center" style={styles.pista}>
        Desliza para explorar
      </Typography>
    </View>
  );
};

const sombraTarjeta = {
  shadowColor: FIGMA.sombraTarjeta,
  shadowOpacity: 0.14,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 12 },
  elevation: 6,
};

const styles = StyleSheet.create({
  raiz: {
    alignItems: 'center',
    gap: spacing.md,
  },
  mazo: {
    paddingTop: ESPACIO_MAZO,
    paddingBottom: ESPACIO_MAZO + 21,
  },
  trasera: {
    position: 'absolute',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: FIGMA.bordeTarjeta,
    ...sombraTarjeta,
  },
  pagina: {
    alignItems: 'center',
    paddingVertical: ESPACIO_PAGINA,
  },
  tarjeta: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: FIGMA.bordeTarjeta,
    padding: 10,
    paddingBottom: spacing.xl,
    ...sombraTarjeta,
  },
  marcoImagen: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  textos: {
    paddingHorizontal: 11,
    paddingTop: 15,
    gap: spacing.md,
  },
  titulo: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
  },
  descripcion: {
    fontSize: 16,
    lineHeight: 23,
  },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  flecha: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF', // Figma 01: flechas blancas (no depende de los tokens globales)
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: FIGMA.sombraTarjeta,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  flechaDeshabilitada: {
    // En Figma las flechas no se apagan; solo dejan de responder en los extremos.
    opacity: 1,
  },
  flechaPresionada: {
    transform: [{ scale: 0.94 }],
  },
  contador: {
    minWidth: 68,
    fontSize: 14,
    lineHeight: 20,
  },
  pista: {
    fontSize: 13,
    lineHeight: 17,
  },
});
