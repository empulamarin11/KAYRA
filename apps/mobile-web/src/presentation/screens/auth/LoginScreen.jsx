import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Fingerprint } from 'lucide-react-native';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';

const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  campo: '#F2F7F6',
  botonClaro: '#E8F3EC',
  logoFondo: '#E7F7EF',
  borde: 'rgba(15, 118, 110, 0.1)',
  error: '#B4534B',
});

const BotonClaro = ({ children, onPress, deshabilitado, etiqueta, estilo }) => (
    <Pressable
        onPress={onPress}
        disabled={deshabilitado}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        style={({ pressed }) => [styles.botonClaro, estilo, deshabilitado && styles.atenuado, pressed && styles.presionado]}
    >
      {children}
    </Pressable>
);

export const LoginScreen = () => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const entrar = async () => {
    setAviso(null);
    const limpio = username.trim().toLowerCase();
    if (limpio.length < 3 || !password) {
      setAviso('Ingresa tu usuario y contraseña.');
      return;
    }

    setCargando(true);
    try {
      const sesion = await kayraApi.loginAccountV2(limpio, password);
      const nombreSesion =
          sesion?.first_name ||
          sesion?.full_name ||
          sesion?.username ||
          limpio;

      // Usa el identificador real del usuario y conserva link_code por separado
      const userId = sesion?.id || sesion?.user_id || sesion?.link_code;
      const linkCode = sesion?.link_code || null;

      useKayraStore.setState((state) => ({
        isAuthenticated: true,
        backendOnline: true,
        activeUserId: userId,
        activeRole: sesion?.active_role || 'carrier',
        currentUser: {
          ...(state.currentUser || {}),
          id: userId,
          link_code: linkCode,
          username: sesion?.username || limpio,
          first_name: sesion?.first_name || nombreSesion,
          full_name: sesion?.full_name || nombreSesion,
        },
        snapshot: state.snapshot
            ? {
              ...state.snapshot,
              carrier: {
                ...(state.snapshot.carrier || {}),
                id: userId,
                link_code: linkCode,
                full_name: nombreSesion,
              },
            }
            : state.snapshot,
      }));
      router.replace(sesion?.active_role === 'caregiver' ? '/(caregiver)' : '/(carrier)');
    } catch (err) {
      setAviso(err?.message || 'Usuario o contraseña incorrectos.');
    } finally {
      setCargando(false);
    }
  };

  return (
      <AuthOnboardingTemplate fondo={<FondoAcceso />} centrado={false}>
        <View style={styles.encabezado}>
          <BotonClaro etiqueta="Volver a la bienvenida" onPress={() => router.replace('/')} estilo={styles.botonAtras}>
            <ChevronLeft size={20} color={FIGMA.verde} strokeWidth={2.6} />
          </BotonClaro>

          <View style={styles.marca}>
            <View style={styles.logo}>
              <KayraLogo size={44} />
            </View>
            <Typography variant="micro" color={FIGMA.verde} style={styles.etiquetaMarca}>ACCESO A KAYRA</Typography>
          </View>

          <View style={styles.titulos}>
            <Typography variant="display" color={FIGMA.textoFuerte} style={styles.titulo}>Bienvenido de vuelta</Typography>
            <Typography variant="body" color={FIGMA.textoSuave} style={styles.subtitulo}>Tu círculo de cuidado te espera.</Typography>
          </View>
        </View>

        <View style={styles.tarjeta}>
          <Typography variant="body" color={FIGMA.textoSuave} style={styles.etiquetaCampo}>Usuario</Typography>
          <TextInput
              value={username}
              onChangeText={(texto) => { setAviso(null); setUsername(texto.toLowerCase().replace(/\s+/g, '')); }}
              placeholder="Ej. sofia24"
              placeholderTextColor={FIGMA.textoSuave}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              accessibilityLabel="Usuario"
              style={styles.campo}
          />

          <Typography variant="body" color={FIGMA.textoSuave} style={styles.etiquetaCampo}>Contraseña</Typography>
          <View style={styles.filaContrasena}>
            <TextInput
                value={password}
                onChangeText={(texto) => { setAviso(null); setPassword(texto); }}
                placeholder="••••••••"
                placeholderTextColor={FIGMA.textoSuave}
                secureTextEntry
                autoCapitalize="none"
                returnKeyType="go"
                onSubmitEditing={entrar}
                accessibilityLabel="Contraseña"
                style={[styles.campo, styles.campoContrasena]}
            />
            <BotonClaro
                etiqueta="Huella biométrica, próximamente"
                onPress={() => setAviso('La huella estará disponible pronto. Entra con tu usuario y contraseña.')}
                estilo={styles.botonHuella}
            >
              <Fingerprint size={22} color={FIGMA.verde} />
            </BotonClaro>
          </View>

          {aviso ? (
              <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="assertive" style={styles.mensaje}>
                {aviso}
              </Typography>
          ) : null}
        </View>

        <View style={styles.espaciador} />

        <BotonDegradado
            etiqueta="Ingresar a mi círculo"
            conFlecha
            idDegradado="degradadoIngresar"
            cargando={cargando}
            deshabilitado={cargando}
            onPress={entrar}
        />
      </AuthOnboardingTemplate>
  );
};

const sombraTarjeta = {
  shadowColor: '#0F766E',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 12 },
  elevation: 3,
};

const styles = StyleSheet.create({
  encabezado: { gap: spacing.md, paddingHorizontal: spacing.xs },
  botonAtras: { width: 44, height: 42 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: FIGMA.logoFondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiquetaMarca: { fontSize: 11, lineHeight: 14, letterSpacing: 0.4 },
  titulos: { gap: spacing.sm },
  titulo: { fontSize: 34, lineHeight: 38, fontWeight: '700' },
  subtitulo: { fontSize: 16, lineHeight: 20 },
  tarjeta: {
    backgroundColor: FIGMA.tarjeta,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 4,
    ...sombraTarjeta,
  },
  etiquetaCampo: { fontSize: 16, lineHeight: 20, marginBottom: 2 },
  campo: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    backgroundColor: FIGMA.campo,
    paddingHorizontal: 13,
    fontSize: 16,
    fontWeight: '600',
    color: FIGMA.textoFuerte,
    marginBottom: 6,
  },
  filaContrasena: { flexDirection: 'row', gap: 7 },
  campoContrasena: { flex: 1 },
  botonHuella: { width: 54, height: 52 },
  mensaje: { marginTop: spacing.xs },
  botonClaro: {
    backgroundColor: FIGMA.botonClaro,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  espaciador: { flexGrow: 1, minHeight: spacing.lg },
  atenuado: { opacity: 0.6 },
  presionado: { opacity: 0.85 },
});