import { FINALIDADES_CONSENTIMIENTO, crearFinalidadConsentimiento } from './valueObjects';
import { VinculoFamiliarCreado, ConsentimientoActualizado, ConsentimientoRevocado } from './events';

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

/** Finalidades que deben estar otorgadas para crear un vínculo (mínimo LOPDP del flujo 05 Tu privacidad). */
export const FINALIDADES_REQUERIDAS_VINCULO = Object.freeze(['ubicacion']);

const valorDe = (identificador) => (typeof identificador === 'object' ? identificador?.valor : identificador);
const tipoDe = (persona) => persona?.identificador?.tipo;

/**
 * Raíz de agregado VinculoFamiliar.
 * Protege las invariantes de la relación Portadora–Cuidadora y el consentimiento
 * antes de exponer datos sensibles. Acumula sus eventos para que la aplicación los publique.
 */
export class VinculoFamiliar {
  /**
   * Reconstruye un vínculo existente (por ejemplo, desde un repositorio). No emite eventos.
   * Para un vínculo NUEVO usar VinculoFamiliar.crear(...).
   */
  constructor({ identificador, portadora, cuidadora, consentimiento, creadoEn = null }) {
    if (!identificador || !portadora || !cuidadora) throw new Error('VinculoFamiliar requiere identificador, Portadora y Cuidadora.');
    if (tipoDe(portadora) && tipoDe(portadora) !== 'Portadora') throw new Error('La Portadora debe tener un identificador RKY-XXXX.');
    if (tipoDe(cuidadora) && tipoDe(cuidadora) !== 'Cuidadora') throw new Error('La Cuidadora debe tener un identificador FAM-XXXX.');
    this.identificador = identificador;
    this.portadora = portadora;
    this.cuidadora = cuidadora;
    this.consentimiento = consentimiento;
    this.creadoEn = creadoEn || new Date().toISOString();
    this._eventos = [];
  }

  /**
   * Crea un vínculo NUEVO. Falla si el consentimiento exigido no está vigente.
   * @param {object} datos - Mismos datos que el constructor.
   * @param {string[]} [finalidadesRequeridas] - Finalidades que deben estar otorgadas.
   * @returns {VinculoFamiliar}
   */
  static crear(datos, finalidadesRequeridas = FINALIDADES_REQUERIDAS_VINCULO) {
    const { consentimiento } = datos;
    if (!(consentimiento instanceof ConsentimientoLOPDP)) {
      throw new Error('VinculoFamiliar requiere un ConsentimientoLOPDP.');
    }
    finalidadesRequeridas.forEach((finalidad) => {
      const decision = consentimiento.decidir(finalidad);
      if (!decision.permitido) {
        throw new Error(`No se puede crear el vínculo: ${decision.motivo} (${decision.finalidad}).`);
      }
    });
    const vinculo = new VinculoFamiliar(datos);
    vinculo._registrarEvento(VinculoFamiliarCreado({
      identificador: valorDe(vinculo.identificador),
      portadoraId: valorDe(vinculo.portadora.identificador),
      cuidadoraId: valorDe(vinculo.cuidadora.identificador),
    }));
    return vinculo;
  }

  _registrarEvento(evento) {
    this._eventos.push(evento);
  }

  /** Otorga una finalidad y registra ConsentimientoActualizado. */
  otorgarFinalidad(finalidad) {
    if (!this.consentimiento) throw new Error('El vínculo no tiene ConsentimientoLOPDP.');
    const valor = this.consentimiento.otorgar(finalidad);
    this._registrarEvento(ConsentimientoActualizado({
      consentimientoId: this.consentimiento.id,
      titularId: this.consentimiento.titularId,
      finalidad: valor,
      estado: this.consentimiento.estadoDe(valor),
      versionTexto: this.consentimiento.version,
    }));
    return this.consentimiento.decidir(valor);
  }

  /** Revoca una finalidad (o todas si no se indica) y registra ConsentimientoRevocado. */
  revocarFinalidad(finalidad) {
    if (!this.consentimiento) throw new Error('El vínculo no tiene ConsentimientoLOPDP.');
    const finalidades = this.consentimiento.revocar(finalidad);
    this._registrarEvento(ConsentimientoRevocado({
      consentimientoId: this.consentimiento.id,
      titularId: this.consentimiento.titularId,
      finalidades,
    }));
    return finalidades;
  }

  /** Decisión explícita: ¿se puede compartir esta finalidad con la Cuidadora? */
  puedeCompartir(finalidad) {
    if (!this.consentimiento) {
      return Object.freeze({ permitido: false, finalidad, estado: 'no_otorgado', motivo: 'El vínculo no tiene consentimiento.' });
    }
    return this.consentimiento.decidir(finalidad);
  }

  compartir(tipo, dato) {
    if (!this.consentimiento?.permiteCompartir(tipo)) throw new Error(`ConsentimientoLOPDP no activo para compartir ${tipo}.`);
    return Object.freeze({ destinataria: this.cuidadora.identificador, tipo, dato });
  }

  /** Devuelve los eventos pendientes y vacía la lista (la aplicación los publica después de guardar). */
  extraerEventos() {
    const eventos = Object.freeze([...this._eventos]);
    this._eventos = [];
    return eventos;
  }
}