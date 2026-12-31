import { useCallback, useEffect, useState } from 'react';
import { ESTADO_GPS } from '../../application/safety/compartirUbicacionTelefono';
import { safetyComposition } from '../../infrastructure/composition/safetyComposition';
import { usePortadoraActiva } from './usePortadoraActiva.js';

/**
 * Hook del GPS del celular (Integrante 2). Prende o apaga el envío de la ubicación real de la
 * Portadora a Rikuy. Al salir de la pantalla sigue enviando: sólo se apaga con el botón.
 * @param {{composicion?: object}} [opciones] - Composición falsa para pruebas.
 */
export const useGpsTelefono = ({ composicion = safetyComposition } = {}) => {
  const { portadoraId } = usePortadoraActiva({ composicion });
  const caso = composicion.compartirUbicacionTelefono;
  const [estado, setEstado] = useState(caso?.estado ?? { fase: ESTADO_GPS.APAGADO, precisionMetros: null });

  useEffect(() => (caso ? caso.observar(setEstado) : undefined), [caso]);

  const activo = estado.fase === ESTADO_GPS.ACTIVO || estado.fase === ESTADO_GPS.BUSCANDO;
  const alternar = useCallback(() => {
    if (!caso || !portadoraId) return;
    if (activo) caso.detener();
    else caso.iniciar({ portadoraId }).catch(() => {});
  }, [caso, portadoraId, activo]);

  return { ...estado, activo, alternar };
};
