import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { IconoFlecha } from './IconosFigma.jsx';
import { Typography } from './Typography.jsx';

/**
 * Botón principal de las pantallas de acceso en Figma: degradado #0F766E → #115E59,
 * alto 60, radio 16 y sombra verde. Ej.: "Comenzar ahora", "Ingresar a mi círculo →".
 * @param {{etiqueta: string, onPress: Function, conFlecha?: boolean, cargando?: boolean, deshabilitado?: boolean, idDegradado?: string, estilo?: object}} props
 */
export const BotonDegradado = ({ etiqueta, onPress, conFlecha = false, cargando = false, deshabilitado = false, idDegradado = 'botonDegradado', estilo }) => (
  <Pressable
    onPress={onPress}
    disabled={deshabilitado || cargando}
    accessibilityRole="button"
    accessibilityLabel={etiqueta}
    accessibilityState={{ disabled: deshabilitado || cargando, busy: cargando }}
    style={({ pressed }) => [styles.boton, (deshabilitado && !cargando) && styles.deshabilitado, pressed && styles.presionado, estilo]}
  >
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={idDegradado} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#0F766E" />
          <Stop offset="1" stopColor="#115E59" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${idDegradado})`} />
    </Svg>
    {cargando ? (
      <ActivityIndicator color={colors.white} />
    ) : (
      <View style={styles.contenido}>
        <Typography variant="bodyBold" color={colors.white} align="center" style={styles.texto}>{etiqueta}</Typography>
        {conFlecha ? <IconoFlecha color={colors.white} /> : null}
      </View>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  boton: {
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#115E59',
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18.5,
  },
  texto: {
    fontSize: 16,
    lineHeight: 20,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: 'normal',
  },
  deshabilitado: {
    opacity: 0.6,
  },
  presionado: {
    opacity: 0.88,
  },
});
