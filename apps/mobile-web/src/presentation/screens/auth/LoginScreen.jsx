import React, { useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { useEscalaFigma } from '../../components/atoms/MarcoFigma.jsx';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { IconoAtras, IconoHuella } from '../../components/atoms/IconosFigma.jsx';
import { LogoAcceso } from '../../components/atoms/LogoAcceso.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { AccesoTemplate } from '../../components/templates/AccesoTemplate.jsx';

const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  campo: '#F2F7F6',
  borde: 'rgba(15, 118, 110, 0.1)',
  error: '#B4534B',
});

export const LoginScreen = () => {
  const router = useRouter();
  const width = useWindowDimensions().width / useEscalaFigma();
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

  const tallaTitulo = Math.min(34, (width - 48) / 10.05);

  const pie = (
      <BotonDegradado
          etiqueta="Ingresar a mi círculo"
          conFlecha
          idDegradado="degradadoIngresar"
          cargando={cargando}
          deshabilitado={cargando}
          onPress={entrar}
      />
  );

  return (
      <AccesoTemplate pie={pie}>
        <BotonClaro etiqueta="Volver a la bienvenida" onPress={() => router.replace('/')} estilo={styles.botonAtras}>
          <IconoAtras color={FIGMA.verde} />
        </BotonClaro>

        <View style={styles.marca}>
          <LogoAcceso />
          <TextoFigma talla={11} alto={14} fuerte color={FIGMA.verde} style={styles.etiquetaMarca}>
            ACCESO A KAYRA
          </TextoFigma>
        </View>

        <Typography
            variant="display"
            color={FIGMA.textoFuerte}
            accessibilityRole="header"
            style={[styles.titulo, { fontSize: tallaTitulo }]}
        >
          Bienvenido de vuelta
        </Typography>
        <TextoFigma style={styles.subtitulo}>Tu círculo de cuidado te espera.</TextoFigma>

        <View style={[styles.tarjeta, styles.credenciales]}>
          <TextoFigma>Usuario</TextoFigma>
          <TextInput
              value={username}
              onChangeText={(texto) => {
                setAviso(null);
                setUsername(texto.toLowerCase().replace(/\s+/g, ''));
              }}
              placeholder="Ej. sofia24"
              placeholderTextColor={FIGMA.textoSuave}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              accessibilityLabel="Usuario"
              style={styles.campo}
          />

          <TextoFigma style={styles.etiquetaContrasena}>Contraseña</TextoFigma>
          <View style={styles.filaContrasena}>
            <TextInput
                value={password}
                onChangeText={(texto) => {
                  setAviso(null);
                  setPassword(texto);
                }}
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
              <IconoHuella color={FIGMA.verde} />
            </BotonClaro>
          </View>

          {aviso ? (
              <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="assertive" style={styles.mensaje}>
                {aviso}
              </Typography>
          ) : null}
        </View>
      </AccesoTemplate>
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
  botonAtras: { width: 44, height: 42, minHeight: 42, marginLeft: 4, paddingTop: 2.5 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginLeft: 2 },
  etiquetaMarca: { marginTop: -4, letterSpacing: 0 },
  titulo: {
    marginTop: 11,
    marginLeft: 4,
    marginRight: -10,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: 'normal',
  },
  subtitulo: { marginTop: 12, marginLeft: 4 },
  tarjeta: { backgroundColor: FIGMA.tarjeta, borderRadius: 24, ...sombraTarjeta },
  credenciales: { marginTop: 21, paddingTop: 14, paddingLeft: 18, paddingRight: 26, paddingBottom: 18 },
  campo: {
    height: 52,
    marginTop: 3,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    backgroundColor: FIGMA.campo,
    paddingHorizontal: 13,
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: FIGMA.textoFuerte,
  },
  etiquetaContrasena: { marginTop: 6 },
  filaContrasena: { flexDirection: 'row', gap: 7 },
  campoContrasena: { flex: 1, minWidth: 0 },
  botonHuella: { width: 54, marginTop: 3 },
  mensaje: { marginTop: 8 },
});