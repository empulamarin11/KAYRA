import { crearVinculoFamiliar } from '../../domain/identity/factories';
import { VinculoFamiliarCreado } from '../../domain/shared/domainEvents';

export const ejecutarCrearVinculoFamiliar = async ({ repositorio, datos }) => {
  const vinculo = crearVinculoFamiliar(datos);
  await repositorio.guardar(vinculo);
  return Object.freeze({ vinculo, evento: VinculoFamiliarCreado({ identificador: vinculo.identificador.valor }) });
};
