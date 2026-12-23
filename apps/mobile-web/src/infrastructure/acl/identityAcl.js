/**
 * Capa Anticorrupción (ACL) del contexto de identidad.
 * Traduce entre el transporte REST del backend (inglés: unique_id, carrier, caregiver, share_*)
 * y el Lenguaje Ubicuo del dominio (identificador, Portadora, Cuidadora, finalidades).
 * Son funciones puras: no hacen fetch ni guardan nada. Ningún término en inglés sale de aquí hacia el dominio.
 */

import { ESTADOS_CONSENTIMIENTO } from '../../domain/identity/entities';

const ROL_DESDE_TRANSPORTE = Object.freeze({ carrier: 'Portadora', caregiver: 'Cuidadora' });
const ROL_HACIA_TRANSPORTE = Object.freeze({ Portadora: 'carrier', Cuidadora: 'caregiver' });

const { OTORGADO, REVOCADO, NO_OTORGADO } = ESTADOS_CONSENTIMIENTO;

/** Convierte un booleano del backend en estado de finalidad. undefined/null => no_otorgado (nunca se infiere permiso). */
const estadoDesdeBooleano = (valor, activo = true) => {
  if (activo === false) return REVOCADO;
  if (valor === true) return OTORGADO;
  if (valor === false) return REVOCADO;
  return NO_OTORGADO;
};

const registro = (estado, actualizadoEn) => Object.freeze({ estado, actualizadoEn: actualizadoEn ?? null });

/**
 * Rol del backend → rol del dominio.
 * @param {string} rolTransporte - 'carrier' | 'caregiver'.
 * @returns {'Portadora'|'Cuidadora'}
 */
export const traducirRolAlDominio = (rolTransporte) => {
  const rol = ROL_DESDE_TRANSPORTE[String(rolTransporte ?? '').toLowerCase()];
  if (!rol) throw new Error(`Rol desconocido recibido del backend: ${rolTransporte}.`);
  return rol;
};

/**
 * Rol del dominio → rol del backend.
 * @param {'Portadora'|'Cuidadora'} rolDominio
 * @returns {'carrier'|'caregiver'}
 */
export const traducirRolAlTransporte = (rolDominio) => {
  const rol = ROL_HACIA_TRANSPORTE[rolDominio];
  if (!rol) throw new Error(`Rol de dominio no válido: ${rolDominio}.`);
  return rol;
};

/**
 * Consentimiento del backend → finalidades del dominio.
 * - share_realtime_location     → ubicacion
 * - share_biometrics_and_kawsay → biometria y emocion
 * - emergency_ecu911_escalation → escalamiento
 * - multimedia no existe en el backend → no_otorgado
 * @param {object|null} consentimientoTransporte
 * @param {string} [titularId]
 * @returns {Readonly<object>|null} Datos para crearConsentimientoLOPDP.
 */
export const traducirConsentimientoAlDominio = (consentimientoTransporte, titularId = null) => {
  if (!consentimientoTransporte) return null;
  const c = consentimientoTransporte;
  const activo = c.is_active !== false;
  const fecha = c.updated_at ?? null;
  const id = titularId || c.subject_id || null;
  return Object.freeze({
    id: id ? `CONS-${id}` : 'CONS-SIN-TITULAR',
    titularId: id,
    aceptadoEn: fecha,
    finalidades: Object.freeze({
      ubicacion: registro(estadoDesdeBooleano(c.share_realtime_location, activo), fecha),
      biometria: registro(estadoDesdeBooleano(c.share_biometrics_and_kawsay, activo), fecha),
      emocion: registro(estadoDesdeBooleano(c.share_biometrics_and_kawsay, activo), fecha),
      escalamiento: registro(estadoDesdeBooleano(c.emergency_ecu911_escalation, activo), fecha),
      multimedia: registro(activo ? NO_OTORGADO : REVOCADO, fecha),
    }),
  });
};

/**
 * Finalidades del dominio → cuerpo del backend (PUT /auth/consent/{id}).
 * Conservador: biometría+emoción viajan juntas, así que solo se envía true si AMBAS están otorgadas.
 * @param {{finalidades: Object<string, {estado: string}>}} consentimientoPlano - Resultado de aPlano().
 * @returns {Readonly<object>}
 */
export const traducirConsentimientoAlTransporte = (consentimientoPlano) => {
  const f = consentimientoPlano?.finalidades || {};
  const otorgada = (nombre) => f[nombre]?.estado === OTORGADO;
  return Object.freeze({
    share_realtime_location: otorgada('ubicacion'),
    share_biometrics_and_kawsay: otorgada('biometria') && otorgada('emocion'),
    emergency_ecu911_escalation: otorgada('escalamiento'),
  });
};

/**
 * Respuesta de /auth/demo-login o /auth/register → sesión/persona del dominio.
 * @param {object} payload
 * @returns {Readonly<{rol: string, identificador: string, nombre: string|null, vinculadoCon: string|null, nombreVinculado: string|null, consentimiento: object|null}>}
 */
export const traducirPersonaAlDominio = (payload) => {
  if (!payload?.unique_id) throw new Error('La respuesta del backend no trae unique_id.');
  return Object.freeze({
    rol: traducirRolAlDominio(payload.role),
    identificador: String(payload.unique_id).toUpperCase(),
    nombre: payload.full_name ?? null,
    vinculadoCon: payload.paired_id ? String(payload.paired_id).toUpperCase() : null,
    nombreVinculado: payload.paired_name ?? null,
    consentimiento: traducirConsentimientoAlDominio(payload.consent, String(payload.unique_id).toUpperCase()),
  });
};

/**
 * Datos de RegistrarPersona → cuerpo de POST /auth/register.
 * @param {{rol: string, nombre: string, relacion?: string, vinculadoCon?: string}} datos
 * @returns {Readonly<object>}
 */
export const traducirRegistroAlTransporte = ({ rol, nombre, relacion, vinculadoCon }) => Object.freeze({
  full_name: nombre,
  role: traducirRolAlTransporte(rol),
  ...(relacion ? { relationship: relacion } : {}),
  ...(vinculadoCon ? { pair_with_id: vinculadoCon } : {}),
});

/**
 * Vínculo del dominio → cuerpo de POST /auth/link.
 * @param {{portadoraId: string, cuidadoraId: string}} datos
 * @returns {Readonly<{carrier_id: string, caregiver_id: string}>}
 */
export const traducirVinculoAlTransporte = ({ portadoraId, cuidadoraId }) => Object.freeze({
  carrier_id: portadoraId,
  caregiver_id: cuidadoraId,
});