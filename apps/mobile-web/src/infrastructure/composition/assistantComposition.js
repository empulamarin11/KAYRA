/**
 * Raíz de composición del asistente: construye adaptadores y los inyecta en casos de uso.
 * La presentación recibe capacidades listas sin conocer REST, ACL ni almacenamiento.
 */

import { EjecutarComandoAsistente } from '../../application/assistant/ejecutarComandoAsistente';
import { ObtenerGuiaAsistente } from '../../application/assistant/obtenerGuiaAsistente';
import { GestionarCirculoCuidado } from '../../application/assistant/gestionarCirculoCuidado';
import { VincularNuevaPortadoraB3 } from '../../application/assistant/vincularNuevaPortadoraB3';
import { CambiarTemaConsolaCuidadora } from '../../application/assistant/cambiarTemaConsolaCuidadora';
import { AssistantApiAdapter } from '../api/AssistantApiAdapter';
import { CircleIdentityApiAdapter } from '../api/CircleIdentityApiAdapter';
import { useKayraStore } from '../storage/useKayraStore.js';

/**
 * Construye un grafo de objetos con puertos inyectados para presentación o pruebas.
 * @param {{apiClient?: object, fetchImpl?: Function, almacenamiento?: object}} dependencias - Adaptadores opcionales.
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
