import React from 'react';
import Svg, { Path } from 'react-native-svg';

const LINEAS = 14;
const PASO = 3;

/** Cada línea suma dos ondas; la siguiente línea es la misma, un poco desplazada. */
const alturaOnda = (x, linea) => 6.4 + linea * 8.143
  + 3.37 * Math.sin(0.1597 * x + 0.4805 * linea + 0.1405)
  + 1.32 * Math.sin(0.4259 * x - 0.2704 * linea + 1.9475);

/**
 * "Trama · ondas entretejidas" de Figma: líneas onduladas muy suaves que decoran
 * la esquina superior derecha de las pantallas de acceso (02–05).
 * Se dibuja con SVG para que se vea nítida en cualquier pantalla.
 * @param {{ancho?: number, alto?: number, color?: string, opacidad?: number}} props
 */
export const TramaOndas = ({ ancho = 118, alto = 120, color = '#0F766E', opacidad = 0.075 }) => {
  const ondas = Array.from({ length: LINEAS }, (_, linea) => {
    const puntos = [];
    for (let x = 0; x <= ancho; x += PASO) puntos.push(`${x} ${alturaOnda(x, linea).toFixed(1)}`);
    return `M${puntos.join('L')}`;
  });
  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} pointerEvents="none">
      {ondas.map((d, indice) => (
        <Path key={indice} d={d} stroke={color} strokeOpacity={opacidad} strokeWidth={1} strokeLinejoin="round" fill="none" />
      ))}
    </Svg>
  );
};
