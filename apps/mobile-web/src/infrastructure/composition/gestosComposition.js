/**
 * Raíz de composición de los gestos hápticos (Integrante 2): crea el cliente API de gestos y lo
 * inyecta en EnviarGestoAfectivo. Mismo estilo que identityComposition.js y safetyComposition.js.
 */
import { EnviarGestoAfectivo } from '../../application/communication/enviarGestoAfectivo';
import { GestosApiAdapter } from '../api/GestosApiAdapter';

/**
 * @param {{apiClient?: object, intervaloMs?: number, pausa?: (ms: number) => Promise<void>}} dependencias - Opcionales para pruebas.
 * @returns {Readonly<object>} Casos de uso listos para la presentación.
 */
export const crearComposicionGestos = ({ apiClient, intervaloMs, pausa } = {}) => {
  const repositorioGestos = new GestosApiAdapter(apiClient ? { apiClient } : {});
  return Object.freeze({
    enviarGestoAfectivo: new EnviarGestoAfectivo({ repositorioGestos, intervaloMs, pausa }),
  });
};

/** Composición predeterminada con los adaptadores reales del proyecto. */
export const gestosComposition = crearComposicionGestos();
