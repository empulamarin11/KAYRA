import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Fingerprint } from 'lucide-react-native';
import { errorId, normalizarId } from '../../../domain/identity/validacionesAcceso.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';
import { useIdentity } from '../../hooks/useIdentity.js';

/** Colores exactos de Figma (02 · Iniciar sesión). */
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

/**
 * Pantalla Figma 02 · Iniciar sesión.
 * Diseño de Figma + lógica de acceso por ID (sin contraseñas reales, como pide el reparto):
 * el ID se valida con validacionesAcceso y la sesión se inicia con useIdentity → IniciarSesionDemo.
 */
export const LoginScreen = () => {
  const router = useRouter();
  const { iniciarSesionDemo, cargando, error } = useIdentity();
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

      {/* Credenciales: el acceso real de la demo es por ID de KAYRA. */}
      <View style={styles.tarjeta}>
        <Typography variant="body" color={FIGMA.textoSuave} style={styles.etiquetaCampo}>ID de KAYRA</Typography>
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
        <Typography variant="body" color={FIGMA.textoSuave} style={styles.etiquetaCampo}>Contraseña</Typography>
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
            <Fingerprint size={22} color={FIGMA.verde} />
          </BotonClaro>
        </View>
        {mensaje ? (
          <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="assertive" style={styles.mensaje}>
            {mensaje}
          </Typography>
        ) : null}
      </View>

      {/* Entrada rápida (perfiles demo). */}
      <View style={styles.tarjeta}>
        <Typography variant="body" color={FIGMA.textoSuave} style={styles.etiquetaCampo}>Entrada rápida</Typography>
        <View style={styles.listaDemo}>
          {PERFILES_DEMO.map((perfil) => (
            <BotonClaro
              key={perfil.id}
              etiqueta={`${perfil.titulo}, ${perfil.detalle}`}
              onPress={() => entrar(perfil.id)}
              deshabilitado={cargando}
              estilo={styles.botonDemo}
            >
              <Typography variant="bodyBold" color={FIGMA.verde} align="center" style={styles.textoDemo}>
                {entrandoCon === perfil.id ? 'Entrando…' : perfil.titulo}
              </Typography>
              <Typography variant="bodyBold" color={FIGMA.verde} align="center" style={styles.textoDemo}>
                {perfil.detalle}
              </Typography>
            </BotonClaro>
          ))}
        </View>
      </View>

      <View style={styles.espaciador} />

      <BotonDegradado
        etiqueta="Ingresar a mi círculo"
        conFlecha
        idDegradado="degradadoIngresar"
        cargando={cargando && entrandoCon === normalizarId(id)}
        deshabilitado={cargando}
        onPress={() => entrar(id)}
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
  encabezado: {
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  botonAtras: {
    width: 44,
    height: 42,
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: FIGMA.logoFondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiquetaMarca: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
  titulos: {
    gap: spacing.sm,
  },
  titulo: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '700',
  },
  subtitulo: {
    fontSize: 16,
    lineHeight: 20,
  },
  tarjeta: {
    backgroundColor: FIGMA.tarjeta,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 4,
    ...sombraTarjeta,
  },
  etiquetaCampo: {
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 2,
  },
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
  filaContrasena: {
    flexDirection: 'row',
    gap: 7,
  },
  campoContrasena: {
    flex: 1,
  },
  botonHuella: {
    width: 54,
    height: 52,
  },
  mensaje: {
    marginTop: spacing.xs,
  },
  listaDemo: {
    gap: 8,
    marginTop: 10,
  },
  botonClaro: {
    backgroundColor: FIGMA.botonClaro,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonDemo: {
    minHeight: 52,
    paddingVertical: 6,
  },
  textoDemo: {
    fontSize: 16,
    lineHeight: 20,
  },
  espaciador: {
    flexGrow: 1,
    minHeight: spacing.lg,
  },
  atenuado: {
    opacity: 0.6,
  },
  presionado: {
    opacity: 0.85,
  },
});
