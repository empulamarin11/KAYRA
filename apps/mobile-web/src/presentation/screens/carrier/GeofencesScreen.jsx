import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { GeofenceEditorPanel } from '../../components/organisms/GeofenceEditorPanel.jsx';
import { InteractiveGeoMap } from '../../components/organisms/InteractiveGeoMap.jsx';
import { PantallaAtmosfera } from '../../components/templates/PantallaAtmosfera.jsx';
import { useGeofences } from '../../hooks/useGeofences.js';

/** Configuración de geocercas de la Portadora: el mapa y el formulario comparten el mismo borrador. */
export const GeofencesScreen = () => {
    const router = useRouter();
    const { carrier, telemetry, watchdog } = useKayraStore((s) => s.snapshot);
    const { zonas, sonDemo, guardando, error, guardar } = useGeofences(carrier.unique_id);
    const [borrador, setBorrador] = useState(null);

    const guardarZona = async (zona) => {
        const siguientes = zona.zone_id
            ? zonas.map((z) => (z.zone_id === zona.zone_id ? zona : z))
            : [...zonas, zona];
        if (await guardar(siguientes))
            setBorrador(null);
    };

    return (
        <PantallaAtmosfera id="atmosferaZonas" titulo="Mis zonas" subtitulo="Lugares seguros y de precaución" volverA="Mi ruta segura" onVolver={() => router.replace('/(carrier)/route')}>
            <InteractiveGeoMap
                telemetry={telemetry}
                geofences={zonas}
                watchdogStatus={watchdog.status}
                carrierName={carrier.full_name}
                draftZone={borrador}
                onPickPoint={(punto) => setBorrador((actual) => (actual ? { ...actual, ...punto } : actual))}
            />
            <GeofenceEditorPanel
                zones={zonas}
                isDemo={sonDemo}
                draft={borrador}
                onChangeDraft={setBorrador}
                onSave={guardarZona}
                onDelete={(zona) => guardar(zonas.filter((z) => z.zone_id !== zona.zone_id))}
                currentLocation={telemetry}
                onUseCurrentLocation={() => setBorrador({ ...borrador, latitude: telemetry.latitude, longitude: telemetry.longitude })}
                saving={guardando}
                error={error}
            />
        </PantallaAtmosfera>
    );
};
