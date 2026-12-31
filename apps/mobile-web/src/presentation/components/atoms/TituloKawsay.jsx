import React from 'react';
import { Typography } from './Typography.jsx';

/** Título en negrita de los marcos de Kawsay en Figma (Plus Jakarta Sans Bold). */
export const TituloKawsay = ({ style, ...props }) => (
    <Typography {...props} style={[style, { fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal', includeFontPadding: false }]} />
);
