import { FINALIDADES_CONSENTIMIENTO, crearFinalidadConsentimiento } from './valueObjects';

export const ESTADOS_CONSENTIMIENTO = Object.freeze({
  OTORGADO: 'otorgado',
  REVOCADO: 'revocado',
  NO_OTORGADO: 'no_otorgado',
});

export const VERSION_TEXTO_LOPDP = '1.0';

/**
 * Entidad ConsentimientoLOPDP: guarda el estado de CADA finalidad por separado
 * (ubicación, emoción, biometría, multimedia, escalamiento), con fecha y versión del texto aceptado.
 * Regla clave: si una finalidad no tiene registro, NO está autorizada (nunca se infiere permiso).
 */
export class ConsentimientoLOPDP {
  /**
   * @param {object} datos
   * @param {string} datos.id - Identidad del consentimiento.
   * @param {string} [datos.titularId] - IdentificadorVinculo de quien consiente.
   * @param {string} [datos.version] - Versión del texto LOPDP aceptado.
   * @param {Object<string, {estado: string, actualizadoEn: string}>} [datos.finalidades] - Estado por finalidad.
   * @param {boolean} [datos.comparteUbicacion] - Compatibilidad con el formato anterior.
   * @param {boolean} [datos.comparteEmocion] - Compatibilidad con el formato anterior.
   * @param {boolean} [datos.activo] - Compatibilidad: false revoca todas las finalidades.
   */
  constructor({
    id, titularId = null, version = VERSION_TEXTO_LOPDP, finalidades = {},
    comparteUbicacion, comparteEmocion, activo = true, aceptadoEn = null,
  }) {
    if (!id) throw new Error('ConsentimientoLOPDP requiere identidad.');
    this.id = id;
    this.titularId = titularId;
    this.version = String(version);
    this.aceptadoEn = aceptadoEn || new Date().toISOString();
    this.finalidades = {};

    Object.entries(finalidades).forEach(([finalidad, registro]) => {
      const { valor } = crearFinalidadConsentimiento(finalidad);
      this.finalidades[valor] = {
        estado: registro?.estado || ESTADOS_CONSENTIMIENTO.NO_OTORGADO,
        actualizadoEn: registro?.actualizadoEn || this.aceptadoEn,
      };
    });

    // Formato anterior (comparteUbicacion / comparteEmocion) sigue funcionando.
    if (comparteUbicacion !== undefined && !this.finalidades.ubicacion) {
      this._registrar('ubicacion', comparteUbicacion ? ESTADOS_CONSENTIMIENTO.OTORGADO : ESTADOS_CONSENTIMIENTO.NO_OTORGADO);
    }
    if (comparteEmocion !== undefined && !this.finalidades.emocion) {
      this._registrar('emocion', comparteEmocion ? ESTADOS_CONSENTIMIENTO.OTORGADO : ESTADOS_CONSENTIMIENTO.NO_OTORGADO);
    }
    if (activo === false) this.revocar();
  }

  _registrar(finalidad, estado, fecha = new Date().toISOString()) {
    const { valor } = crearFinalidadConsentimiento(finalidad);
    this.finalidades[valor] = { estado, actualizadoEn: fecha };
    return valor;
  }

  /** Otorga una finalidad. Devuelve la finalidad normalizada. */
  otorgar(finalidad) {
    return this._registrar(finalidad, ESTADOS_CONSENTIMIENTO.OTORGADO);
  }

  /**
   * Revoca una finalidad; sin argumento revoca todas (compatibilidad con revocar() anterior).
   * @param {string} [finalidad]
   * @returns {string[]} Finalidades revocadas.
   */
  revocar(finalidad) {
    const objetivo = finalidad ? [finalidad] : FINALIDADES_CONSENTIMIENTO;
    return objetivo.map((item) => this._registrar(item, ESTADOS_CONSENTIMIENTO.REVOCADO));
  }

  /** Estado explícito de una finalidad. */
  estadoDe(finalidad) {
    const { valor } = crearFinalidadConsentimiento(finalidad);
    return this.finalidades[valor]?.estado || ESTADOS_CONSENTIMIENTO.NO_OTORGADO;
  }

  /**
   * Decisión explícita de autorización (no un simple flag).
   * @param {string} finalidad
   * @returns {Readonly<{permitido: boolean, finalidad: string, estado: string, motivo: string}>}
   */
  decidir(finalidad) {
    const { valor } = crearFinalidadConsentimiento(finalidad);
    const estado = this.estadoDe(valor);
    const motivos = {
      [ESTADOS_CONSENTIMIENTO.OTORGADO]: 'Consentimiento vigente.',
      [ESTADOS_CONSENTIMIENTO.REVOCADO]: 'La persona revocó esta finalidad.',
      [ESTADOS_CONSENTIMIENTO.NO_OTORGADO]: 'No existe consentimiento para esta finalidad.',
    };
    return Object.freeze({
      permitido: estado === ESTADOS_CONSENTIMIENTO.OTORGADO,
      finalidad: valor,
      estado,
      motivo: motivos[estado],
    });
  }

  /** Compatibilidad con VinculoFamiliar.compartir(tipo). Finalidad desconocida = no permitido. */
  permiteCompartir(tipo) {
    try {
      return this.decidir(tipo).permitido;
    } catch {
      return false;
    }
  }

  /** true si al menos una finalidad está otorgada. */
  get activo() {
    return Object.values(this.finalidades).some((item) => item.estado === ESTADOS_CONSENTIMIENTO.OTORGADO);
  }

  /** Copia plana e inmutable para ACL / persistencia. */
  aPlano() {
    return Object.freeze({
      id: this.id,
      titularId: this.titularId,
      version: this.version,
      aceptadoEn: this.aceptadoEn,
      finalidades: Object.freeze(Object.fromEntries(
        FINALIDADES_CONSENTIMIENTO.map((finalidad) => [finalidad, Object.freeze({
          estado: this.estadoDe(finalidad),
          actualizadoEn: this.finalidades[finalidad]?.actualizadoEn || null,
        })]),
      )),
    });
  }
}

/** Raíz de agregado; protege el consentimiento antes de exponer datos sensibles. */
export class VinculoFamiliar {
  constructor({ identificador, portadora, cuidadora, consentimiento }) {
    if (!identificador || !portadora || !cuidadora) throw new Error('VinculoFamiliar requiere identificador, Portadora y Cuidadora.');
    this.identificador = identificador;
    this.portadora = portadora;
    this.cuidadora = cuidadora;
    this.consentimiento = consentimiento;
    this.creadoEn = new Date().toISOString();
  }
  compartir(tipo, dato) {
    if (!this.consentimiento?.permiteCompartir(tipo)) throw new Error(`ConsentimientoLOPDP no activo para compartir ${tipo}.`);
    return Object.freeze({ destinataria: this.cuidadora.identificador, tipo, dato });
  }
}