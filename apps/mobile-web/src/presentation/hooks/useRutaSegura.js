import { useCallback, useEffect, useRef, useState } from 'react';
import { safetyComposition } from '../../infrastructure/composition/safetyComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

/**
 * Hook fino de la pantalla A2 · Mi ruta segura (Integrante 2).
 * Pide la ruta al caso de uso ConsultarRutaSegura y la refresca cada cierto tiempo.
 * No llama a kayraApi ni conoce REST: todo pasa por safetyComposition.
 * @param {{composicion?: object, intervaloMs?: number}} [opciones] - Composición falsa para pruebas e intervalo de refresco.
 */
export const useRutaSegura = ({ composicion = safetyComposition, intervaloMs = 15000 } = {}) => {
  const portadoraId = useKayraStore((estado) => estado.snapshot?.carrier?.unique_id ?? null);
  // Si el snapshot demo cambia (por ejemplo, el simulador corta la señal), se vuelve a consultar.
  const estadoDemo = useKayraStore((estado) => estado.snapshot?.watchdog?.status ?? null);
  const [ruta, setRuta] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  /** Consulta la ruta; un fallo deja visible la última ruta conocida y muestra el error. */
  const actualizar = useCallback(async () => {
    if (!portadoraId) return null;
    setCargando(true);
    setError('');
    try {
      const nueva = await composicion.consultarRutaSegura.ejecutar({ portadoraId });
      if (montado.current) setRuta(nueva);
      return nueva;
    } catch (causa) {
      if (montado.current) setError(causa?.message || 'No se pudo consultar la ruta.');
      return null;
    } finally {
      if (montado.current) setCargando(false);
    }
  }, [composicion, portadoraId]);

  useEffect(() => {
    actualizar();
    if (!intervaloMs) return undefined;
    const temporizador = setInterval(actualizar, intervaloMs);
    return () => clearInterval(temporizador);
  }, [actualizar, intervaloMs, estadoDemo]);

  return { ruta, cargando, error, actualizar };
};