import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/** Íconos dibujados con las mismas medidas del Figma. Son decorativos: la etiqueta la pone el botón que los contiene. */
const trazo = (color, ancho = 1.6) => ({ stroke: color, strokeWidth: ancho, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' });

export const IconoAtras = ({ color }) => (
    <Svg width={6} height={10} viewBox="0 0 6 10">
        <Path d="M4.9 1.4H2.8L0.9 5L2.8 8.6H4.9L3 5Z" fill={color} />
    </Svg>
);

export const IconoFlecha = ({ color }) => (
    <Svg width={12} height={12} viewBox="0 0 12 12">
        <Path d="M0.2 6H11M6 0.9L11 6L6 11.1" stroke={color} strokeWidth={1.6} fill="none" />
    </Svg>
);

export const IconoHuella = ({ color }) => (
    <Svg width={14} height={14} viewBox="0 0 14 14">
        <Circle cx="7" cy="7" r="5.8" {...trazo(color, 1.1)} />
        <Circle cx="7" cy="7" r="3.9" {...trazo(color, 1.1)} />
    </Svg>
);

export const IconoCambio = ({ color }) => (
    <Svg width={12} height={10} viewBox="0 0 12 10">
        <Path d="M1 3H10.8M8.4 0.8C8.8 2 9.6 2.7 10.8 3C9.6 3.3 8.8 4 8.4 5M11 7.2H1.2M3.6 5.2C3.2 6.2 2.4 6.9 1.2 7.2C2.4 7.5 3.2 8.2 3.6 9.4" {...trazo(color, 0.9)} />
    </Svg>
);

export const IconoUbicacion = ({ color }) => (
    <Svg width={40} height={30} viewBox="-3.2 0 40 30">
        <Path d="M16.8 23.2C14.5 20.8 11.3 16.6 11.3 13.1a5.5 5.5 0 0 1 11 0C22.3 16.6 19.1 20.8 16.8 23.2Z" {...trazo(color)} />
        <Circle cx="16.8" cy="13.1" r="1.8" {...trazo(color)} />
    </Svg>
);

export const IconoMensaje = ({ color }) => (
    <Svg width={40} height={30} viewBox="-0.5 0 40 30">
        <Path d="M11.25 8.5H27.75V19.6H16L11.25 23.2ZM14.9 12.2H24.1M14.9 15.9H22.4" {...trazo(color)} />
    </Svg>
);

export const IconoVinculo = ({ color }) => (
    <Svg width={40} height={30} viewBox="-1 0 40 30">
        <Path d="M21 11.3L22.7 9.5A4.3 4.3 0 0 1 28.9 15.7L24.6 20A4.3 4.3 0 0 1 18.4 19.6M19.4 10.3A4.3 4.3 0 0 0 13.3 9.9L9 14.4A4.3 4.3 0 0 0 15 20.6L16.6 18.7M21.9 13L18.3 16.7" {...trazo(color)} />
    </Svg>
);
