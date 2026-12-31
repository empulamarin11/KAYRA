import React from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { useKayraStore } from '../../src/infrastructure/storage/useKayraStore.js';
import { IconoMensaje, IconoUbicacion, IconoVinculo } from '../../src/presentation/components/atoms/IconosFigma.jsx';
import { CaregiverMonitorTemplate } from '../../src/presentation/components/templates/CaregiverMonitorTemplate.jsx';
export default function CaregiverLayout() {
    const pathname = usePathname();
    const isAssistant = pathname.includes('/assistant');
    const isLink = pathname.includes('/link');
    const router = useRouter();
    const switchRoleView = useKayraStore((s) => s.switchRoleView);
    const pendingCount = useKayraStore((s) => s.snapshot.care_requests.filter((r) => r.status === 'pending').length);
    const activeTab = ['/requests', '/circle'].some((ruta) => pathname.includes(ruta))
        ? 'requests'
        : pathname.includes('/link')
            ? 'link'
            : 'live';
    const tabs = [
        {
            key: 'live',
            label: 'En Vivo',
            icon: (color) => <IconoUbicacion color={color}/>,
        },
        {
            key: 'requests',
            label: 'Solicitudes',
            icon: (color) => <IconoMensaje color={color}/>,
            badgeCount: pendingCount,
        },
        {
            key: 'link',
            label: 'Vincular ID',
            icon: (color) => <IconoVinculo color={color}/>,
        },
    ];
    const handleSelectTab = (key) => {
        if (key === 'live')
            router.replace('/(caregiver)');
        if (key === 'requests')
            router.replace('/(caregiver)/requests');
        if (key === 'link')
            router.replace('/(caregiver)/link');
    };
    const handleSwitchRole = async () => {
        await switchRoleView('carrier');
        router.replace('/(carrier)');
    };
    return (<CaregiverMonitorTemplate tabs={tabs} activeTab={activeTab} onSelectTab={handleSelectTab} onSwitchRole={handleSwitchRole} immersive={isAssistant} showAssistantLauncher={!isAssistant && !isLink} showTopUtility={!isLink} encabezadoPropio={pathname.includes('/requests')}>
      <Slot />
    </CaregiverMonitorTemplate>);
}
