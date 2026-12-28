import { useCallback, useEffect, useState } from 'react';
import { mensajeDeError, safetyApi } from '../../infrastructure/api/safetyApiClient.js';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';
/**
 * Geocercas configuradas por una Portadora. Mientras no guarde ninguna, o si el servidor
 * no responde, se muestran las de demostración que ya trae el snapshot.
 */
export const useGeofences = (carrierId) => {
    const zonasDemo = useKayraStore((s) => s.snapshot.geofences);
    const [configuradas, setConfiguradas] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        let vigente = true;
        setConfiguradas(null);
        setError(null);
        safetyApi.listarGeocercas(carrierId)
            .then(({ configurada, zonas }) => { if (vigente && configurada) setConfiguradas(zonas); })
            .catch(() => undefined); // La lectura tiene respaldo; el error se muestra al guardar.
        return () => { vigente = false; };
    }, [carrierId]);
    const guardar = useCallback(async (zonas) => {
        setGuardando(true);
        setError(null);
        try {
            setConfiguradas(await safetyApi.guardarGeocercas(carrierId, zonas));
            return true;
        }
        catch (fallo) {
            setError(mensajeDeError(fallo));
            return false;
        }
        finally {
            setGuardando(false);
        }
    }, [carrierId]);
    return { zonas: configuradas ?? zonasDemo, sonDemo: configuradas === null, guardando, error, guardar };
};
