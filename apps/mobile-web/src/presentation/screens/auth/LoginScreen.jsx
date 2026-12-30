import React, { useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorId, normalizarId } from '../../../domain/identity/validacionesAcceso.js';
import { useEscalaFigma } from '../../components/atoms/MarcoFigma.jsx';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { IconoAtras, IconoHuella } from '../../components/atoms/IconosFigma.jsx';
import { LogoAcceso } from '../../components/atoms/LogoAcceso.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { AccesoTemplate } from '../../components/templates/AccesoTemplate.jsx';
import { useIdentity } from '../../hooks/useIdentity.js';

/** Colores exactos de Figma (02 · Iniciar sesión). */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  campo: '#F2F7F6',
  borde: 'rgba(15, 118, 110, 0.1)',
  error: '#B4534B',
});

/** Perfiles demo del acceso rápido (los mismos sembrados en el backend). */
const PERFILES_DEMO = Object.freeze([
  Object.freeze({ id: 'FAM-3018', titulo: 'Entrar como Mamá Elena', detalle: 'Familiar / Cuidadora · ID: FAM-3018' }),
  Object.freeze({ id: 'RKY-7429', titulo: 'Entrar como Camila', detalle: 'Portadora · ID: RKY-7429' }),
]);

/** Traduce el error técnico a un mensaje para la persona (lógica de Jordan, PR #14). */
const explicarError = (mensaje) => {
  if (/^HTTP 404/.test(mensaje)) return 'No encontramos ese ID. Revísalo o crea una cuenta.';
  if (/^HTTP \d{3}/.test(mensaje)) return 'El servidor no pudo iniciar tu sesión. Inténtalo de nuevo.';
  return 'No hay conexión con el servidor. Mientras tanto puedes entrar con la entrada rápida.';
};

/**
 * Pantalla Figma 02 · Iniciar sesión.
 * Diseño de Figma + lógica de acceso por ID (sin contraseñas reales, como pide el reparto):
 * el ID se valida con validacionesAcceso y la sesión se inicia con useIdentity → IniciarSesionDemo.
 */
