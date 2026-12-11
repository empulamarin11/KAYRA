import { kayraApi } from './kayraApiClient';

/** ACL entre el agregado español y el contrato HTTP heredado del backend. */
export class VinculoFamiliarApiRepository {
  async guardar(vinculo) {
    const resultado = await kayraApi.linkIds(vinculo.portadora.identificador.valor, vinculo.cuidadora.identificador.valor);
    return Object.freeze({ ...resultado, identificadorVinculo: vinculo.identificador.valor });
  }
  async obtenerPorIdentificador(identificador) {
    const snapshot = await kayraApi.getSnapshot(identificador);
    return Object.freeze({ portadora: snapshot.carrier, cuidadora: snapshot.caregiver, consentimiento: snapshot.consent });
  }
}
