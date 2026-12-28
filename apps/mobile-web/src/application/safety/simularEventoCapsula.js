import { crearCoordenadaGPS, ORIGEN_UBICACION } from '../../domain/safety/valueObjects';

/** Eventos que el Simulador IoT puede generar sin la pulsera física. */
export const EVENTO_SIMULADO = Object.freeze({
  LATIDO: 'latido',
  CAIDA: 'caida',
  PANICO: 'panico',
  SECTOR_PELIGROSO: 'sector_peligroso',
});

/** Coordenada demo del Corredor Av. Occidental (misma que usa el snapshot de demostración). */
const SECTOR_DEMO = Object.freeze({ latitud: -0.1888, longitud: -78.4925, etiqueta: 'Corredor Av. Occidental' });

/**
 * Caso de uso del Simulador IoT (Integrante 2): arma una lectura como la del ESP32-C3 y la
 * envía al backend Rikuy, que aplica sus reglas reales (caída, pánico, geocercas, deduplicación).
 * Cada lectura lleva un lecturaId único, igual que el firmware.
 */
export class SimularEventoCapsula {
  /** @param {{repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort, reloj?: () => Date}} dependencias */
  constructor({ repositorioRikuy, reloj = () => new Date() }) {
    if (!repositorioRikuy) throw new Error('SimularEventoCapsula requiere repositorioRikuy.');
    this.repositorioRikuy = repositorioRikuy;
    this.reloj = reloj;
  }

  /**
   * @param {{portadoraId: string, evento: string, coordenada?: {latitud: number, longitud: number, etiqueta?: string}}} entrada
   * @returns {Promise<{enviado: boolean, lecturaId: string}>}
   */
  async ejecutar({ portadoraId, evento, coordenada }) {
    if (!portadoraId) throw new Error('Se requiere la Portadora para simular un evento.');
    if (!Object.values(EVENTO_SIMULADO).includes(evento)) throw new Error(`Evento simulado desconocido: ${evento}`);
    const ahora = this.reloj();
    const base = evento === EVENTO_SIMULADO.SECTOR_PELIGROSO ? SECTOR_DEMO : coordenada;
    const lectura = Object.freeze({
      portadoraId,
      lecturaId: `SIM-${portadoraId}-${ahora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      registradaEn: ahora.toISOString(),
      frecuenciaCardiaca: evento === EVENTO_SIMULADO.LATIDO ? 78 : 112,
      bateria: 88,
      // La ubicación del simulador es un punto de prueba: nunca se presenta como GPS en vivo.
      coordenada: base ? crearCoordenadaGPS({ ...base, origen: ORIGEN_UBICACION.RESPALDO_CONFIGURADO }) : null,
      aceleracionG: evento === EVENTO_SIMULADO.CAIDA ? 3.2 : 1,
      caidaConfirmada: evento === EVENTO_SIMULADO.CAIDA,
      panico: evento === EVENTO_SIMULADO.PANICO,
    });
    return this.repositorioRikuy.registrarLectura(lectura);
  }
}
