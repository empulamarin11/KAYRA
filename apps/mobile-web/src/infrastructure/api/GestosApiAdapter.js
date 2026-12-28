/**
 * Cliente API de gestos hápticos (Integrante 2). Implementa GestosHapticosPort contra /rikuy/gestos
 * e incluye su ACL: traduce el JSON del backend a EnvioGesto del dominio.
 */
import { kayraApi } from './kayraApiClient';
import { GestosHapticosPort } from '../../application/ports/gestosPorts';
import { crearEnvioGesto, ESTADO_ENVIO_GESTO } from '../../domain/communication/gestosHapticos';

// ============================================================ ACL
export const envioDesdeRikuy = (json) => crearEnvioGesto({
  identificador: json.id,
  gesto: json.gesto,
  estado: json.estado,
  destinatarioId: json.destinatario_id,
  motivoFallo: json.motivo_fallo,
  solicitadoEn: json.solicitado_en,
  confirmadoEn: json.confirmado_en,
});

const esHttp = (error, codigo) => new RegExp(`^HTTP ${codigo}`).test(String(error?.message ?? ''));
const esErrorDeRed = (error) => error?.name === 'AbortError' || !/^HTTP \d{3}/.test(String(error?.message ?? ''));

// ============================================================ adaptador
export class GestosApiAdapter extends GestosHapticosPort {
  constructor({ apiClient = kayraApi } = {}) {
    super();
    this.apiClient = apiClient;
  }

  async solicitar({ gesto, remitenteId, capsulaId }) {
    try {
      const json = await this.apiClient.request('/rikuy/gestos', {
        method: 'POST',
        body: JSON.stringify({ gesto, remitente_id: remitenteId, capsula_id: capsulaId }),
      });
      return envioDesdeRikuy(json);
    } catch (error) {
      // 404: Rikuy no publicado o la pulsera aún no se conectó. Sin red: tampoco salió.
      if (esHttp(error, 404) || esErrorDeRed(error)) {
        return crearEnvioGesto({ gesto, estado: ESTADO_ENVIO_GESTO.NO_ENVIADO, destinatarioId: capsulaId, motivoFallo: 'La pulsera no está conectada.' });
      }
      throw error;
    }
  }

  async consultar(identificador) {
    return envioDesdeRikuy(await this.apiClient.request(`/rikuy/gestos/${encodeURIComponent(identificador)}`));
  }
}
