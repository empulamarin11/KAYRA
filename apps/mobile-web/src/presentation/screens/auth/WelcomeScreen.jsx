import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, HeartHandshake, Sparkles } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';
export const WelcomeScreen = () => {
    const router = useRouter();
    return (<AuthOnboardingTemplate>
      <View style={styles.hero}>
        <KayraLogo size={96}/>
        <BadgePill label="RIKUY + KAWSAY · Ecuador" tone="teal"/>
        <Typography variant="display" color={colors.nightSlate} align="center">
          KAYRA
        </Typography>
        <Typography variant="h2" color={colors.primaryTeal} align="center">
          Protección Física y Bienestar Conductual en Familia
        </Typography>
        <Typography variant="body" color={colors.mutedText} align="center">
          Acompañamiento respetuoso sin vigilancia invasiva. Cápsula inteligente ESP32-C3, línea base de 7 días y privacidad bajo la LOPDP.
        </Typography>
      </View>

      <View style={styles.features}>
        <CardSurface tone="mint" radius="miniCard" padding={spacing.md} style={styles.featureCard}>
          <ShieldCheck size={20} color={colors.primaryTeal}/>
          <View style={{ flex: 1 }}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              RIKUY · Continuidad 60s
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Detección de caídas, geocercas seguras y Watchdog con respaldo SMS.
            </Typography>
          </View>
        </CardSurface>

        <CardSurface tone="surface" radius="miniCard" padding={spacing.md} style={styles.featureCard}>
          <HeartHandshake size={20} color={colors.vitalEmerald}/>
          <View style={{ flex: 1 }}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              KAWSAY · Cuidado Positivo
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Check-in emocional, respiración guiada 4s/6s y cofre semanal sin penalizaciones.
            </Typography>
          </View>
        </CardSurface>
      </View>

      <View style={styles.actions}>
        <Button label="Iniciar Sesión" variant="primary" onPress={() => router.push('/(auth)/login')}/>
        <Button label="Crear Cuenta (+100 Puntos de Calma)" variant="outline" icon={<Sparkles size={18} color={colors.primaryTeal}/>} onPress={() => router.push('/(auth)/register')}/>
      </View>
    </AuthOnboardingTemplate>);
};
const styles = StyleSheet.create({
    hero: {
        alignItems: 'center',
        gap: spacing.sm,
    },
    features: {
        gap: spacing.sm,
    },
    featureCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    actions: {
        gap: spacing.sm,
    },
});
