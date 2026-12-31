import { useCallback, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

const RUTA_ASISTENTE = '/(carrier)/assistant';
const ESPERA_MS = 650;

/**
 * Retorno automático a Okey KAYRA cuando el asistente abrió la pantalla (`from=assistant`).
 * `programar(accion)` vuelve con `completed=accion`; si no se viene del asistente, no hace nada.
 */
export const useRetornoAsistente = () => {
    const router = useRouter();
    const { from, returnTo } = useLocalSearchParams();
    const activo = from === 'assistant';
    const ruta = typeof returnTo === 'string' && returnTo.includes('/assistant') ? returnTo : RUTA_ASISTENTE;
    const reloj = useRef(null);

    useEffect(() => () => clearTimeout(reloj.current), []);

    const volver = useCallback(() => router.replace(ruta), [router, ruta]);
    const programar = useCallback((accion) => {
        if (!activo) return;
        clearTimeout(reloj.current);
        reloj.current = setTimeout(() => router.replace({ pathname: ruta, params: { completed: accion } }), ESPERA_MS);
    }, [activo, router, ruta]);

    return { activo, params: activo ? { from, returnTo: ruta } : {}, volver, programar };
};
