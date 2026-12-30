import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { offlineStorage } from '../src/infrastructure/storage/offlineQueue';
import { EmergencyOverlayTemplate } from '../src/presentation/components/templates/EmergencyOverlayTemplate.jsx';
import { StealthModeTemplate } from '../src/presentation/components/templates/StealthModeTemplate.jsx';

export default function RootLayout() {
    const [fuentesListas, errorFuentes] = useFonts({
        PlusJakartaSans_700Bold,
        PlusJakartaSans_800ExtraBold,
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        JetBrainsMono_600SemiBold,
    });

    useEffect(() => {
        void offlineStorage.init().catch(() => undefined);
    }, []);

    if (!fuentesListas && !errorFuentes) {
        return null;
    }

    return (
        <SafeAreaProvider style={{ backgroundColor: '#FAF7F0' }}>
            <StatusBar style="dark" />
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: '#FAF7F0' },
                }}
            >
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)/login" />
                <Stack.Screen name="(auth)/register" />
                <Stack.Screen name="(carrier)" />
                <Stack.Screen name="(caregiver)" />
            </Stack>
            <EmergencyOverlayTemplate />
            <StealthModeTemplate />
        </SafeAreaProvider>
    );
}