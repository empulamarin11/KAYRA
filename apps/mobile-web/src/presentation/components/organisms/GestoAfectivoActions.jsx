import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { GESTO } from '../../../domain/communication/gestosHapticos.js';
import { Typography } from '../atoms/Typography.jsx';

/** Ilustraciones exportadas del Figma B1 · Enviar cariño (capas 16:51 y 16:53, PNG 3x). */
const ILUSTRACION = Object.freeze({
  abrazo: require('../../../../assets/gestos/abrazo.png'),
  beso: require('../../../../assets/gestos/beso.png'),
});

/** Colores y medidas del bloque "02 · Acompañar a distancia" (nodo 12:857). */
const FIGMA = Object.freeze({
  texto: '#163C36',
  abrazo: '#F9ECE5',
  beso: '#F8EADB',
  toque: '#0F766E',
});

const TarjetaGesto = ({ etiqueta, imagen, fondo, deshabilitado, onPress }) => (
  <Pressable
    onPress={onPress}
    disabled={deshabilitado}
    accessibilityRole="button"
    accessibilityLabel={`Enviar ${etiqueta.toLowerCase()}`}
    accessibilityState={{ disabled: deshabilitado }}
    style={({ pressed }) => [styles.tarjeta, { backgroundColor: fondo }, (pressed || deshabilitado) && styles.atenuado]}
  >
    <Image source={imagen} style={styles.ilustracion} resizeMode="contain" />
    <Typography variant="bodyBold" color={FIGMA.texto} align="center" style={styles.etiqueta}>{etiqueta}</Typography>
  </Pressable>
);

/**
 * Botones de gestos hápticos (Integrante 2) del Figma B1 · Enviar cariño: Abrazo, Beso y Toque de calma.
 * Es un organismo para que Dayana lo coloque en su pantalla B1. Sólo avisa qué gesto se eligió.
 * @param {{onEnviar: (gesto: string) => void, deshabilitado?: boolean}} props
 */
export const GestoAfectivoActions = ({ onEnviar, deshabilitado = false }) => (
  <View style={styles.bloque}>
    <View style={styles.fila}>
      <TarjetaGesto etiqueta="Abrazo" imagen={ILUSTRACION.abrazo} fondo={FIGMA.abrazo} deshabilitado={deshabilitado} onPress={() => onEnviar(GESTO.ABRAZO)} />
      <TarjetaGesto etiqueta="Beso" imagen={ILUSTRACION.beso} fondo={FIGMA.beso} deshabilitado={deshabilitado} onPress={() => onEnviar(GESTO.BESO)} />
    </View>
    <Pressable
      onPress={() => onEnviar(GESTO.TOQUE_CALMA)}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel="Enviar toque de calma"
      accessibilityState={{ disabled: deshabilitado }}
      style={({ pressed }) => [styles.toque, (pressed || deshabilitado) && styles.atenuado]}
    >
      <Typography variant="bodyBold" color="#FFFFFF" align="center" style={styles.textoToque}>♡  Toque de calma</Typography>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  bloque: { width: '100%', gap: 14 },
  fila: { flexDirection: 'row', gap: 12 },
  tarjeta: { flex: 1, height: 98, borderRadius: 24, alignItems: 'center', paddingTop: 7 },
  ilustracion: { width: 52, height: 52 },
  etiqueta: { marginTop: 7, fontSize: 15, lineHeight: 20 },
  textoToque: { fontSize: 15, lineHeight: 20 },
  toque: { height: 56, borderRadius: 16, justifyContent: 'center', backgroundColor: FIGMA.toque },
  atenuado: { opacity: 0.6 },
});
