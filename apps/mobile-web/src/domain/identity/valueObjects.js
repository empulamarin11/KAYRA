/**
 * Objetos de valor (VOs) del contexto de identidad.
 * Son inmutables (Object.freeze) y se validan al crearse.
 * No importan React, fetch ni nada de infraestructura.
 */

/** Catálogo canónico de temas visuales (A4 Portadora y B3 Cuidadora usan los mismos nombres). */
export const TEMAS_VISUALES = Object.freeze([
  'Calma Andina',
  'Atardecer Cálido',
  'Bosque Sereno',
  'Cielo Estelar',
]);

export const TEMA_VISUAL_POR_DEFECTO = TEMAS_VISUALES[0];

/** Roles posibles dentro de un VinculoFamiliar. */
export const ROLES_VINCULO = Object.freeze(['Portadora', 'Cuidadora']);

/** Finalidades por las que se pide ConsentimientoLOPDP (cada una se autoriza o revoca por separado). */
export const FINALIDADES_CONSENTIMIENTO = Object.freeze([
  'ubicacion',
  'emocion',
  'biometria',
  'multimedia',
  'escalamiento',
]);

/**
 * IdentificadorVinculo: RKY-XXXX para Portadora y FAM-XXXX para Cuidadora.
 * @param {string} valor - Identificador en cualquier mayúscula/minúscula.
 * @returns {Readonly<{valor: string, tipo: 'Portadora'|'Cuidadora'}>}
 */
export const crearIdentificadorVinculo = (valor) => {
  const normalizado = String(valor ?? '').trim().toUpperCase();
  if (!/^(RKY|FAM)-\d{4}$/.test(normalizado)) {
    throw new Error('IdentificadorVinculo debe cumplir RKY-XXXX o FAM-XXXX.');
  }
  return Object.freeze({
    valor: normalizado,
    tipo: normalizado.startsWith('RKY-') ? 'Portadora' : 'Cuidadora',
  });
};

/**
 * TemaVisual elegido por la persona.
 * @param {string} valor - Uno de TEMAS_VISUALES.
 * @returns {Readonly<{valor: string}>}
 */
export const crearTemaVisual = (valor) => {
  const normalizado = String(valor ?? '').trim();
  if (!TEMAS_VISUALES.includes(normalizado)) throw new Error('TemaVisual no reconocido.');
  return Object.freeze({ valor: normalizado });
};

/**
 * Nombre visible de una Portadora o Cuidadora.
 * @param {string} valor - Nombre entre 2 y 60 caracteres.
 * @returns {Readonly<{valor: string}>}
 */
export const crearNombrePersona = (valor) => {
  const normalizado = String(valor ?? '').trim().replace(/\s+/g, ' ');
  if (normalizado.length < 2 || normalizado.length > 60) {
    throw new Error('El nombre debe tener entre 2 y 60 caracteres.');
  }
  return Object.freeze({ valor: normalizado });
};

/**
 * Rol dentro del vínculo.
 * @param {string} valor - 'Portadora' o 'Cuidadora'.
 * @returns {Readonly<{valor: string}>}
 */
export const crearRolVinculo = (valor) => {
  const normalizado = String(valor ?? '').trim();
  if (!ROLES_VINCULO.includes(normalizado)) throw new Error('RolVinculo debe ser Portadora o Cuidadora.');
  return Object.freeze({ valor: normalizado });
};

/**
 * Finalidad de un ConsentimientoLOPDP.
 * @param {string} valor - Una de FINALIDADES_CONSENTIMIENTO.
 * @returns {Readonly<{valor: string}>}
 */
export const crearFinalidadConsentimiento = (valor) => {
  const normalizado = String(valor ?? '').trim().toLowerCase();
  if (!FINALIDADES_CONSENTIMIENTO.includes(normalizado)) {
    throw new Error(`FinalidadConsentimiento no reconocida: ${valor}.`);
  }
  return Object.freeze({ valor: normalizado });
};