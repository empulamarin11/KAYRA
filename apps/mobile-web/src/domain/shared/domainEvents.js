/** Crea eventos de dominio inmutables con un sobre común y carga específica. */
const congelarProfundo = (valor) => {
  if (!valor || typeof valor !== 'object' || Object.isFrozen(valor)) return valor;
  Object.values(valor).forEach(congelarProfundo);
  return Object.freeze(valor);
};
const evento = (tipo, carga, ocurridoEn = new Date().toISOString()) => congelarProfundo({ tipo, carga: { ...carga }, ocurridoEn });
export const VinculoFamiliarCreado = (carga) => evento('VinculoFamiliarCreado', carga);
export const AlertaWatchdogActivada = (carga) => evento('AlertaWatchdogActivada', carga);
export const GestoAfectivoEnviado = (carga) => evento('GestoAfectivoEnviado', carga);
export const MensajeMultimodalCompartido = (carga) => evento('MensajeMultimodalCompartido', carga);
export const RutinaCalmaCompletada = (carga) => evento('RutinaCalmaCompletada', carga);
export const CuponBienestarCanjeado = (carga) => evento('CuponBienestarCanjeado', carga);
