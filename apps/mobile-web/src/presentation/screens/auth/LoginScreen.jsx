import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, HeartHandshake, LogIn, Shield } from 'lucide-react-native';
import { errorId, normalizarId } from '../../../domain/identity/validacionesAcceso.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { InputField } from '../../components/atoms/InputField.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';
import { useIdentity } from '../../hooks/useIdentity.js';
const explicarError = (mensaje) => {
    if (/^HTTP 404/.test(mensaje))
        return 'No encontramos ese ID. Revísalo o crea una cuenta.';
    if (/^HTTP \d{3}/.test(mensaje))
        return 'El servidor no pudo iniciar tu sesión. Inténtalo de nuevo.';
    return 'No hay conexión con el servidor. Mientras tanto puedes entrar con un perfil de demostración.';
};
export const LoginScreen = () => {
    const router = useRouter();
    const { iniciarSesionDemo, cargando, error } = useIdentity();
    const [id, setId] = useState('');
    const [entrandoCon, setEntrandoCon] = useState(null);
    const [aviso, setAviso] = useState(null);
    const entrar = async (valor) => {
        const invalido = errorId(valor);
        setAviso(invalido);
        if (invalido)
            return;
        const identificador = normalizarId(valor);
        setEntrandoCon(identificador);
        const sesion = await iniciarSesionDemo(identificador);
        setEntrandoCon(null);
        if (sesion)
            router.replace(sesion.rol === 'Portadora' ? '/(carrier)' : '/(caregiver)');
    };
    const mensaje = aviso || (error ? explicarError(error) : null);
    return (<AuthOnboardingTemplate>
      <View style={styles.header}>
        <KayraLogo size={64}/>
        <Typography variant="h1" color={colors.nightSlate} align="center">
          Bienvenida de nuevo
        </Typography>
        <Typography variant="body" color={colors.mutedText} align="center">
          Entra con el ID que recibiste al crear tu cuenta.
        </Typography>
      </View>

      <CardSurface radius="feature" padding={spacing.lg} style={styles.card}>
        <InputField label="Tu ID de KAYRA" accessibilityLabel="Tu ID de KAYRA" placeholder="RKY-0000 o FAM-0000" value={id} onChangeText={(texto) => {
            setAviso(null);
            setId(texto.toUpperCase());
        }} autoCapitalize="characters" autoCorrect={false} maxLength={8} returnKeyType="go" onSubmitEditing={() => entrar(id)}/>
        {mensaje ? (<Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">
            {mensaje}
          </Typography>) : null}
        <Button label="Entrar" loading={cargando && entrandoCon === id} disabled={cargando || !id.trim()} icon={<LogIn size={18} color={colors.white}/>} onPress={() => entrar(id)}/>
        <Button label="Crear una cuenta" variant="ghost" onPress={() => router.replace('/(auth)/register')}/>
      </CardSurface>

      <CardSurface tone="mint" radius="feature" padding={spacing.lg} style={styles.card}>
        <View>
          <Typography variant="h3" color={colors.nightSlate}>
            Perfiles de demostración
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            Úsalos para probar la app desde los dos lados.
          </Typography>
        </View>
        <Button label="Camila · Portadora" variant="outline" loading={entrandoCon === 'RKY-7429'} disabled={cargando} icon={<Shield size={18} color={colors.primaryTeal}/>} onPress={() => entrar('RKY-7429')}/>
        <Button label="Mamá Elena · Familiar" variant="outline" loading={entrandoCon === 'FAM-3018'} disabled={cargando} icon={<HeartHandshake size={18} color={colors.primaryTeal}/>} onPress={() => entrar('FAM-3018')}/>
      </CardSurface>

      <Button label="Volver al inicio" variant="ghost" icon={<ArrowLeft size={16} color={colors.primaryTeal}/>} onPress={() => router.replace('/')}/>
    </AuthOnboardingTemplate>);
};
const styles = StyleSheet.create({
    header: {
        alignItems: 'center',
        gap: spacing.xs,
    },
    card: {
        gap: spacing.md,
    },
});
