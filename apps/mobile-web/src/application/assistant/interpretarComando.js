/**
 * Fachada de compatibilidad para el caso local de interpretación del asistente.
 * El caso de uso conectado a infraestructura vive en ejecutarComandoAsistente.js.
 */

import { crearComandoAccesible } from '../../domain/assistant/factories';
import { AsistenteOkeyKayra } from '../../domain/assistant/services';

/**
 * Interpreta localmente un comando ya expresado en español, sin omitir reglas por rol.
 * @param {{rol: string, intencion: string, parametros?: object}} entrada - Entrada de dominio.
 * @returns {Readonly<object>} Evento y respuesta producidos por el servicio puro.
 */
export const ejecutarInterpretarComando = (entrada) => (
  AsistenteOkeyKayra.interpretar(crearComandoAccesible(entrada))
);
