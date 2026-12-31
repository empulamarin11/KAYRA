import { useCallback, useEffect, useRef, useState } from 'react';

export const FASE = Object.freeze({ INICIO: 'inicio', INHALA: 'inhala', EXHALA: 'exhala', COMPLETADA: 'completada' });
export const DURACION_MS = Object.freeze({ [FASE.INHALA]: 4000, [FASE.EXHALA]: 6000 });

/** Rutina de Figma: inhala 4 s, exhala 6 s y termina. Salir antes no suma ni resta puntos. */
export const useRespiracionGuiada = (alCompletar, { empezar = false } = {}) => {
    const [fase, setFase] = useState(empezar ? FASE.INHALA : FASE.INICIO);
    const completar = useRef(alCompletar);
    completar.current = alCompletar;

    useEffect(() => {
        if (!DURACION_MS[fase]) return undefined;
        const reloj = setTimeout(() => {
            if (fase === FASE.INHALA) {
                setFase(FASE.EXHALA);
                return;
            }
            setFase(FASE.COMPLETADA);
            completar.current();
        }, DURACION_MS[fase]);
        return () => clearTimeout(reloj);
    }, [fase]);

    return { fase, iniciar: useCallback(() => setFase(FASE.INHALA), []), salir: useCallback(() => setFase(FASE.INICIO), []) };
};
