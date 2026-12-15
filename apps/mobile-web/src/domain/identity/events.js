/**
 * Eventos de dominio del contexto de identidad.
 * Son inmutables y llevan tipo, versión, instante y carga.
 * El dominio solo los crea; publicarlos (WebSocket, cola, etc.) es trabajo de infraestructura.
 */

export { VinculoFamiliarCreado } from '../shared/domainEvents';

const congelarProfundo = (valor) => {
  if (!valor || typeof valor !== 'object' || Object.isFrozen(valor)) return valor;
  Object.values(valor).forEach(congelarProfundo);
  return Object.freeze(valor);
};

/**
 * Crea un evento de identidad con un sobre común.
 * @param {string} tipo - Nombre del evento.
 * @param {object} carga - Datos del evento (solo valores simples).
 * @param {number} [version] - Versión del contrato del evento.
 * @returns {Readonly<{tipo: string, version: number, contexto: string, ocurridoEn: string, carga: object}>}
 */
const eventoIdentidad = (tipo, carga, version = 1) => congelarProfundo({
  tipo,
  version,
  contexto: 'identity',
  ocurridoEn: new Date().toISOString(),
  carga: { ...carga },
});

/** Una finalidad fue otorgada o cambió su estado. */
export const ConsentimientoActualizado = ({ consentimientoId, titularId, finalidad, estado, versionTexto }) => {
  if (!consentimientoId || !finalidad || !estado) throw new Error('ConsentimientoActualizado requiere consentimientoId, finalidad y estado.');
  return eventoIdentidad('ConsentimientoActualizado', { consentimientoId, titularId: titularId ?? null, finalidad, estado, versionTexto: versionTexto ?? null });
};

/** Una o varias finalidades fueron revocadas. */
export const ConsentimientoRevocado = ({ consentimientoId, titularId, finalidades }) => {
  if (!consentimientoId || !Array.isArray(finalidades) || finalidades.length === 0) {
    throw new Error('ConsentimientoRevocado requiere consentimientoId y al menos una finalidad.');
  }
  return eventoIdentidad('ConsentimientoRevocado', { consentimientoId, titularId: titularId ?? null, finalidades: [...finalidades] });
};

/** La persona eligió un nuevo tema visual (A4 / B3). */
export const TemaVisualActualizado = ({ identificador, temaAnterior, temaNuevo }) => {
  if (!identificador || !temaNuevo) throw new Error('TemaVisualActualizado requiere identificador y temaNuevo.');
  return eventoIdentidad('TemaVisualActualizado', { identificador, temaAnterior: temaAnterior ?? null, temaNuevo });
};