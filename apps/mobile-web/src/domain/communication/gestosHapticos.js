/**
 * Gestos hápticos (Integrante 2): toque de calma, abrazo y beso que vibran en la pulsera.
 * Regla clave: un gesto sólo está ENTREGADO cuando la cápsula envía su acuse. Mientras tanto
 * está SOLICITADO, y si el acuse no llega a tiempo queda SIN_ACUSE (nunca se afirma que "vibró").
 */
import { crearGestoAfectivo } from './valueObjects';

export const GESTO = Object.freeze({ TOQUE_CALMA: 'TOQUE_CALMA', ABRAZO: 'ABRAZO', BESO: 'BESO' });

export const ESTADO_ENVIO_GESTO = Object.freeze({
  SOLICITADO: 'solicitado',
  ENTREGADO: 'entregado',
  FALLIDO: 'fallido',
  SIN_ACUSE: 'sin_acuse',
  // La app no pudo hablar con Rikuy (sin red o pulsera nunca conectada): el gesto no salió.
  NO_ENVIADO: 'no_enviado',
});

const FINALES = Object.freeze([ESTADO_ENVIO_GESTO.ENTREGADO, ESTADO_ENVIO_GESTO.FALLIDO, ESTADO_ENVIO_GESTO.SIN_ACUSE, ESTADO_ENVIO_GESTO.NO_ENVIADO]);

/** Segundos que la cápsula tiene para confirmar (igual que el backend). */
export const SEGUNDOS_ACUSE = 15;

/** Objeto de valor EnvioGestoHaptico tal como lo ve la app. */
export const crearEnvioGesto = ({ identificador = null, gesto, estado = ESTADO_ENVIO_GESTO.SOLICITADO, destinatarioId = null, motivoFallo = null, solicitadoEn = null, confirmadoEn = null }) => {
  const valorGesto = crearGestoAfectivo(gesto).valor;
  const valorEstado = Object.values(ESTADO_ENVIO_GESTO).includes(estado) ? estado : ESTADO_ENVIO_GESTO.SOLICITADO;
  return Object.freeze({
    identificador,
    gesto: valorGesto,
    estado: valorEstado,
    destinatarioId,
    motivoFallo,
    solicitadoEn,
    confirmadoEn,
    terminado: FINALES.includes(valorEstado),
    entregado: valorEstado === ESTADO_ENVIO_GESTO.ENTREGADO,
  });
};
