import { useRef } from 'react';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

const TONOS_IMPORTANTES = ['amber', 'coral'];

/**
 * Aviso que debe mostrar una pantalla con el diseño de Figma. Los avisos informativos que ya se vieron
 * en la pantalla anterior ("Cuenta creada…") no se repiten; las alertas se muestran siempre.
 */
export const useAvisoNuevo = () => {
    const banner = useKayraStore((s) => s.banner);
    const alEntrar = useRef(banner);
    if (!banner) return null;
    return TONOS_IMPORTANTES.includes(banner.tone) || banner !== alEntrar.current ? banner : null;
};
