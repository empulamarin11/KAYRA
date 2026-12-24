import { crearCoordenadaGPS, crearNivelRiesgo, crearTelemetriaBiometrica, distanciaHaversineMetros } from './valueObjects';

export class ModoSilencioso {
  constructor({ activo = true, nombre = 'Modo Silencioso' } = {}) { this.activo = Boolean(activo); this.nombre = nombre; }
  desactivar() { this.activo = false; }
}

export class CirculoCuidado {
  constructor({ identificador, cuidadoras = [] }) {
    if (!identificador) throw new Error('CirculoCuidado requiere identidad.');
    this.identificador = identificador;
    this.cuidadoras = [...cuidadoras];
  }
  agregarCuidadora(cuidadora) {
    if (!cuidadora?.identificador) throw new Error('Cuidadora inválida para CirculoCuidado.');
    if (!this.cuidadoras.some((item) => item.identificador.valor === cuidadora.identificador.valor)) this.cuidadoras.push(cuidadora);
  }
}

export class Geocerca {
  constructor({ identificador, nombre, centro, radioMetros, nivelRiesgo = 'precaucion' }) {
    if (!identificador || !nombre || !Number.isFinite(radioMetros) || radioMetros <= 0) throw new Error('Geocerca requiere identidad, nombre y radio positivo.');
    this.identificador = identificador;
    this.nombre = nombre;
    this.centro = crearCoordenadaGPS(centro);
    this.radioMetros = radioMetros;
    this.nivelRiesgo = crearNivelRiesgo(nivelRiesgo);
    Object.freeze(this);
  }

  /** Indica si una coordenada cae dentro del radio de la geocerca. */
  contiene(coordenada) {
    return distanciaHaversineMetros(this.centro, coordenada) <= this.radioMetros;
  }
}

/** Raíz del agregado de seguridad y continuidad del dispositivo. */
export class CapsulaIoT {
  constructor({ identificador, portadoraId, umbralWatchdogSegundos = 60 }) {
    if (!identificador || !portadoraId || umbralWatchdogSegundos <= 0) throw new Error('CapsulaIoT requiere identidad, Portadora y umbral válido.');
    this.identificador = identificador;
    this.portadoraId = portadoraId;
    this.umbralWatchdogSegundos = umbralWatchdogSegundos;
    this.ultimaTelemetria = null;
    this.ultimoLatidoEn = null;
  }
  registrarLatido(telemetria, instante = new Date().toISOString()) {
    this.ultimaTelemetria = crearTelemetriaBiometrica(telemetria);
    this.ultimoLatidoEn = instante;
  }
  evaluarContinuidad(ahora = Date.now()) {
    if (!this.ultimoLatidoEn) return Object.freeze({ alerta: true, segundosSinLatido: Infinity });
    const segundosSinLatido = Math.max(0, Math.floor((ahora - Date.parse(this.ultimoLatidoEn)) / 1000));
    return Object.freeze({ alerta: segundosSinLatido > this.umbralWatchdogSegundos, segundosSinLatido });
  }
}
