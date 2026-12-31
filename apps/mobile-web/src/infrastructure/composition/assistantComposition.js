/**
 * Raíz de composición del asistente: construye adaptadores y los inyecta en casos de uso.
 * La presentación recibe capacidades listas sin conocer REST, ACL ni almacenamiento.
 */

import { EjecutarComandoAsistente } from '../../application/assistant/ejecutarComandoAsistente.js';
import { ObtenerGuiaAsistente } from '../../application/assistant/obtenerGuiaAsistente.js';
import { GestionarCirculoCuidado } from '../../application/assistant/gestionarCirculoCuidado.js';
import { VincularNuevaPortadoraB3 } from '../../application/assistant/vincularNuevaPortadoraB3.js';
import { CambiarTemaConsolaCuidadora } from '../../application/assistant/cambiarTemaConsolaCuidadora.js';
import { AssistantApiAdapter } from '../api/AssistantApiAdapter.js';
import { CircleIdentityApiAdapter } from '../api/CircleIdentityApiAdapter.js';
import { useKayraStore } from '../storage/useKayraStore.js';

/**
 * Construye un grafo de objetos con puertos inyectados para presentación o pruebas.
 * @param {{apiClient?: object, fetchImpl?: Function, almacenamiento?: object, obtenerContextoAsistente?: Function, obtenerEstadoContextualAsistente?: Function}} dependencias - Adaptadores opcionales.
 * @returns {Readonly<object>} Casos de uso y adaptadores listos para invocarse.
 */
export const crearComposicionAsistente = (dependencias = {}) => {
  const puertoAsistente = new AssistantApiAdapter(dependencias);
  const identidadCirculo = new CircleIdentityApiAdapter(dependencias);
  const puertoGestionCirculo = identidadCirculo;
  const puertoPreferenciasTema = identidadCirculo;

  return Object.freeze({
    puertoAsistente,
    puertoGestionCirculo,
    puertoPreferenciasTema,
    /**
     * Provee identidades de dominio a los casos de uso sin filtrar el store a la presentación.
     * Puede reemplazarse en pruebas con `obtenerContextoAsistente` inyectado en dependencias.
     */
    obtenerContextoAsistente: dependencias.obtenerContextoAsistente || (() => {
      const snapshot = useKayraStore.getState().snapshot;
      return Object.freeze({
        portadoraId: snapshot.carrier.unique_id,
        cuidadoraId: snapshot.caregiver.unique_id,
        nombrePortadora: snapshot.carrier.full_name,
        nombreCuidadora: snapshot.caregiver.full_name,
        generoPortadora: snapshot.carrier?.genero || snapshot.carrier?.gender || snapshot.carrier?.sexo || null,
        generoCuidadora: snapshot.caregiver?.genero || snapshot.caregiver?.gender || snapshot.caregiver?.sexo || null,
      });
    }),
    /**
     * Proyecta en solo lectura el estado público disponible (check-in emocional, solicitudes
     * pendientes, retos/cupones y batería) para consultas contextuales por reglas locales,
     * sin duplicar lógica de otros contextos ni acoplar la vista al store.
     */
    obtenerEstadoContextualAsistente: dependencias.obtenerEstadoContextualAsistente || (() => {
      const snapshot = useKayraStore.getState().snapshot;
      const solicitudes = Array.isArray(snapshot?.care_requests) ? snapshot.care_requests : [];
      const solicitudesPendientes = solicitudes.filter((item) => item?.status === 'pending');
      const insignias = Array.isArray(snapshot?.gamification?.badges)
        ? snapshot.gamification.badges
        : [];
      const retosPendientes = insignias
        .filter((item) => !item?.unlocked)
        .map((item) => item?.title)
        .filter(Boolean);
      const puntosCalma = Number(snapshot?.gamification?.calm_points ?? 0);
      const metaSemanal = Number(snapshot?.gamification?.weekly_goal ?? 300);
      const cofreDesbloqueado = Boolean(
        snapshot?.gamification?.chest_unlocked || puntosCalma >= metaSemanal,
      );
      const cofreAbierto = Boolean(snapshot?.gamification?.chest_opened);

      return Object.freeze({
        nombrePortadora: snapshot?.carrier?.full_name || 'Camila',
        nombreCuidadora: snapshot?.caregiver?.full_name || 'Mamá Elena',
        emocionReciente: snapshot?.latest_emotion || 'Tranquila',
        bateriaPorcentaje: Number(
          snapshot?.telemetry?.battery_percent ?? snapshot?.watchdog?.battery_percent ?? 100,
        ),
        ubicacionEtiqueta:
          snapshot?.telemetry?.location_label
          || snapshot?.watchdog?.last_location?.label
          || 'su zona habitual',
        estadoSenalPulsera: snapshot?.watchdog?.status || 'online',
        estadoKawsay: snapshot?.kawsay?.status || 'stable',
        comparteBiometria: snapshot?.consent?.share_biometrics_and_kawsay !== false,
        comparteUbicacion: snapshot?.consent?.share_realtime_location !== false,
        solicitudesPendientesCount: solicitudesPendientes.length,
        ultimaSolicitudTipo: solicitudesPendientes[0]?.request_type || null,
        puntosCalma,
        metaSemanal,
        puntosFaltantes: Math.max(0, metaSemanal - puntosCalma),
        rachaDias: Number(snapshot?.gamification?.streak_days ?? 0),
        cuponDisponible: cofreDesbloqueado && !cofreAbierto,
        cofreDesbloqueado,
        cofreAbierto,
        retosPendientes: Object.freeze(retosPendientes),
      });
    }),
    /** Consulta por composition la última actividad de Portadora guardada por el adaptador. */
    obtenerUltimaActividadAsistente: () => puertoAsistente.obtenerUltimaActividadPortadora(),
    /** Consulta en caché la colección de IDs vinculados a una Cuidadora. */
    listarPulserasVinculadas: (cuidadoraId, pulseraActual) => identidadCirculo.listarPulserasVinculadas(cuidadoraId, pulseraActual),
    ejecutarComandoAsistente: new EjecutarComandoAsistente({ puertoAsistente }),
    obtenerGuiaAsistente: new ObtenerGuiaAsistente({ puertoAsistente }),
    gestionarCirculoCuidado: new GestionarCirculoCuidado({ puertoGestionCirculo }),
    vincularNuevaPortadoraB3: new VincularNuevaPortadoraB3({ puertoGestionCirculo }),
    cambiarTemaConsolaCuidadora: new CambiarTemaConsolaCuidadora({ puertoPreferenciasTema }),
  });
};

/** Composición predeterminada que conserva adaptadores web/offline del proyecto. */
export const assistantComposition = crearComposicionAsistente();
