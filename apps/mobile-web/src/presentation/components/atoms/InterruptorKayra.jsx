import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

/**
 * Interruptor de Figma (05 · Tu privacidad): pista verde #0F766E de 47×26 y perilla blanca de 20.
 * Apagado: pista gris #CFDDD8 y perilla a la izquierda.
 * @param {{valor: boolean, onCambio?: (nuevo: boolean) => void, etiqueta: string, bloqueado?: boolean}} props
 *   bloqueado: se muestra encendido y no se puede cambiar (aviso informativo).
 */
export const InterruptorKayra = ({ valor, onCambio, etiqueta, bloqueado = false }) => (
  <Pressable
    onPress={() => !bloqueado && onCambio?.(!valor)}
    disabled={bloqueado}
    accessibilityRole="switch"
    accessibilityLabel={etiqueta}
    accessibilityState={{ checked: valor, disabled: bloqueado }}
    hitSlop={8}
    style={styles.zona}
  >
    <View style={[styles.pista, !valor && styles.pistaApagada]}>
      <View style={[styles.perilla, valor ? styles.perillaActiva : styles.perillaInactiva]} />
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  zona: {
    width: 58,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pista: {
    width: 47,
    height: 26,
    borderRadius: 15,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
  },
  pistaApagada: {
    backgroundColor: '#CFDDD8',
  },
  perilla: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  perillaActiva: {
    marginLeft: 23,
  },
  perillaInactiva: {
    marginLeft: 4,
  },
});
