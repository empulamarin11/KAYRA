import { CuponBienestarCanjeado } from '../../domain/shared/domainEvents';

export const ejecutarCanjearCuponBienestar = async ({ repositorio, portadoraId, identificadorCupon }) => {
  const perfil = await repositorio.obtenerPorPortadora(portadoraId);
  perfil.canjearCupon(identificadorCupon);
  await repositorio.guardar(perfil);
  return Object.freeze({ perfil, evento: CuponBienestarCanjeado({ portadoraId, identificadorCupon }) });
};
