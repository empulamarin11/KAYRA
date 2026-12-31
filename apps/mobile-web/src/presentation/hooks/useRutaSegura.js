import { useCallback, useEffect, useRef, useState } from 'react';
import { distanciaHaversineMetros } from '../../domain/safety/valueObjects';
import { safetyComposition } from '../../infrastructure/composition/safetyComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';
import { usePortadoraActiva } from './usePortadoraActiva.js';

/** Puntos del recorrido que se guardan y distancia mínima entre dos para no dibujar el ruido del GPS. */
const MAX_PUNTOS_RECORRIDO = 40;
const METROS_MINIMOS_ENTRE_PUNTOS = 5;

/** Agrega la posición al recorrido sólo si es en vivo y se movió de verdad. */
const sumarAlRecorrido = (recorrido, ruta) => {
  if (!ruta?.enVivo || !ruta.posicion) return recorrido;
  const ultimo = recorrido[recorrido.length - 1];
  if (ultimo && distanciaHaversineMetros(ultimo, ruta.posicion) < METROS_MINIMOS_ENTRE_PUNTOS) return recorrido;
  return [...recorrido, ruta.posicion].slice(-MAX_PUNTOS_RECORRIDO);
};

/**
 * Hook fino del mapa de Rikuy (Integrante 2): A2 · Mi ruta segura y el mapa familiar de B1.
 * - Tiempo real: ConsultarRutaSegura.seguirEnVivo actualiza el mapa apenas llega una lectura de la pulsera.
 * - Respaldo: además consulta cada cierto tiempo por si el WebSocket se corta.
 * - Recorrido: guarda las posiciones en vivo recibidas mientras la pantalla está abierta.
 * No llama a kayraApi ni conoce REST: todo pasa por safetyComposition.
 * @param {{composicion?: object, intervaloMs?: number}} [opciones] - Composición falsa para pruebas e intervalo de respaldo.
 */
export const useRutaSegura = ({ composicion = safetyComposition, intervaloMs = 15000 } = {}) => {
  const { portadoraId, nombre: nombrePortadora } = usePortadoraActiva({ composicion });
  const usuarioId = useKayraStore((estado) => (estado.isAuthenticated ? estado.activeUserId : null));
  // Si el snapshot demo cambia (por ejemplo, el simulador corta la señal), se vuelve a consultar.
  const estadoDemo = useKayraStore((estado) => estado.snapshot?.watchdog?.status ?? null);
  const [ruta, setRuta] = useState(null);
  const [recorrido, setRecorrido] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  const recibir = useCallback((nueva) => {
    if (!montado.current) return;
    setRuta(nueva);
    setRecorrido((anterior) => sumarAlRecorrido(anterior, nueva));
    setError('');
  }, []);

  const fallar = useCallback((causa) => {
    if (montado.current) setError(causa?.message || 'No se pudo consultar la ruta.');
  }, []);

  /** Consulta la ruta; un fallo deja visible la última ruta conocida y muestra el error. */
  const actualizar = useCallback(async () => {
    if (!portadoraId) return null;
    setCargando(true);
    try {
      const nueva = await composicion.consultarRutaSegura.ejecutar({ portadoraId });
      recibir(nueva);
      return nueva;
    } catch (causa) {
      fallar(causa);
      return null;
    } finally {
      if (montado.current) setCargando(false);
    }
  }, [composicion, portadoraId, recibir, fallar]);

  useEffect(() => {
    actualizar();
    if (!intervaloMs) return undefined;
    const temporizador = setInterval(actualizar, intervaloMs);
    return () => clearInterval(temporizador);
  }, [actualizar, intervaloMs, estadoDemo]);

  // Tiempo real: cada lectura de la pulsera mueve el mapa al instante.
  useEffect(() => {
    const seguir = composicion.consultarRutaSegura.seguirEnVivo;
    if (typeof seguir !== 'function') return undefined;
    return seguir.call(composicion.consultarRutaSegura, { portadoraId, usuarioId, alActualizar: recibir, alFallar: fallar });
  }, [composicion, portadoraId, usuarioId, recibir, fallar]);

  return { ruta, recorrido, cargando, error, actualizar, portadoraId, nombrePortadora };
};
