import { useCallback, useEffect } from 'react';
import { REACCION } from '../../application/safety/vigilarAlertasRikuy';
import { safetyComposition } from '../../infrastructure/composition/safetyComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';
import { usePortadoraActiva } from './usePortadoraActiva.js';

/**
 * Hook global de alertas Rikuy (Integrante 2). Mientras la app está abierta escucha la cápsula:
 * a Camila le abre la cuenta regresiva si la pulsera detecta una caída, y a Mamá Elena le muestra
 * el aviso. Sólo usa acciones que el store ya tenía (setFallModal y setBanner).
 * @param {{composicion?: object}} [opciones] - Composición falsa para pruebas.
 */
export const useAlertasRikuy = ({ composicion = safetyComposition } = {}) => {
  const usuarioId = useKayraStore((s) => (s.isAuthenticated ? s.activeUserId : null));
  const rol = useKayraStore((s) => s.activeRole);
  const { nombre } = usePortadoraActiva({ composicion });
  const nombrePortadora = nombre?.split(' ')[0] || 'Camila';
  const setFallModal = useKayraStore((s) => s.setFallModal);
  const setBanner = useKayraStore((s) => s.setBanner);

  useEffect(() => {
    if (!usuarioId) return undefined;
    return composicion.vigilarAlertasRikuy.iniciar({
      usuarioId,
      rol,
      nombrePortadora,
      alReaccionar: (reaccion, alerta) => {
        if (reaccion.tipo === REACCION.CUENTA_REGRESIVA) {
          setFallModal(true, reaccion.segundos);
          return;
        }
        setBanner({ id: `rikuy-${alerta.alertaId}`, tone: reaccion.tono, title: reaccion.titulo, message: reaccion.mensaje });
      },
    });
  }, [composicion, usuarioId, rol, nombrePortadora, setFallModal, setBanner]);

  /** "Estoy bien" de la pantalla 12: cierra la alerta en Rikuy para que la familia sepa que no pasó nada. */
  const confirmarEstoyBien = useCallback(() => {
    if (!usuarioId || rol !== 'carrier') return Promise.resolve(null);
    return composicion.confirmarEstoyBien.ejecutar({ portadoraId: usuarioId }).catch(() => null);
  }, [composicion, usuarioId, rol]);

  return { confirmarEstoyBien };
};
