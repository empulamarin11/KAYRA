import { crearCoordenadaGPS, distanciaHaversineMetros, ORIGEN_UBICACION } from '../../domain/safety/valueObjects';

/** Lecturas con más error que esto no se envían: dibujarían a la Portadora en otro lugar. */
export const PRECISION_MAXIMA_METROS = 100;
/** Se envía una posición nueva si la persona se movió esto… */
export const MOVIMIENTO_MINIMO_METROS = 5;
/** …o si pasó este tiempo sin enviar (la familia sabe que sigue conectada). */
export const LATIDO_MAXIMO_MS = 15000;

export const ESTADO_GPS = Object.freeze({
  APAGADO: 'apagado',
  BUSCANDO: 'buscando',
  ACTIVO: 'activo',
  SIN_PERMISO: 'sin_permiso',
  ERROR: 'error',
});

/**
 * Caso de uso de Rikuy (Integrante 2): mientras la pulsera no tenga módulo GPS, el celular de la
 * Portadora envía su posición real a Rikuy. Así el mapa de la familia es en vivo y las zonas
 * peligrosas avisan de verdad (una ubicación de respaldo no dispara zonas; la del celular sí).
 * Sigue activo al cambiar de pantalla; se apaga con detener() o al cerrar la app.
 * No conoce React ni expo-location.
 */
export class CompartirUbicacionTelefono {
  /**
   * @param {{ubicacion: import('../ports/safetyPorts').UbicacionTelefonoPort,
   *   repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort, reloj?: () => Date}} dependencias
   */
  constructor({ ubicacion, repositorioRikuy, reloj = () => new Date() }) {
    if (!ubicacion || !repositorioRikuy) throw new Error('CompartirUbicacionTelefono requiere ubicacion y repositorioRikuy.');
    this.ubicacion = ubicacion;
    this.repositorioRikuy = repositorioRikuy;
    this.reloj = reloj;
    this.estado = Object.freeze({ fase: ESTADO_GPS.APAGADO, precisionMetros: null, portadoraId: null });
    this.oyentes = new Set();
    this.dejarDeSeguir = null;
    this.ultimaEnviada = null;
    this.ultimaPosicion = null;
    this.latido = null;
  }

  /** @param {(estado: object) => void} oyente  @returns {() => void} */
  observar(oyente) {
    this.oyentes.add(oyente);
    oyente(this.estado);
    return () => this.oyentes.delete(oyente);
  }

  cambiar(parcial) {
    this.estado = Object.freeze({ ...this.estado, ...parcial });
    this.oyentes.forEach((oyente) => oyente(this.estado));
  }

  /** @param {{portadoraId: string}} entrada */
  async iniciar({ portadoraId }) {
    if (!portadoraId) throw new Error('Se requiere la Portadora para compartir su ubicación.');
    if (this.dejarDeSeguir && this.estado.portadoraId === portadoraId) return this.estado;
    this.detener();
    this.cambiar({ fase: ESTADO_GPS.BUSCANDO, portadoraId, precisionMetros: null });
    let permitido = false;
    try {
      permitido = await this.ubicacion.pedirPermiso();
    } catch {
      permitido = false;
    }
    if (!permitido) {
      this.cambiar({ fase: ESTADO_GPS.SIN_PERMISO });
      return this.estado;
    }
    try {
      this.dejarDeSeguir = await this.ubicacion.seguir(
        (posicion) => { this.recibir(portadoraId, posicion).catch(() => {}); },
        () => this.cambiar({ fase: ESTADO_GPS.ERROR }),
      );
      // Si la persona está quieta el celular no avisa nada: igual se manda un latido cada 15 s.
      this.latido = setInterval(() => {
        if (this.ultimaPosicion) this.recibir(portadoraId, { ...this.ultimaPosicion, registradaEn: this.reloj().toISOString() }).catch(() => {});
      }, LATIDO_MAXIMO_MS);
    } catch {
      this.cambiar({ fase: ESTADO_GPS.ERROR });
    }
    return this.estado;
  }

  detener() {
    if (this.dejarDeSeguir) this.dejarDeSeguir();
    if (this.latido) clearInterval(this.latido);
    this.dejarDeSeguir = null;
    this.latido = null;
    this.ultimaEnviada = null;
    this.ultimaPosicion = null;
    this.cambiar({ fase: ESTADO_GPS.APAGADO, precisionMetros: null });
  }

  /** Decide si una posición nueva vale la pena enviarla (precisa y con movimiento o latido). */
  debeEnviar(posicion) {
    if (posicion.precisionMetros != null && posicion.precisionMetros > PRECISION_MAXIMA_METROS) return false;
    if (!this.ultimaEnviada) return true;
    const ahora = this.reloj().getTime();
    if (ahora - this.ultimaEnviada.enviadaEn >= LATIDO_MAXIMO_MS) return true;
    return distanciaHaversineMetros(this.ultimaEnviada.coordenada, posicion) >= MOVIMIENTO_MINIMO_METROS;
  }

  async recibir(portadoraId, posicion) {
    if (!this.dejarDeSeguir && !this.latido && this.estado.fase === ESTADO_GPS.APAGADO) return null; // llegó tarde, ya se apagó
    this.ultimaPosicion = posicion;
    this.cambiar({ fase: ESTADO_GPS.ACTIVO, precisionMetros: posicion.precisionMetros });
    if (!this.debeEnviar(posicion)) return null;
    const ahora = this.reloj();
    const coordenada = crearCoordenadaGPS({ latitud: posicion.latitud, longitud: posicion.longitud, etiqueta: 'GPS del celular', origen: ORIGEN_UBICACION.TELEFONO });
    this.ultimaEnviada = { coordenada, enviadaEn: ahora.getTime() };
    return this.repositorioRikuy.registrarLectura(Object.freeze({
      portadoraId,
      lecturaId: `TEL-${portadoraId}-${ahora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      registradaEn: posicion.registradaEn || ahora.toISOString(),
      coordenada,
      precisionMetros: posicion.precisionMetros,
    }));
  }
}
