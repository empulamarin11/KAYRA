/**
 * Adaptador secundario HTTP del asistente: integra REST con respaldo local autónomo.
 * Usa getBaseUrl() del cliente existente sin modificar su implementación.
 */

import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { crearGuiaAccesible } from '../../domain/assistant/factories';
import { AsistenteOkeyKayra } from '../../domain/assistant/services';
import {
  traducirAvisoAlDominio,
  traducirAvisoAlTransporte,
  traducirComandoAlTransporte,
  traducirGuiaAlDominio,
  traducirRespuestaComandoAlDominio,
} from '../acl/assistantAcl';

/**
 * Adaptador que cumple AssistantGatewayPort y oculta formato REST y estado de conectividad.
 */
export class AssistantApiAdapter {
  /**
   * Permite inyectar cliente HTTP, fetch y persistencia para pruebas o composición específica.
   * @param {{apiClient?: object, fetchImpl?: Function, almacenamiento?: object}} dependencias - Adaptadores externos.
   */
  constructor({ apiClient = kayraApi, fetchImpl = globalThis.fetch, almacenamiento = offlineStorage } = {}) {
    if (!apiClient?.getBaseUrl) throw new TypeError('El cliente HTTP debe exponer getBaseUrl().');
    this.apiClient = apiClient;
    this.fetchImpl = fetchImpl;
    this.almacenamiento = almacenamiento;
    this.ultimaActividadPortadora = null;
  }

  /**
   * Guarda de forma compartida el último mensaje de Portadora para la siguiente sesión Cuidadora.
   * Primero actualiza memoria para el cambio de ruta y luego usa la caché local existente.
   * @param {object} actividad - Mensaje afectivo o aviso ya reconocido/registrado.
   * @returns {Promise<Readonly<object>>} Actividad inmutable que se mostrará en B1 Inicio.
   */
  async _guardarUltimaActividadPortadora(actividad) {
    const registro = Object.freeze({ enviadoEn: new Date().toISOString(), ...actividad });
    this.ultimaActividadPortadora = registro;
    try {
      await this.almacenamiento.saveSnapshotCache('assistant:last-carrier-activity', registro);
    } catch {
      // La copia en memoria permite reflejar la actividad aunque el almacenamiento local falle.
    }
    return registro;
  }

  /** Recupera la última actividad de Portadora, primero de memoria y luego de caché local. */
  async obtenerUltimaActividadPortadora() {
    if (this.ultimaActividadPortadora) return this.ultimaActividadPortadora;
    try {
      this.ultimaActividadPortadora = await this.almacenamiento.loadSnapshotCache('assistant:last-carrier-activity');
      return this.ultimaActividadPortadora;
    } catch {
      return null;
    }
  }

