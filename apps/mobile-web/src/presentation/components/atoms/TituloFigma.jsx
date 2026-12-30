import React from 'react';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans';
import { Typography } from './Typography.jsx';

/** Título seminegrita de Figma. La app no carga este peso al inicio, así que se carga aquí. */
export const TituloFigma = ({ style, ...props }) => {
    const [lista] = useFonts({ PlusJakartaSans_600SemiBold });
    // La clave cambia cuando la fuente llega: Android vuelve a medir y no corta la última palabra.
    return (
        <Typography
            key={lista ? 'figma' : 'temporal'}
            {...props}
            style={[style, { fontFamily: lista ? 'PlusJakartaSans_600SemiBold' : 'PlusJakartaSans_700Bold', fontWeight: 'normal', includeFontPadding: false }]}
        />
    );
};
