import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Íconos de Kawsay con las medidas de Figma. Son decorativos: el texto lo pone el componente que los usa. */
export const IconoSueno = () => (
    <Svg width={34} height={34} viewBox="0 0 34 34" fill="none" stroke="#3B4F8F" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M15 8.5A11 11 0 1 0 29 22.5A11.5 11.5 0 0 1 15 8.5ZM26 3V11M22 7H30" />
    </Svg>
);

export const IconoLatidos = () => (
    <Svg width={34} height={34} viewBox="0 0 34 34">
        <Path d="M17 29L5.6 17.6A7.6 7.6 0 0 1 16.3 6.8L17 7.5L17.7 6.8A7.6 7.6 0 0 1 28.4 17.6Z" fill="#9F1239" />
    </Svg>
);

export const IconoTrofeo = ({ color }) => (
    <Svg width={28} height={28} viewBox="0 0 28 28" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M8 4H20V11A6 6 0 0 1 8 11ZM8 6.5H3.2V8.5A4.8 4.8 0 0 0 8.2 13M20 6.5H24.8V8.5A4.8 4.8 0 0 1 19.8 13M14 17V23M9.5 24H18.5" />
    </Svg>
);

export const IconoCofre = ({ size = 44 }) => (
    <Svg width={size} height={size * 0.7} viewBox="0 0 44 30.8">
        <Rect x="0.5" y="0.9" width="43" height="29" rx="4.5" fill="#F5B841" />
        <Path d="M5 0.9H39A4.5 4.5 0 0 1 43.5 5.4V14H0.5V5.4A4.5 4.5 0 0 1 5 0.9Z" fill="#D58A12" />
        <Path d="M10 0.9V29.9M34 0.9V29.9M0.5 14H43.5" stroke="#A85F06" strokeWidth={1.6} />
        <Rect x="17.5" y="9.5" width="9" height="12" rx="1.8" fill="#FFF6D2" />
    </Svg>
);

const SIMBOLOS = {
    'primer-paso': { color: '#10B981', aro: '#C9F0E0', trazo: 'M12.5 19.5L17 24L26 13.8', tinta: '#FFFFFF' },
    'racha-7-dias': { color: '#0F766E', aro: '#CFE8E3', relleno: 'M19 11L21.4 16.2L27 16.8L22.8 20.6L24 26.2L19 23.3L14 26.2L15.2 20.6L11 16.8L16.6 16.2Z', tinta: '#FFFFFF' },
    'maestro-respiro': { color: '#F59E0B', aro: '#FDE9BF', trazo: 'M11 14.6Q15 11.6 19 14.2T27 13.6M11 19.6Q15 16.6 19 19.2T27 18.6M11 24.6Q15 21.6 19 24.2T27 23.6', tinta: '#4A3205' },
};

/** Medalla con cinta. Bloqueada se ve gris. */
export const Medalla = ({ id, desbloqueada }) => {
    const simbolo = SIMBOLOS[id];
    const [color, aro, tinta] = desbloqueada ? [simbolo.color, simbolo.aro, simbolo.tinta] : ['#9DB0AB', '#DCE5E2', '#FFFFFF'];
    return (
        <Svg width={38} height={42} viewBox="0 0 38 42" fill="none">
            <Path d="M8 28L7 40L11.5 37.4L15.5 40V30ZM30 28L31 40L26.5 37.4L22.5 40V30Z" fill="#FFFFFF" stroke="#163C36" strokeWidth={0.9} />
            <Circle cx="19" cy="19" r="17" fill={aro} stroke={color} strokeWidth={1.2} />
            <Circle cx="19" cy="19" r="13" fill={color} />
            {simbolo.relleno
                ? <Path d={simbolo.relleno} fill={tinta} />
                : <Path d={simbolo.trazo} stroke={tinta} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />}
        </Svg>
    );
};
