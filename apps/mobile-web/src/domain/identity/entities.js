/** Entidad revocable de consentimiento informado LOPDP. */
export class ConsentimientoLOPDP {
  constructor({ id, comparteUbicacion = false, comparteEmocion = false, activo = true }) {
    if (!id) throw new Error('ConsentimientoLOPDP requiere identidad.');
    this.id = id;
    this.comparteUbicacion = Boolean(comparteUbicacion);
    this.comparteEmocion = Boolean(comparteEmocion);
    this.activo = Boolean(activo);
    this.revocadoEn = null;
  }
  permiteCompartir(tipo) {
    return this.activo && (tipo === 'ubicacion' ? this.comparteUbicacion : tipo === 'emocion' ? this.comparteEmocion : false);
  }
  revocar() { this.activo = false; this.revocadoEn = new Date().toISOString(); }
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
