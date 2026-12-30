import React from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { Heart, Home, Map, Shield } from 'lucide-react-native';
import { useKayraStore } from '../../src/infrastructure/storage/useKayraStore.js';
import { CarrierMobileTemplate } from '../../src/presentation/components/templates/CarrierMobileTemplate.jsx';
export default function CarrierLayout() {
    const pathname = usePathname();
    const isAssistant = pathname.includes('/assistant');
    const router = useRouter();
    const switchRoleView = useKayraStore((s) => s.switchRoleView);
    const activeTab = ['/route', '/hardware', '/geofences'].some((ruta) => pathname.includes(ruta))
        ? 'route'
        : pathname.includes('/kawsay')
            ? 'kawsay'
            : pathname.includes('/identity')
                ? 'identity'
                : 'today';
    const tabs = [
        {
            key: 'today',
            label: 'Hoy',
            icon: (color) => <Home size={20} color={color}/>,
        },
        {
            key: 'route',
            label: 'Ruta',
            icon: (color) => <Map size={20} color={color}/>,
        },
        {
            key: 'kawsay',
            label: 'Kawsay',
            icon: (color) => <Heart size={20} color={color}/>,
        },
        {
            key: 'identity',
            label: 'Mi ID',
            icon: (color) => <Shield size={20} color={color}/>,
        },
    ];
    const handleSelectTab = (key) => {
        if (key === 'today')
            router.replace('/(carrier)');
        if (key === 'route')
            router.replace('/(carrier)/route');
        if (key === 'kawsay')
            router.replace('/(carrier)/kawsay');
        if (key === 'identity')
            router.replace('/(carrier)/identity');
    };
    const handleSwitchRole = async () => {
        await switchRoleView('caregiver');
        router.replace('/(caregiver)');
    };
    return (<CarrierMobileTemplate tabs={tabs} activeTab={activeTab} onSelectTab={handleSelectTab} onSwitchRole={handleSwitchRole} immersive={isAssistant} showAssistantLauncher={!isAssistant}>
      <Slot />
    </CarrierMobileTemplate>);
}
