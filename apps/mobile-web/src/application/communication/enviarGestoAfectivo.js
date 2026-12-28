import { crearEnvioGesto, ESTADO_ENVIO_GESTO, SEGUNDOS_ACUSE } from '../../domain/communication/gestosHapticos';

const esperar = (ms) => new Promise((resolver) => { setTimeout(resolver, ms); });

/**
 * Caso de uso de los gestos hápticos (Integrante 2): solicita el gesto y espera el acuse de la cápsula.
 * Avisa cada cambio de estado con `alCambiar` para que la pantalla muestre "Enviando…" y luego el resultado.
 */
export class EnviarGestoAfectivo {
  /**
   * @param {{repositorioGestos: import('../ports/gestosPorts').GestosHapticosPort, intervaloMs?: number, pausa?: (ms: number) => Promise<void>}} dependencias
   */
  constructor({ repositorioGestos, intervaloMs = 1500, pausa = esperar }) {
    if (!repositorioGestos) throw new Error('EnviarGestoAfectivo requiere repositorioGestos.');
    this.repositorioGestos = repositorioGestos;
    this.intervaloMs = intervaloMs;
    this.pausa = pausa;
  }

  /**
   * @param {{gesto: string, remitenteId: string, capsulaId: string, alCambiar?: (envio: object) => void}} entrada
   * @returns {Promise<object>} EnvioGesto final: ENTREGADO, FALLIDO, SIN_ACUSE o NO_ENVIADO.
   */
  async ejecutar({ gesto, remitenteId, capsulaId, alCambiar = () => {} }) {
    if (!remitenteId || !capsulaId) throw new Error('Se requieren remitente y cápsula para enviar un gesto.');
    alCambiar(crearEnvioGesto({ gesto, destinatarioId: capsulaId }));
    let envio = await this.repositorioGestos.solicitar({ gesto, remitenteId, capsulaId });
    alCambiar(envio);
    // Se consulta un poco más que el plazo del backend para recibir su veredicto SIN_ACUSE.
    const intentos = Math.ceil(((SEGUNDOS_ACUSE + 3) * 1000) / this.intervaloMs);
    for (let i = 0; i < intentos && !envio.terminado; i += 1) {
      await this.pausa(this.intervaloMs);
      envio = await this.repositorioGestos.consultar(envio.identificador);
      alCambiar(envio);
    }
    if (!envio.terminado) {
      envio = crearEnvioGesto({ ...envio, estado: ESTADO_ENVIO_GESTO.SIN_ACUSE });
      alCambiar(envio);
    }
    return envio;
  }
}
