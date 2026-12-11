import { adaptarLecturaHardware, EvaluadorWatchdog } from '../../domain/safety/services';
import { AlertaWatchdogActivada } from '../../domain/shared/domainEvents';

export const ejecutarRegistrarTelemetria = async ({ repositorio, portadoraId, lecturaHardware }) => {
  const capsula = await repositorio.obtenerPorPortadora(portadoraId);
  capsula.registrarLatido(adaptarLecturaHardware(lecturaHardware));
  await repositorio.registrarTelemetria(capsula);
  const resultado = EvaluadorWatchdog.evaluar(capsula);
  return Object.freeze({ capsula, evento: resultado.alerta ? AlertaWatchdogActivada({ portadoraId, segundosSinLatido: resultado.segundosSinLatido }) : null });
};
