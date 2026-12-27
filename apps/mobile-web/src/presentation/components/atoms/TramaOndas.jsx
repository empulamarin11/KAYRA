import React from 'react';
import Svg, { Path } from 'react-native-svg';

/**
 * "Trama · ondas entretejidas" de Figma: líneas onduladas muy suaves que decoran
 * la esquina superior derecha de las pantallas de acceso (02–05).
 * Se dibuja con SVG para que se vea nítida en cualquier pantalla.
 * @param {{ancho?: number, alto?: number, color?: string, opacidad?: number}} props
 */
export const TramaOndas = ({ ancho = 118, alto = 115, color = '#0F766E', opacidad = 0.16 }) => {
  const lineas = 9;
  const separacion = alto / (lineas + 1);
  const ondas = Array.from({ length: lineas }, (_, indice) => {
    const y = separacion * (indice + 1);
    const desfase = indice % 2 === 0 ? 0 : 6;
    let d = `M 0 ${y.toFixed(1)}`;
    for (let x = 0; x < ancho; x += 24) {
      d += ` q ${(6 + desfase / 3).toFixed(1)} -5 12 0 t 12 0`;
    }
    return d;
  });
  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} pointerEvents="none">
      {ondas.map((d, indice) => (
        <Path key={indice} d={d} stroke={color} strokeOpacity={opacidad} strokeWidth={1} strokeDasharray="2 2" fill="none" />
      ))}
    </Svg>
  );
};
