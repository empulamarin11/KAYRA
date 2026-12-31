/**
 * Servicio de dominio del asistente: aplica el catálogo cerrado sin red ni almacenamiento.
 * El agregado recibe ComandoAccesible español y devuelve respuesta y evento inmutables.
 */

import { ComandoAccesible, COMANDOS_POR_ROL, crearRespuestaAccesible } from './valueObjects';
import { ComandoAccesibleInterpretado, ComandoRechazado } from './domainEvents';
import { BIBLIOTECA_SINONIMOS_VOZ, normalizarFraseVoz, resolverIntencionPorVoz } from './sinonimosVoz';

export { BIBLIOTECA_SINONIMOS_VOZ, normalizarFraseVoz, resolverIntencionPorVoz };

/** Acciones internas autorizadas por cada intención del catálogo del producto. */
const accionesPorIntencion = Object.freeze({
  VOLVER_A_CASA: 'solicitarRegresoSeguro',
  NECESITO_CALMA: 'iniciarApoyoDeCalma',
  AVISAR_CIRCULO: 'registrarAvisoRapidoCirculo',
  MODO_SILENCIOSO: 'activarModoSilencioso',
  VER_UBICACION: 'consultarUbicacion',
  ENVIAR_ABRAZO: 'enviarAbrazo',
  ENVIAR_BESO: 'enviarBeso',
  REVISAR_SOLICITUDES: 'revisarSolicitudes',
  SOLICITAR_LLAMADA: 'solicitarLlamada',
});

/**
 * Servicio de dominio sin estado que reconoce solo las intenciones permitidas para el rol.
 */
export class AsistenteOkeyKayra {
  /**
   * Aplica el catálogo por rol y omite identificadores y parámetros en el evento resultante.
   * @param {ComandoAccesible} comando - Intención y contexto ya validados por una fábrica.
   * @returns {Readonly<object>} Resultado con `evento` y `respuesta` inmutables.
   */
  static interpretar(comando) {
    if (!(comando instanceof ComandoAccesible)) {
      throw new TypeError('AsistenteOkeyKayra requiere un ComandoAccesible.');
    }
    const conocidos = Object.values(COMANDOS_POR_ROL).flat();
    if (!conocidos.includes(comando.intencion)) {
      const evento = ComandoRechazado({
        rol: comando.rol,
        intencion: comando.intencion,
        motivo: 'comando_desconocido',
      });
      return Object.freeze({
        evento,
        respuesta: crearRespuestaAccesible({ reconocida: false, mensaje: 'El comando no está disponible.' }),
      });
    }
    if (!COMANDOS_POR_ROL[comando.rol].includes(comando.intencion)) {
      const evento = ComandoRechazado({
        rol: comando.rol,
        intencion: comando.intencion,
        motivo: 'rol_sin_permiso',
      });
      return Object.freeze({
        evento,
        respuesta: crearRespuestaAccesible({ reconocida: false, mensaje: 'Tu rol no tiene permiso para este comando.' }),
      });
    }
    const evento = ComandoAccesibleInterpretado({ rol: comando.rol, intencion: comando.intencion });
    return Object.freeze({
      evento,
      respuesta: crearRespuestaAccesible({
        reconocida: true,
        mensaje: 'Comando accesible reconocido.',
        accion: accionesPorIntencion[comando.intencion],
      }),
    });
  }

  /**
   * Traduce una frase natural en español a la intención permitida para el rol indicado.
   * @param {string} frase - Expresión de voz o texto libre.
   * @param {'Portadora'|'Cuidadora'} rol - Rol activo en el asistente.
   * @returns {Readonly<object>|null} Coincidencia de intención o `null` si no se reconoce.
   */
  static interpretarFrase(frase, rol = 'Portadora') {
    return resolverIntencionPorVoz(frase, rol);
  }
}
