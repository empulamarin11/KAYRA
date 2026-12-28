import { useCallback, useEffect, useRef, useState } from 'react';
import { gestosComposition } from '../../infrastructure/composition/gestosComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

/**
 * Hook fino de los gestos hápticos (Integrante 2). La pantalla llama `enviar('ABRAZO')` y recibe
 * `envio` con su estado (solicitado → entregado / sin_acuse / fallido / no_enviado).
 * No conoce REST: todo pasa por gestosComposition. La vibración llega a la pulsera de la Portadora:
 * la Cuidadora (Mamá Elena) es quien envía. Camila → Mamá no vibra porque Mamá no usa pulsera.
 * @param {{composicion?: object}} [opciones] - Composición falsa para pruebas.
 */
export const useGestoAfectivo = ({ composicion = gestosComposition } = {}) => {
  const cuidadoraId = useKayraStore((s) => s.snapshot?.caregiver?.unique_id ?? null);
  const portadoraId = useKayraStore((s) => s.snapshot?.carrier?.unique_id ?? null);
  const [envio, setEnvio] = useState(null);
  const [error, setError] = useState('');
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  const remitenteId = cuidadoraId;
  const capsulaId = portadoraId;

  const enviar = useCallback(async (gesto) => {
    setError('');
    try {
      return await composicion.enviarGestoAfectivo.ejecutar({
        gesto,
        remitenteId,
        capsulaId,
        alCambiar: (actual) => { if (montado.current) setEnvio(actual); },
      });
    } catch (causa) {
      if (montado.current) setError(causa?.message || 'No se pudo enviar el gesto.');
      return null;
    }
  }, [composicion, remitenteId, capsulaId]);

  const reiniciar = useCallback(() => { setEnvio(null); setError(''); }, []);

  return { envio, error, enviando: Boolean(envio) && !envio.terminado, enviar, reiniciar };
};
