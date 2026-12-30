import React from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { Heart, Home, MapPin, Shield } from 'lucide-react-native';
import { useKayraStore } from '../../src/infrastructure/storage/useKayraStore.js';
import { CarrierMobileTemplate } from '../../src/presentation/components/templates/CarrierMobileTemplate.jsx';

function renderHomeIcon(color) {
    return <Home size={20} color={color} strokeWidth={2} />;
}

function renderRouteIcon(color) {
    return <MapPin size={20} color={color} strokeWidth={2} />;
}

function renderKawsayIcon(color) {
    return <Heart size={20} color={color} strokeWidth={2} />;
}

function renderIdentityIcon(color) {
    return <Shield size={20} color={color} strokeWidth={2} />;
}

export default function CarrierLayout() {
    const pathname = usePathname();
    const isAssistant = pathname.includes('/assistant');
    const router = useRouter();
    const switchRoleView = useKayraStore((s) => s.switchRoleView);

    const activeTab = pathname.includes('/route')
        ? 'route'
        : pathname.includes('/kawsay')
            ? 'kawsay'
            : pathname.includes('/identity')
                ? 'identity'
                : 'today';

    const tabs = [
        { key: 'today', label: 'Hoy', icon: renderHomeIcon },
        { key: 'route', label: 'Ruta', icon: renderRouteIcon },
        { key: 'kawsay', label: 'Kawsay', icon: renderKawsayIcon },
        { key: 'identity', label: 'Mi ID', icon: renderIdentityIcon },
    ];

    const handleSelectTab = (key) => {
        if (key === 'today') router.replace('/(carrier)');
        if (key === 'route') router.replace('/(carrier)/route');
        if (key === 'kawsay') router.replace('/(carrier)/kawsay');
        if (key === 'identity') router.replace('/(carrier)/identity');
    };

    const handleSwitchRole = async () => {
        await switchRoleView('caregiver');
        router.replace('/(caregiver)');
    };

    return (
        <CarrierMobileTemplate
            tabs={tabs}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onSwitchRole={handleSwitchRole}
            immersive={isAssistant}
            showAssistantLauncher={!isAssistant}
        >
            <Slot />
        </CarrierMobileTemplate>
    );
}