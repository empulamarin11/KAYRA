/**
 * Fábricas del contexto de identidad: el único lugar donde se arman Portadora, Cuidadora,
 * ConsentimientoLOPDP y VinculoFamiliar a partir de datos simples ya traducidos por la ACL.
 */
import {
  crearIdentificadorVinculo, crearTemaVisual, crearNombrePersona, TEMA_VISUAL_POR_DEFECTO,
} from './valueObjects';
import { ConsentimientoLOPDP, VinculoFamiliar, FINALIDADES_REQUERIDAS_VINCULO } from './entities';

/**
 * Portadora (identificador RKY-XXXX). Mantiene la forma usada por B3: { identificador, nombre, temaVisual }.
 * @param {{identificador: string, nombre: string, temaVisual?: string}} datos
 */
export const crearPortadora = ({ identificador, nombre, temaVisual }) => {
  const id = crearIdentificadorVinculo(identificador);
  if (id.tipo !== 'Portadora') throw new Error('Portadora requiere un identificador RKY-XXXX.');
  return Object.freeze({
    identificador: id,
    nombre: crearNombrePersona(nombre).valor,
    temaVisual: crearTemaVisual(temaVisual || TEMA_VISUAL_POR_DEFECTO),
  });
};

/**
 * Cuidadora (identificador FAM-XXXX).
 * @param {{identificador: string, nombre: string, relacion?: string, temaVisual?: string}} datos
 */
export const crearCuidadora = ({ identificador, nombre, relacion, temaVisual }) => {
  const id = crearIdentificadorVinculo(identificador);
  if (id.tipo !== 'Cuidadora') throw new Error('Cuidadora requiere un identificador FAM-XXXX.');
  return Object.freeze({
    identificador: id,
    nombre: crearNombrePersona(nombre).valor,
    relacion: String(relacion ?? '').trim(),
    temaVisual: crearTemaVisual(temaVisual || TEMA_VISUAL_POR_DEFECTO),
  });
};

/**
 * ConsentimientoLOPDP desde datos simples (pantalla 05 Tu privacidad, API o almacenamiento).
 * Acepta una instancia ya creada sin volver a construirla.
 * @param {ConsentimientoLOPDP|object} datos
 * @returns {ConsentimientoLOPDP}
 */
export const crearConsentimientoLOPDP = (datos) => {
  if (datos instanceof ConsentimientoLOPDP) return datos;
  if (!datos) throw new Error('Se requieren datos de ConsentimientoLOPDP.');
  return new ConsentimientoLOPDP(datos);
};

/**
 * Crea un VinculoFamiliar NUEVO: valida identificadores y exige el consentimiento requerido.
 * Registra VinculoFamiliarCreado dentro del agregado (usar vinculo.extraerEventos()).
 */
export const crearVinculoFamiliar = (
  { identificador, portadora, cuidadora, consentimiento },
  finalidadesRequeridas = FINALIDADES_REQUERIDAS_VINCULO,
) => VinculoFamiliar.crear({
  identificador: crearIdentificadorVinculo(identificador),
  portadora,
  cuidadora,
  consentimiento: crearConsentimientoLOPDP(consentimiento),
}, finalidadesRequeridas);

/**
 * Reconstruye un VinculoFamiliar YA EXISTENTE (desde repositorio/API). No valida consentimiento ni emite eventos.
 */
export const reconstruirVinculoFamiliar = ({ identificador, portadora, cuidadora, consentimiento, creadoEn }) => new VinculoFamiliar({
  identificador: crearIdentificadorVinculo(identificador),
  portadora,
  cuidadora,
  consentimiento: consentimiento ? crearConsentimientoLOPDP(consentimiento) : null,
  creadoEn,
});