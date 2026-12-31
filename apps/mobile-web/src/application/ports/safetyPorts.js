/**
 * Puertos de salida del contexto safety / Rikuy.
 * Los casos de uso dependen de estos contratos; RikuyApiAdapter los implementa en infraestructura.
 */

const noImplementado = (puerto, metodo) => {
  throw new Error(`${puerto}.${metodo} debe implementarse en infraestructura.`);
};

export class RikuyRepositoryPort {
  /** Estado de la cápsula: posición, sensores y continuidad. null si aún no envió telemetría. */
  async obtenerEstadoCapsula() { noImplementado('RikuyRepositoryPort', 'obtenerEstadoCapsula'); }

  /** Geocercas activas de una Portadora como entidades Geocerca del dominio. */
  async listarGeocercas() { noImplementado('RikuyRepositoryPort', 'listarGeocercas'); }

  /**
   * Envía una lectura de la cápsula (real o simulada) al backend Rikuy.
   * @returns {Promise<{enviado: boolean, lecturaId: string}>} enviado=false si Rikuy no está disponible.
   */
  async registrarLectura() { noImplementado('RikuyRepositoryPort', 'registrarLectura'); }

  /**
   * La Portadora confirmó "Estoy bien": cierra en Rikuy su alerta de caída abierta.
   * @returns {Promise<{cancelada: boolean, alertaId: string|null}>} cancelada=false si no había alerta o no hay conexión.
   */
  async cancelarCaida() { noImplementado('RikuyRepositoryPort', 'cancelarCaida'); }

  /**
   * Portadora que cuida una Cuidadora con cuenta nueva (vínculo activo por código KRY-…).
   * @returns {Promise<{id: string, nombre: string}|null>} la Portadora, o null si no hay vínculo o no hay conexión.
   */
  async buscarPortadoraVinculada() { noImplementado('RikuyRepositoryPort', 'buscarPortadoraVinculada'); }
}

export class AlertasRikuyPort {
  /**
   * Escucha en vivo las alertas de la cápsula para una persona (Portadora o Cuidadora).
   * @param {string} usuarioId - ID de quien escucha (RKY-… o FAM-…).
   * @param {(alerta: Readonly<object>) => void} alRecibir - Recibe cada AlertaRikuy ya traducida.
   * @returns {() => void} Función para dejar de escuchar.
   */
  suscribir() { noImplementado('AlertasRikuyPort', 'suscribir'); }

  /**
   * Avisa en vivo cada vez que la cápsula manda una lectura nueva (posición, pulso o señal),
   * para que el mapa se actualice al instante sin esperar al siguiente refresco.
   * @param {string} usuarioId - ID de quien escucha (RKY-… o FAM-…).
   * @param {(aviso: {portadoraId: string, evento: string}) => void} alLlegar - Recibe cada aviso.
   * @returns {() => void} Función para dejar de escuchar.
   */
  escucharLecturas() { noImplementado('AlertasRikuyPort', 'escucharLecturas'); }
}

export class UbicacionTelefonoPort {
  /**
   * Pide permiso para usar la ubicación del celular mientras la app está abierta.
   * @returns {Promise<boolean>} true si la persona dio permiso.
   */
  async pedirPermiso() { noImplementado('UbicacionTelefonoPort', 'pedirPermiso'); }

  /**
   * Sigue la posición del celular en tiempo real.
   * @param {(posicion: {latitud: number, longitud: number, precisionMetros: number|null, registradaEn: string}) => void} alCambiar
   * @param {(error: Error) => void} alFallar
   * @returns {Promise<() => void>} Función para dejar de seguir.
   */
  async seguir() { noImplementado('UbicacionTelefonoPort', 'seguir'); }
}
