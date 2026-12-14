/**
 * Caso de uso que valida el comando en el dominio y delega su transporte al puerto.
 * La aplicación recibe rol e IDs españoles; la ACL del adaptador decide el JSON REST.
 */

import { crearComandoAccesible } from '../../domain/assistant/factories';
import { AsistenteOkeyKayra } from '../../domain/assistant/services';

/**
 * Orquesta la interpretación autorizada y el registro extra del comando AVISAR_CIRCULO.
 */
export class EjecutarComandoAsistente {
  /**
   * Inyecta el puerto de asistente para mantener la aplicación independiente de HTTP.
   * @param {{puertoAsistente: import('../ports/assistantPorts').AssistantGatewayPort}} dependencias - Adaptador de salida.
   */
  constructor({ puertoAsistente }) {
    if (!puertoAsistente?.interpretarComando) throw new TypeError('Se requiere AssistantGatewayPort.');
    this.puertoAsistente = puertoAsistente;
  }

  /**
   * Crea el Value Object, aplica permisos locales y solicita el resultado remoto/local.
   * @param {{rol: string, intencion: string, parametros?: object, portadoraId?: string, cuidadoraId?: string}} entrada - Datos de aplicación en español.
   * @returns {Promise<Readonly<object>>} Respuesta, evento y eventual constancia de aviso.
   */
  async ejecutar(entrada) {
    const comando = crearComandoAccesible(entrada);
    const resultadoLocal = AsistenteOkeyKayra.interpretar(comando);
    if (!resultadoLocal.respuesta.reconocida) return resultadoLocal;

    const resultado = await this.puertoAsistente.interpretarComando(comando);
    if (!resultado?.respuesta?.reconocida || comando.intencion !== 'AVISAR_CIRCULO') return resultado;

    const portadoraId = comando.portadoraId || comando.parametros.portadoraId;
    const cuidadoraId = comando.cuidadoraId || comando.parametros.cuidadoraId || null;
    const mensaje = comando.parametros.mensaje || 'Necesito apoyo, por favor.';
    if (!portadoraId) throw new TypeError('AVISAR_CIRCULO requiere portadoraId para registrar el aviso.');
    const aviso = await this.puertoAsistente.registrarAvisoRapido({ portadoraId, cuidadoraId, mensaje });
    return Object.freeze({ ...resultado, aviso });
  }
}

/**
 * Fábrica funcional del caso de uso para la raíz de composición.
 * @param {object} dependencias - Puertos de salida a inyectar.
 * @returns {EjecutarComandoAsistente} Caso de uso preparado para presentación.
 */
export const crearCasoEjecutarComandoAsistente = (dependencias) => new EjecutarComandoAsistente(dependencias);
