/**
 * Puerto de salida de los gestos hápticos. El caso de uso EnviarGestoAfectivo depende de este
 * contrato; GestosApiAdapter lo implementa contra el backend /rikuy/gestos.
 */
const noImplementado = (metodo) => {
  throw new Error(`GestosHapticosPort.${metodo} debe implementarse en infraestructura.`);
};

export class GestosHapticosPort {
  /** Pide a Rikuy que la cápsula vibre. Devuelve un EnvioGesto en estado SOLICITADO o NO_ENVIADO. */
  async solicitar() { noImplementado('solicitar'); }

  /** Estado actual de un envío (el backend lo pasa a SIN_ACUSE si venció el tiempo). */
  async consultar() { noImplementado('consultar'); }
}
