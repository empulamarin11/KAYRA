import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, HeartHandshake, Shield } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';
export const LoginScreen = () => {
    const router = useRouter();
    const loginDemo = useKayraStore((s) => s.loginDemo);
    const [loadingId, setLoadingId] = useState(null);
    const handleDemoEnter = async (uniqueId) => {
        setLoadingId(uniqueId);
        const role = await loginDemo(uniqueId);
        setLoadingId(null);
        if (role === 'carrier') {
            router.replace('/(carrier)');
        }
        else {
            router.replace('/(caregiver)');
        }
    };
    return (<AuthOnboardingTemplate>
      <View style={styles.header}>
        <KayraLogo size={64}/>
        <Typography variant="h1" color={colors.nightSlate} align="center">
          Acceso Rápido Demo
        </Typography>
        <Typography variant="body" color={colors.mutedText} align="center">
          Elige un perfil para probar la sincronización en tiempo real entre portadora y familiar.
        </Typography>
      </View>

      <CardSurface tone="mint" radius="feature" padding={spacing.lg} style={styles.roleCard}>
        <BadgePill label="Flujo A · Pulsera RIKUY" tone="teal" mono/>
        <Typography variant="h2" color={colors.nightSlate}>
          Camila (Portadora)
        </Typography>
        <Typography variant="caption" color={colors.mutedText}>
          ID: RKY-7429 · Check-in emocional, mapa de ruta, modo silencioso y cofre KAWSAY.
        </Typography>
        <Button label="Entrar como Camila (Portadora · ID: RKY-7429)" variant="primary" loading={loadingId === 'RKY-7429'} icon={<Shield size={18} color={colors.white}/>} onPress={() => handleDemoEnter('RKY-7429')}/>
      </CardSurface>

      <CardSurface tone="surface" radius="feature" padding={spacing.lg} style={styles.roleCard}>
        <BadgePill label="Flujo B · Consola Familiar" tone="emerald" mono/>
        <Typography variant="h2" color={colors.nightSlate}>
          Mamá Elena (Familiar / Cuidadora)
        </Typography>
        <Typography variant="caption" color={colors.mutedText}>
          ID: FAM-3018 · Watchdog 60s, mapa en vivo, toque de cariño y solicitudes prioritarias.
        </Typography>
        <Button label="Entrar como Mamá Elena (Familiar / Cuidadora · ID: FAM-3018)" variant="emerald" loading={loadingId === 'FAM-3018'} icon={<HeartHandshake size={18} color={colors.white}/>} onPress={() => handleDemoEnter('FAM-3018')}/>
      </CardSurface>

      <Button label="Volver al inicio" variant="ghost" icon={<ArrowLeft size={16} color={colors.primaryTeal}/>} onPress={() => router.back()}/>
    </AuthOnboardingTemplate>);
};
const styles = StyleSheet.create({
    header: {
        alignItems: 'center',
        gap: spacing.xs,
    },
    roleCard: {
        gap: spacing.sm,
    },
});
