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
   * Distingue backend apagado o ruta aún no integrada de errores funcionales reales.
   * @param {Error} error - Fallo de fetch o respuesta HTTP.
   * @returns {boolean} Verdadero cuando el respaldo local debe activarse.
   */
  _debeUsarRespaldo(error) {
    return [404, 405].includes(error?.status) || ['TypeError', 'AbortError', 'NetworkError'].includes(error?.name);
  }

  /**
   * Interpreta comandos por REST; el respaldo local aplica exactamente el mismo catálogo de dominio.
   * @param {import('../../domain/assistant/valueObjects').ComandoAccesible} comando - Comando español inmutable.
   * @returns {Promise<Readonly<object>>} Resultado español remoto o calculado localmente.
   */
  async interpretarComando(comando) {
    const payload = traducirComandoAlTransporte(comando);
    try {
      const respuesta = await this._solicitar('/assistant/commands', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return traducirRespuestaComandoAlDominio(respuesta);
    } catch (error) {
      // 403/422 expresan una decisión del dominio; no deben ocultarse como falta de conectividad.
      if ([403, 422].includes(error?.status)) {
        const resultado = traducirRespuestaComandoAlDominio(error.payload);
        if (resultado?.respuesta) return resultado;
      }
      if (!this._debeUsarRespaldo(error)) throw error;
      return AsistenteOkeyKayra.interpretar(comando);
    }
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
    try {
      const respuesta = await this._solicitar('/assistant/quick-alert', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return traducirAvisoAlDominio(respuesta);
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
      return Object.freeze({
        registrado: false,
        pendiente: guardado,
        portadoraId: aviso.portadoraId,
        cuidadoraId: aviso.cuidadoraId || null,
        mensaje: guardado
          ? 'Aviso guardado localmente y pendiente de sincronización; no se ha enviado SMS.'
          : 'No fue posible registrar el aviso; no se ha enviado SMS.',
      });
    }
  }
}
