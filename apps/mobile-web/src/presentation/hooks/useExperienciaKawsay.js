import { useCallback, useEffect, useRef, useState } from 'react';
import { CUPON_HELADO_CINE, estadoCofre, estadoCupon, insigniasDeCalma, retosDeHoy } from '../../domain/wellness/experienciaKawsay.js';
import { kawsayComposition } from '../../infrastructure/composition/wellnessComposition.js';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

const SIN_DATOS = Object.freeze({ retosCompletados: [], cuponesUsados: {} });

/** Progreso de Kawsay: los puntos salen del store y el servidor añade el cupón y los retos hechos en otro equipo. */
export const useExperienciaKawsay = () => {
    const snapshot = useKayraStore((s) => s.snapshot);
    const portadoraId = snapshot.carrier.unique_id;
    const [remoto, setRemoto] = useState(SIN_DATOS);
    const [consultado, setConsultado] = useState(false);
    const [canjeando, setCanjeando] = useState(false);
    const [error, setError] = useState('');
    const montado = useRef(true);

    useEffect(() => {
        montado.current = true;
        return () => { montado.current = false; };
    }, []);

    useEffect(() => {
        let vigente = true;
        setRemoto(SIN_DATOS);
        setConsultado(false);
        kawsayComposition.consultarExperiencia.ejecutar(portadoraId).then((datos) => {
            if (!vigente) return;
            setRemoto(datos);
            setConsultado(true);
        });
        return () => { vigente = false; };
    }, [portadoraId]);

    const progreso = snapshot.gamification;
    const probarCanje = useCallback(async () => {
        setError('');
        setCanjeando(true);
        try {
            const { usadoEn } = await kawsayComposition.probarCanje.ejecutar({ portadoraId, cuponId: CUPON_HELADO_CINE.identificador, progreso });
            if (montado.current) setRemoto((r) => ({ ...r, cuponesUsados: { ...r.cuponesUsados, [CUPON_HELADO_CINE.identificador]: usadoEn } }));
        }
        catch (causa) {
            if (montado.current) setError(causa.message);
        }
        finally {
            if (montado.current) setCanjeando(false);
        }
    }, [portadoraId, progreso]);

    return {
        progreso,
        retos: retosDeHoy(snapshot, remoto.retosCompletados),
        insignias: insigniasDeCalma(progreso),
        cofre: estadoCofre(progreso),
        cupon: { ...CUPON_HELADO_CINE, estado: estadoCupon(progreso, Boolean(remoto.cuponesUsados[CUPON_HELADO_CINE.identificador])) },
        consultado,
        canjeando,
        error,
        probarCanje,
    };
};
