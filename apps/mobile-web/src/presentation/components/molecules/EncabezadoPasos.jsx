import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonClaro } from '../atoms/BotonClaro.jsx';
import { IconoAtras } from '../atoms/IconosFigma.jsx';
import { Typography } from '../atoms/Typography.jsx';

/**
 * Encabezado del registro en Figma (03, 04, 04B, 05): botón "‹", "Configuración / Paso n/3"
 * y tres barras de progreso (verde #0F766E las hechas, #DCEAE6 las pendientes).
 * @param {{paso: number, total?: number, onVolver: Function}} props
 */
export const EncabezadoPasos = ({ paso, total = 3, onVolver }) => (
  <View style={styles.raiz}>
    <View style={styles.fila}>
      <BotonClaro etiqueta="Volver al paso anterior" onPress={onVolver} estilo={styles.botonAtras}>
        <IconoAtras color="#0F766E" />
      </BotonClaro>
      <Typography variant="micro" color="#0F766E" style={styles.migas}>
        {`Configuración  /  Paso ${paso}/${total}`}
      </Typography>
    </View>
    <View style={styles.progreso} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: paso }}>
      {Array.from({ length: total }, (_, indice) => (
        <View key={indice} style={[styles.barra, indice < paso && styles.barraHecha]} />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  raiz: {
    marginHorizontal: 4,
  },
  fila: {
    flexDirection: 'row',
    gap: 14,
  },
  botonAtras: {
    width: 44,
    height: 52,
    paddingTop: 2.5,
  },
  migas: {
    marginTop: 12,
    fontSize: 11,
    lineHeight: 14,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: 'normal',
  },
  progreso: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 6,
  },
  barra: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DCEAE6',
  },
  barraHecha: {
    backgroundColor: '#0F766E',
  },
});
