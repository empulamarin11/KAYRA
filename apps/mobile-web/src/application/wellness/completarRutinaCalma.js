import { CalculadorCalma } from '../../domain/wellness/services';
import { RutinaCalmaCompletada } from '../../domain/shared/domainEvents';

export const ejecutarCompletarRutinaCalma = async ({ repositorio, portadoraId, rutina }) => {
  const perfil = await repositorio.obtenerPorPortadora(portadoraId);
  const resultado = CalculadorCalma.completarRutina(perfil, rutina);
  await repositorio.guardar(perfil);
  return Object.freeze({ perfil, evento: RutinaCalmaCompletada({ portadoraId, puntos: resultado.puntos }) });
};