export const LoginScreen = () => {
  const router = useRouter();
  const { iniciarSesionDemo, cargando, error } = useIdentity();
  const width = useWindowDimensions().width / useEscalaFigma();
  const [id, setId] = useState('');
  const [entrandoCon, setEntrandoCon] = useState(null);
  const [aviso, setAviso] = useState(null);

  const entrar = async (valor) => {
    const invalido = errorId(valor);
    setAviso(invalido);
    if (invalido) return;
    const identificador = normalizarId(valor);
    setEntrandoCon(identificador);
    const sesion = await iniciarSesionDemo(identificador);
    setEntrandoCon(null);
    if (sesion) router.replace(sesion.rol === 'Portadora' ? '/(carrier)' : '/(caregiver)');
  };

  const mensaje = aviso || (error ? explicarError(error) : null);

  // En teléfonos más angostos que el marco de Figma el título se reduce para seguir en una línea.
  const tallaTitulo = Math.min(34, (width - 48) / 10.05);

  const pie = (
    <BotonDegradado
      etiqueta="Ingresar a mi círculo"
      conFlecha
      idDegradado="degradadoIngresar"
      cargando={cargando && entrandoCon === normalizarId(id)}
      deshabilitado={cargando}
      onPress={() => entrar(id)}
    />
  );

  return (
    <AccesoTemplate pie={pie}>
      <BotonClaro etiqueta="Volver a la bienvenida" onPress={() => router.replace('/')} estilo={styles.botonAtras}>
        <IconoAtras color={FIGMA.verde} />
      </BotonClaro>
      <View style={styles.marca}>
        <LogoAcceso />
        <TextoFigma talla={11} alto={14} fuerte color={FIGMA.verde} style={styles.etiquetaMarca}>ACCESO A KAYRA</TextoFigma>
      </View>
      <Typography variant="display" color={FIGMA.textoFuerte} accessibilityRole="header" style={[styles.titulo, { fontSize: tallaTitulo }]}>Bienvenido de vuelta</Typography>
      <TextoFigma style={styles.subtitulo}>Tu círculo de cuidado te espera.</TextoFigma>

      {/* Credenciales: el acceso real de la demo es por ID de KAYRA. */}
      <View style={[styles.tarjeta, styles.credenciales]}>
        <TextoFigma>ID de KAYRA</TextoFigma>
        <TextInput
          value={id}
          onChangeText={(texto) => { setAviso(null); setId(texto.toUpperCase()); }}
          placeholder="RKY-0000 o FAM-0000"
          placeholderTextColor={FIGMA.textoSuave}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          returnKeyType="go"
          onSubmitEditing={() => entrar(id)}
          accessibilityLabel="ID de KAYRA"
          style={styles.campo}
        />
        <TextoFigma style={styles.etiquetaContrasena}>Contraseña</TextoFigma>
        <View style={styles.filaContrasena}>
          <TextInput
            value=""
            editable={false}
            placeholder="••••••••"
            placeholderTextColor={FIGMA.textoSuave}
            accessibilityLabel="Contraseña, no se usa en la demo"
            style={[styles.campo, styles.campoContrasena]}
          />
          <BotonClaro
            etiqueta="Huella biométrica, próximamente"
            onPress={() => setAviso('La huella estará disponible pronto. En la demo entra con tu ID.')}
            estilo={styles.botonHuella}
          >
            <IconoHuella color={FIGMA.verde} />
          </BotonClaro>
        </View>
        {mensaje ? (
          <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="assertive" style={styles.mensaje}>
            {mensaje}
          </Typography>
        ) : null}
      </View>

      {/* Entrada rápida (perfiles demo). */}
      <View style={[styles.tarjeta, styles.entradaRapida]}>
        <TextoFigma style={styles.etiquetaRapida}>Entrada rápida</TextoFigma>
        {PERFILES_DEMO.map((perfil) => (
          <BotonClaro
            key={perfil.id}
            etiqueta={`${perfil.titulo}, ${perfil.detalle}`}
            onPress={() => entrar(perfil.id)}
            deshabilitado={cargando}
          >
            <TextoFigma fuerte color={FIGMA.verde} align="center">{entrandoCon === perfil.id ? 'Entrando…' : perfil.titulo}</TextoFigma>
            <TextoFigma fuerte color={FIGMA.verde} align="center">{perfil.detalle}</TextoFigma>
          </BotonClaro>
        ))}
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

// Medidas tomadas del marco de Figma de 390 × 844.
const styles = StyleSheet.create({
  botonAtras: { width: 44, height: 42, minHeight: 42, marginLeft: 4, paddingTop: 2.5 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginLeft: 2 },
  etiquetaMarca: { marginTop: -4, letterSpacing: 0 },
  titulo: { marginTop: 11, marginLeft: 4, marginRight: -10, fontSize: 34, lineHeight: 41, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
  subtitulo: { marginTop: 12, marginLeft: 4 },
  tarjeta: { backgroundColor: FIGMA.tarjeta, borderRadius: 24, ...sombraTarjeta },
  credenciales: { marginTop: 21, paddingTop: 14, paddingLeft: 18, paddingRight: 26, paddingBottom: 12 },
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
  etiquetaContrasena: { marginTop: 2 },
  filaContrasena: { flexDirection: 'row', gap: 7 },
  campoContrasena: { flex: 1, minWidth: 0 },
  botonHuella: { width: 54, marginTop: 3 },
  mensaje: { marginTop: 8 },
  entradaRapida: { marginTop: 22, paddingTop: 14, paddingLeft: 14, paddingRight: 22, paddingBottom: 26, gap: 8 },
  etiquetaRapida: { marginLeft: 2, marginBottom: 6 },
});
