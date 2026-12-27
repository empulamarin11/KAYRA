import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

/**
 * Botón verde claro de las pantallas de acceso en Figma (#E8F3EC, borde verde suave, radio 16).
 * Ej.: botón "‹" de volver, "Probar vibración", accesos rápidos demo, opciones de rol.
 * @param {{children: React.ReactNode, onPress?: Function, etiqueta: string, deshabilitado?: boolean, activo?: boolean, estilo?: object}} props
 *   activo: true pinta el fondo verde claro (opción elegida); false usa el gris de los campos (#F2F7F6).
 */
export const BotonClaro = ({ children, onPress, etiqueta, deshabilitado = false, activo = true, estilo }) => (
  <Pressable
    onPress={onPress}
    disabled={deshabilitado}
    accessibilityRole="button"
    accessibilityLabel={etiqueta}
    accessibilityState={{ disabled: deshabilitado, selected: activo }}
    style={({ pressed }) => [styles.boton, !activo && styles.inactivo, estilo, deshabilitado && styles.atenuado, pressed && styles.presionado]}
  >
    {children}
  </Pressable>
);

const styles = StyleSheet.create({
  boton: {
    minHeight: 52,
    backgroundColor: '#E8F3EC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactivo: {
    backgroundColor: '#F2F7F6',
  },
  atenuado: {
    opacity: 0.6,
  },
  presionado: {
    opacity: 0.85,
  },
});