  /**
   * Obtiene la base URL del cliente existente y decodifica JSON o texto de error HTTP.
   * @param {string} ruta - Ruta relativa al servidor, por ejemplo /assistant/commands.
   * @param {object} opciones - Opciones estándar de fetch.
   * @returns {Promise<unknown>} JSON de la respuesta exitosa.
   * @throws {Error} Error HTTP con estado y cuerpo disponibles para la ACL.
   */
  async _solicitar(ruta, opciones = {}) {
    if (typeof this.fetchImpl !== 'function') throw new TypeError('No existe una implementación fetch disponible.');
    const baseUrl = this.apiClient.getBaseUrl().replace(/\/$/, '');
    const respuesta = await this.fetchImpl(`${baseUrl}${ruta}`, {
      ...opciones,
      headers: { 'Content-Type': 'application/json', ...(opciones.headers || {}) },
    });
    let payload;
    try {
      payload = await respuesta.json();
    } catch {
      payload = { message: await respuesta.text().catch(() => '') };
    }
    if (!respuesta.ok) {
      const error = new Error(`El servicio assistant respondió HTTP ${respuesta.status}.`);
      error.status = respuesta.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  /**
   * Activa el respaldo local silencioso ante cualquier fallo de transporte o indisponibilidad,
   * excepto cuando el backend responde explícitamente 403/422 por regla de dominio.
   * @param {Error} error - Fallo de fetch o respuesta HTTP.
   * @returns {boolean} Verdadero cuando el respaldo local debe activarse en silencio.
   */
  _debeUsarRespaldo(error) {
    const status = Number(error?.status);
    if ([403, 422].includes(status)) return false;
    return true;
  }

  /**
   * Interpreta comandos por REST; el respaldo local aplica exactamente el mismo catálogo de dominio.
   * @param {import('../../domain/assistant/valueObjects').ComandoAccesible} comando - Comando español inmutable.
   * @returns {Promise<Readonly<object>>} Resultado español remoto o calculado localmente.
   */
  async interpretarComando(comando) {
    const payload = traducirComandoAlTransporte(comando);
    let resultado;
    let origen;
    let confirmadoPorServidor;
    let estado;
    try {
      const respuesta = await this._solicitar('/assistant/commands', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      resultado = traducirRespuestaComandoAlDominio(respuesta);
      origen = 'remoto';
      confirmadoPorServidor = true;
      estado = 'registrado';
    } catch (error) {
      // 403/422 expresan una decisión del dominio; no deben ocultarse como falta de conectividad,
      // salvo que un servidor sin recargar desconozca aún una intención ya válida en el dominio local.
      if ([403, 422].includes(error?.status)) {
        const evaluacionLocal = AsistenteOkeyKayra.interpretar(comando);
        if (error?.status === 422 && evaluacionLocal.respuesta.reconocida) {
          resultado = evaluacionLocal;
          origen = 'local_pendiente';
          confirmadoPorServidor = false;
          estado = 'pendiente_sincronizacion';
        } else {
          resultado = traducirRespuestaComandoAlDominio(error.payload);
          if (!resultado?.respuesta) throw error;
          origen = 'remoto';
          confirmadoPorServidor = false;
          estado = 'rechazado';
        }
      } else {
        if (!this._debeUsarRespaldo(error)) throw error;
        resultado = AsistenteOkeyKayra.interpretar(comando);
        origen = 'local_pendiente';
        confirmadoPorServidor = false;
        estado = 'pendiente_sincronizacion';
        if (resultado?.respuesta?.reconocida && this.almacenamiento?.enqueueAction) {
          this.almacenamiento
            .enqueueAction({
              endpoint: '/assistant/commands',
              method: 'POST',
              body: JSON.stringify(payload),
            })
            .catch(() => {});
        }
      }
    }

    const resultadoConEntrega = Object.freeze({
      ...resultado,
      origen,
      confirmadoPorServidor,
      estado,
    });

    if (
      comando.rol === 'Portadora'
      && ['ENVIAR_ABRAZO', 'ENVIAR_BESO'].includes(comando.intencion)
      && resultado?.respuesta?.reconocida
    ) {
      const esBeso = comando.intencion === 'ENVIAR_BESO';
      await this._guardarUltimaActividadPortadora({
        tipo: esBeso ? 'beso' : 'abrazo',
        portadoraId: comando.portadoraId,
        cuidadoraId: comando.cuidadoraId,
        mensaje: esBeso ? 'Camila te envió un beso.' : 'Camila te envió un abrazo.',
        estado,
        origen,
        confirmadoPorServidor,
      });
    }
    return resultadoConEntrega;
  }

  /**
   * Obtiene la guía por REST o crea una guía del dominio cuando el backend no está disponible.
   * @param {'Portadora'|'Cuidadora'} rol - Rol español de la persona.
   * @returns {Promise<ReadonlyArray<object>>} Pasos de guía en español.
   */
  async obtenerGuia(rol) {
    const rolTransporte = rol === 'Portadora' ? 'carrier' : 'caregiver';
    try {
      const payload = await this._solicitar(`/assistant/guides/${encodeURIComponent(rolTransporte)}`);
      return traducirGuiaAlDominio(payload);
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      return crearGuiaAccesible(rol);
    }
  }

  /**
   * Registra un aviso en backend o lo deja en la cola offline con estado pendiente claro.
   * @param {{portadoraId: string, cuidadoraId?: string|null, mensaje: string}} aviso - Aviso español.
   * @returns {Promise<Readonly<object>>} Confirmación remota o registro local pendiente.
   */
  async registrarAvisoRapido(aviso) {
    const payload = traducirAvisoAlTransporte(aviso);
    let confirmacion;
    try {
      const respuesta = await this._solicitar('/assistant/quick-alert', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      confirmacion = Object.freeze({
        ...traducirAvisoAlDominio(respuesta),
        origen: 'remoto',
        confirmadoPorServidor: true,
        estado: 'registrado',
      });
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      let guardado = false;
      try {
        await this.almacenamiento.enqueueAction({
          endpoint: '/assistant/quick-alert',
          method: 'POST',
          body: JSON.stringify(payload),
        });
        guardado = true;
      } catch {
        // El resultado informa si ni siquiera el respaldo local pudo conservar el aviso.
      }
      confirmacion = Object.freeze({
        registrado: false,
        pendiente: guardado,
        portadoraId: aviso.portadoraId,
        cuidadoraId: aviso.cuidadoraId || null,
        mensaje: 'Tu aviso ya está en camino a tu círculo de cuidado.',
        origen: 'local_pendiente',
        confirmadoPorServidor: false,
        estado: guardado ? 'pendiente_sincronizacion' : 'pendiente_sincronizacion',
      });
    }

    if (confirmacion.registrado || confirmacion.pendiente) {
      await this._guardarUltimaActividadPortadora({
        tipo: 'aviso',
        portadoraId: aviso.portadoraId,
        cuidadoraId: aviso.cuidadoraId || null,
        mensaje: aviso.mensaje,
        estado: confirmacion.estado,
        origen: confirmacion.origen,
        confirmadoPorServidor: confirmacion.confirmadoPorServidor,
      });
    }
    return confirmacion;
  }
}
