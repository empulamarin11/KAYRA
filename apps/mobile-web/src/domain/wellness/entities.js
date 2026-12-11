export class RutinaRespiracion {
  constructor({ identificador, nombre = 'Inhala 4 · Exhala 6', ciclos = 5 }) {
    if (!identificador || !Number.isInteger(ciclos) || ciclos < 1) throw new Error('RutinaRespiracion requiere identidad y ciclos válidos.');
    this.identificador = identificador;
    this.nombre = nombre;
    this.ciclos = ciclos;
    this.completada = false;
  }
  completar() { this.completada = true; }
}

export class CofreSemanal {
  constructor({ identificador, metaPuntos = 300 }) { this.identificador = identificador; this.metaPuntos = metaPuntos; this.desbloqueado = false; this.abierto = false; }
  desbloquear(puntosCalma) { this.desbloqueado ||= puntosCalma >= this.metaPuntos; return this.desbloqueado; }
  abrir() { if (!this.desbloqueado) throw new Error('CofreSemanal bloqueado.'); this.abierto = true; }
}

export class CuponBienestar {
  constructor({ identificador, descripcion, costoPuntos }) {
    if (!identificador || !Number.isFinite(costoPuntos) || costoPuntos <= 0) throw new Error('CuponBienestar requiere identidad y costo positivo.');
    this.identificador = identificador; this.descripcion = descripcion; this.costoPuntos = costoPuntos; this.canjeado = false;
  }
  canjear(puntosDisponibles) { if (this.canjeado || puntosDisponibles < this.costoPuntos) throw new Error('CuponBienestar no disponible para canje.'); this.canjeado = true; return puntosDisponibles - this.costoPuntos; }
}

/** Raíz del agregado de bienestar y recompensas. */
export class PerfilBienestar {
  constructor({ portadoraId, puntosCalma = 0, racha = 0, metaSemanal = 300, cofre = new CofreSemanal({ identificador: 'cofre-semanal', metaPuntos: metaSemanal }), cupones = [] }) {
    if (!portadoraId || puntosCalma < 0 || racha < 0) throw new Error('PerfilBienestar inválido.');
    this.portadoraId = portadoraId; this.puntosCalma = puntosCalma; this.racha = racha; this.cofre = cofre; this.cupones = cupones;
    this.ultimoDiaCalma = null;
  }
  registrarDiaCalma(dia = new Date().toISOString().slice(0, 10)) {
    if (this.ultimoDiaCalma === dia) return this.racha;
    const ayer = this.ultimoDiaCalma && new Date(`${this.ultimoDiaCalma}T00:00:00Z`);
    const hoy = new Date(`${dia}T00:00:00Z`);
    this.racha = ayer && (hoy - ayer) / 86400000 === 1 ? this.racha + 1 : 1;
    this.ultimoDiaCalma = dia;
    return this.racha;
  }
  sumarPuntosCalma(puntos) {
    if (!Number.isFinite(puntos) || puntos < 0) throw new Error('Los Puntos de Calma solo pueden incrementarse.');
    this.puntosCalma += puntos; this.cofre.desbloquear(this.puntosCalma); return this.puntosCalma;
  }
  canjearCupon(identificador) {
    const cupon = this.cupones.find((item) => item.identificador === identificador);
    if (!cupon) throw new Error('CuponBienestar inexistente.');
    this.puntosCalma = cupon.canjear(this.puntosCalma); return this.puntosCalma;
  }
}
