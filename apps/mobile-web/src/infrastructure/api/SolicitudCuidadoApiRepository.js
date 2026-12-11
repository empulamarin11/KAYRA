import { kayraApi } from './kayraApiClient';

export class SolicitudCuidadoApiRepository {
  async guardar(solicitud) {
    return kayraApi.sendCareRequest(solicitud.portadoraId, solicitud.motivo, undefined, undefined, '');
  }
  async listarPendientes(portadoraId) {
    const snapshot = await kayraApi.getSnapshot(portadoraId);
    return snapshot.care_requests.filter((solicitud) => solicitud.status === 'pending');
  }
}
