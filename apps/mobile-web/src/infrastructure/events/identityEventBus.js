/**
 * Publicador de eventos de identidad. Implementa IdentityEventPublisherPort.
 * Entrega los eventos ya confirmados a quienes se suscriban (por ejemplo, la UI o un
 * puente WebSocket). Un suscriptor que falla no impide que los demás reciban el evento.
 */

/**
 * Bus de eventos en memoria para el contexto de identidad.
 */
export class IdentityEventBus {
  constructor() {
    this._suscriptores = new Set();
    this._historial = [];
  }

  /**
   * Registra una función que recibirá cada evento publicado.
   * @param {(evento: object) => void} manejador
   * @returns {() => void} Función para cancelar la suscripción.
   */
  suscribir(manejador) {
    if (typeof manejador !== 'function') throw new TypeError('El suscriptor debe ser una función.');
    this._suscriptores.add(manejador);
    return () => this._suscriptores.delete(manejador);
  }

  /**
   * Publica eventos inmutables de identidad.
   * @param {ReadonlyArray<object>} eventos
   * @returns {Promise<number>} Cantidad de eventos publicados.
   */
  async publicar(eventos = []) {
    const lista = Array.isArray(eventos) ? eventos : [eventos];
    lista.forEach((evento) => {
      if (!evento?.tipo) return;
      this._historial = [...this._historial.slice(-49), evento];
      this._suscriptores.forEach((manejador) => {
        try {
          manejador(evento);
        } catch {
          // Un suscriptor con error no bloquea al resto.
        }
      });
    });
    return lista.length;
  }

  /** Últimos eventos publicados (máximo 50), útil para depurar o pruebas. */
  historial() {
    return Object.freeze([...this._historial]);
  }
}

/** Instancia compartida para toda la app. */
export const identityEventBus = new IdentityEventBus();