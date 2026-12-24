import { EvaluadorWatchdog } from '../../domain/safety/services';
import { AlertaWatchdogActivada } from '../../domain/shared/domainEvents';

/**
 * Registra una lectura YA traducida al lenguaje Rikuy. La traducción del protocolo del
 * ESP32 vive en la ACL de infraestructura (CapsulaIoTApiRepository), no en el dominio.
 */
export const ejecutarRegistrarTelemetria = async ({ repositorio, portadoraId, telemetria }) => {
  const capsula = await repositorio.obtenerPorPortadora(portadoraId);
  capsula.registrarLatido(telemetria);
  await repositorio.registrarTelemetria(capsula);
  const resultado = EvaluadorWatchdog.evaluar(capsula);
  return Object.freeze({ capsula, evento: resultado.alerta ? AlertaWatchdogActivada({ portadoraId, segundosSinLatido: resultado.segundosSinLatido }) : null });
};
