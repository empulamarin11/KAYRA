import React, { useCallback, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';

/**
 * Diapositivas de los marcos Figma 01 · Bienvenida, 01B · Sendero seguro y 01C · Tu bienestar.
 * Las ilustraciones se exportaron de Figma a assets/onboarding (2x).
 */
export const DIAPOSITIVAS_BIENVENIDA = Object.freeze([
  Object.freeze({
    id: 'vinculo-familiar',
    imagen: require('../../../../assets/onboarding/bienvenida-1.png'),
    titulo: 'Tu red de calma y cuidado, siempre cerca',
    descripcion: 'Envía abrazos, voz o video a quien más quieres en un toque',
  }),
  Object.freeze({
    id: 'sendero-seguro',
    imagen: require('../../../../assets/onboarding/bienvenida-2.png'),
    titulo: 'Protección continua, incluso sin señal',
    descripcion: 'Ubicación en tiempo real y respaldo inteligente en cada camino',
  }),
  Object.freeze({
    id: 'tu-bienestar',
    imagen: require('../../../../assets/onboarding/bienvenida-3.png'),
    titulo: 'Tu bienestar convertido en calma',
    descripcion: 'Respira, gana puntos y desbloquea recompensas cada semana',
  }),
]);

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
      <Icono size={20} color={colors.primaryTeal} />
    </Pressable>
  );
};

/**
 * Carrusel de bienvenida: tarjetas deslizables con ilustración, título y descripción,
 * flechas ‹ › y contador "1 de 3". Solo presentación: no conoce casos de uso.
 * @param {{diapositivas?: ReadonlyArray<object>, onCambio?: (indice: number) => void}} props
 */
export const WelcomeCarousel = ({ diapositivas = DIAPOSITIVAS_BIENVENIDA, onCambio }) => {
  const [indice, setIndice] = useState(0);
  const [ancho, setAncho] = useState(0);
  const desplazamiento = useRef(null);

  const irA = useCallback((nuevo) => {
    const destino = Math.max(0, Math.min(diapositivas.length - 1, nuevo));
    desplazamiento.current?.scrollTo({ x: destino * ancho, animated: true });
    setIndice(destino);
    onCambio?.(destino);
  }, [ancho, diapositivas.length, onCambio]);

  const alTerminarDeslizar = useCallback((evento) => {
    if (!ancho) return;
    const nuevo = Math.round(evento.nativeEvent.contentOffset.x / ancho);
    if (nuevo !== indice) {
      setIndice(nuevo);
      onCambio?.(nuevo);
    }
  }, [ancho, indice, onCambio]);

  return (
    <View style={styles.raiz}>
      {/* Mazo: dos tarjetas traseras dan el efecto apilado del diseño. */}
      <View style={styles.mazo} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        <View style={[styles.tarjetaTrasera, styles.trasera2]} />
        <View style={[styles.tarjetaTrasera, styles.trasera1]} />
        <ScrollView
          ref={desplazamiento}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={alTerminarDeslizar}
          scrollEventThrottle={16}
          accessibilityLabel="Carrusel de bienvenida"
        >
          {diapositivas.map((diapositiva) => (
            <View key={diapositiva.id} style={[styles.pagina, { width: ancho || undefined }]}>
              <View style={styles.tarjeta}>
                <Image source={diapositiva.imagen} style={styles.ilustracion} resizeMode="cover" accessibilityIgnoresInvertColors />
                <Typography variant="h1" color={colors.nightSlate} style={styles.titulo}>
                  {diapositiva.titulo}
                </Typography>
                <Typography variant="body" color={colors.mutedText}>
                  {diapositiva.descripcion}
                </Typography>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.controles}>
        <BotonFlecha direccion="anterior" deshabilitado={indice === 0} onPress={() => irA(indice - 1)} />
        <View style={styles.contador}>
          <Typography variant="bodyBold" color={colors.nightSlate}>
            {`${indice + 1} de ${diapositivas.length}`}
          </Typography>
        </View>
        <BotonFlecha direccion="siguiente" deshabilitado={indice === diapositivas.length - 1} onPress={() => irA(indice + 1)} />
      </View>
      <Typography variant="caption" color={colors.mutedText} align="center">
        Desliza para explorar
      </Typography>
    </View>
  );
};

const sombra = {
  shadowColor: colors.nightSlate,
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 4,
};

const styles = StyleSheet.create({
  raiz: {
    gap: spacing.md,
  },
  mazo: {
    paddingTop: spacing.md,
  },
  tarjetaTrasera: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: 0,
    bottom: spacing.md,
    borderRadius: radii.feature,
    backgroundColor: colors.mintTint,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  trasera1: {
    top: spacing.xs,
    left: spacing.sm,
    right: spacing.sm,
    transform: [{ rotate: '2deg' }],
  },
  trasera2: {
    transform: [{ rotate: '-3deg' }],
    opacity: 0.7,
  },
  pagina: {
    paddingHorizontal: spacing.xs,
  },
  tarjeta: {
    backgroundColor: colors.surface,
    borderRadius: radii.feature,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
    ...sombra,
  },
  ilustracion: {
    width: '100%',
    aspectRatio: 320 / 195,
    borderRadius: radii.card,
    marginBottom: spacing.sm,
  },
  titulo: {
    paddingHorizontal: spacing.xs,
  },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  flecha: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
  flechaDeshabilitada: {
    opacity: 0.4,
  },
  flechaPresionada: {
    transform: [{ scale: 0.94 }],
  },
  contador: {
    minWidth: 72,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    ...sombra,
  },
});