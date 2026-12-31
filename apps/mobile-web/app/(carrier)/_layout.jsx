import React from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { useKayraStore } from '../../src/infrastructure/storage/useKayraStore.js';
import { IconoCalma, IconoIdentidad, IconoInicio, IconoRuta } from '../../src/presentation/components/atoms/IconosFigma.jsx';
import { CarrierMobileTemplate } from '../../src/presentation/components/templates/CarrierMobileTemplate.jsx';

export default function CarrierLayout() {
    const pathname = usePathname();
    const isAssistant = pathname.includes('/assistant');
    const isCoupon = pathname.includes('/coupon');
    const isKawsay = ['/kawsay', '/challenges', '/wellness-alert', '/coupon'].some((ruta) => pathname.includes(ruta));
    const router = useRouter();
    const switchRoleView = useKayraStore((s) => s.switchRoleView);

    const activeTab = ['/route', '/hardware', '/geofences'].some((ruta) => pathname.includes(ruta))
        ? 'route'
        : isKawsay
            ? 'kawsay'
            : pathname.includes('/identity')
                ? 'identity'
                : 'today';

    const tabs = [
        {
            key: 'today',
            label: 'Hoy',
            icon: (color) => <IconoInicio color={color} />,
        },
        {
            key: 'route',
            label: 'Ruta',
            icon: (color) => <IconoRuta color={color} />,
        },
        {
            key: 'kawsay',
            label: 'Kawsay',
            icon: (color) => <IconoCalma color={color} />,
        },
        {
            key: 'identity',
            label: 'Mi ID',
            icon: (color) => <IconoIdentidad color={color} />,
        },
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
            immersive={isAssistant || isCoupon}
            showAssistantLauncher={!isAssistant}
            encabezadoPropio={isKawsay || pathname.includes('/route')}
            fondoMenu={activeTab === 'identity' ? '#FFFCF5' : '#F7FAFC'}
        >
            <Slot />
        </CarrierMobileTemplate>
    );
}
