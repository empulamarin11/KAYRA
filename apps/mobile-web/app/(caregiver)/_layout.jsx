import React from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { Activity, Bell, Link2 } from 'lucide-react-native';
import { useKayraStore } from '../../src/infrastructure/storage/useKayraStore.js';
import { CaregiverMonitorTemplate } from '../../src/presentation/components/templates/CaregiverMonitorTemplate.jsx';
export default function CaregiverLayout() {
    const pathname = usePathname();
    const isAssistant = pathname.includes('/assistant');
    const router = useRouter();
    const switchRoleView = useKayraStore((s) => s.switchRoleView);
    const pendingCount = useKayraStore((s) => s.snapshot.care_requests.filter((r) => r.status === 'pending').length);
    const activeTab = pathname.includes('/requests')
        ? 'requests'
        : pathname.includes('/link')
            ? 'link'
            : 'live';
    const tabs = [
        {
            key: 'live',
            label: 'En Vivo',
            icon: (color) => <Activity size={20} color={color}/>,
        },
        {
            key: 'requests',
            label: 'Solicitudes',
            icon: (color) => <Bell size={20} color={color}/>,
            badgeCount: pendingCount,
        },
        {
            key: 'link',
            label: 'Vincular ID',
            icon: (color) => <Link2 size={20} color={color}/>,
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
    return (<CaregiverMonitorTemplate tabs={tabs} activeTab={activeTab} onSelectTab={handleSelectTab} onSwitchRole={handleSwitchRole} immersive={isAssistant} showAssistantLauncher={!isAssistant}>
      <Slot />
    </CaregiverMonitorTemplate>);
}
