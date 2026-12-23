/**
 * Raíz de composición de identidad: construye los adaptadores y los inyecta en los casos de uso.
 * La presentación recibe capacidades listas sin conocer REST, ACL ni almacenamiento.
 * Mismo estilo que assistantComposition.js.
 */

import { RegistrarPersona } from '../../application/identity/registrarPersona';
import { IniciarSesionDemo } from '../../application/identity/iniciarSesionDemo';
import { VincularFamiliar } from '../../application/identity/vincularFamiliar';
import { GestionarConsentimiento } from '../../application/identity/gestionarConsentimiento';
import { CambiarTemaVisual } from '../../application/identity/cambiarTemaVisual';
import { IdentityApiAdapter } from '../api/IdentityApiAdapter';
import { DemoIdentityProvider } from '../api/DemoIdentityProvider';
import { IdentityThemeAdapter } from '../api/IdentityThemeAdapter';
import { RestIdentityUnitOfWork } from '../api/RestIdentityUnitOfWork';
import { identityEventBus } from '../events/identityEventBus';

/**
 * Construye el grafo de objetos de identidad. En pruebas se pueden inyectar apiClient y almacenamiento falsos.
 * @param {{apiClient?: object, almacenamiento?: object, publicadorEventos?: object}} dependencias - Adaptadores opcionales.
 * @returns {Readonly<object>} Casos de uso listos para la presentación.
 */
export const crearComposicionIdentidad = (dependencias = {}) => {
  const adaptadorIdentidad = new IdentityApiAdapter(dependencias);
  const proveedorIdentidad = new DemoIdentityProvider(dependencias);
  const puertoPreferenciasTema = new IdentityThemeAdapter(dependencias);
  const unidadDeTrabajo = new RestIdentityUnitOfWork({ adaptador: adaptadorIdentidad });
  const publicadorEventos = dependencias.publicadorEventos || identityEventBus;

  return Object.freeze({
    registrarPersona: new RegistrarPersona({ repositorioIdentidad: adaptadorIdentidad }),
    iniciarSesionDemo: new IniciarSesionDemo({ proveedorIdentidad }),
    vincularFamiliar: new VincularFamiliar({ unidadDeTrabajo, publicadorEventos }),
    gestionarConsentimiento: new GestionarConsentimiento({ repositorioConsentimiento: adaptadorIdentidad, publicadorEventos }),
    cambiarTemaVisual: new CambiarTemaVisual({ puertoPreferenciasTema, publicadorEventos }),
    /** Cierra la sesión demo actual. */
    cerrarSesion: () => proveedorIdentidad.cerrarSesion(),
    /** Devuelve la sesión recordada o null. */
    obtenerSesionActual: () => proveedorIdentidad.obtenerSesionActual(),
    /** Permite a la UI escuchar eventos de identidad ya confirmados. Devuelve la función para cancelar. */
    suscribirEventos: (manejador) => publicadorEventos.suscribir?.(manejador) || (() => {}),
  });
};

/** Composición predeterminada con los adaptadores reales del proyecto. */
export const identityComposition = crearComposicionIdentidad();