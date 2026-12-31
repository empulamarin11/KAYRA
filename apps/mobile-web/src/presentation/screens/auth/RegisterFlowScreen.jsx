import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { errorNombre } from '../../../domain/identity/validacionesAcceso.js';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';

const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  tarjetaCalida: '#FAF0DC',
  campo: '#F2F7F6',
  botonClaro: '#E8F3EC',
  borde: 'rgba(15, 118, 110, 0.14)',
  error: '#B4534B',
  chip: '#E8F3EC',
});

const Tarjeta = ({ children, calida = false }) => (
    <View style={[styles.tarjeta, calida && styles.tarjetaCalida]}>{children}</View>
);

const Etiqueta = ({ children, estilo }) => (
    <Typography variant="body" color={FIGMA.textoSuave} style={[styles.etiqueta, estilo]}>
      {children}
    </Typography>
);

const Campo = (props) => (
    <TextInput placeholderTextColor={FIGMA.textoSuave} style={styles.campo} {...props} />
);

export const RegisterFlowScreen = () => {
  const router = useRouter();
  useWindowDimensions();

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [usuario, setUsuario] = useState('');
  const [cedula, setCedula] = useState('');
  const [celular, setCelular] = useState('');
  const [password, setPassword] = useState('');
  const [codigo, setCodigo] = useState('');
  const [aceptaLopdp, setAceptaLopdp] = useState(false);

  const [estadoUsuario, setEstadoUsuario] = useState(null); // null | 'disponible' | 'ocupado'
  const [sugerencias, setSugerencias] = useState([]);
  const [errorForm, setErrorForm] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const limpio = usuario.trim().toLowerCase();
    if (limpio.length < 3) {
      setEstadoUsuario(null);
      setSugerencias([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await kayraApi.checkUsername(limpio);
        if (res.available) {
          setEstadoUsuario('disponible');
          setSugerencias([]);
        } else {
          setEstadoUsuario('ocupado');
          setSugerencias(res.suggestions || []);
        }
      } catch {
        setEstadoUsuario(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [usuario]);

  const formularioCompleto =
      nombre.trim().length >= 2 &&
      apellido.trim().length >= 2 &&
      usuario.trim().length >= 3 &&
      estadoUsuario !== 'ocupado' &&
      cedula.trim().length >= 6 &&
      celular.trim().length >= 7 &&
      password.length >= 8 &&
      aceptaLopdp;

  const puedeEnviar = formularioCompleto && !ocupado;

  const crearCuenta = async () => {
    if (!puedeEnviar) {
      setErrorForm('Completa todos los campos y acepta la LOPDP para continuar.');
      return;
    }
    setErrorForm(null);
    const errNom = errorNombre(nombre);
    if (errNom) return setErrorForm(errNom);
    if (apellido.trim().length < 2) return setErrorForm('Ingresa tu apellido.');
    if (usuario.trim().length < 3) return setErrorForm('El usuario debe tener al menos 3 caracteres.');
    if (estadoUsuario === 'ocupado') return setErrorForm('Ese usuario ya está ocupado. Elige una sugerencia.');
    if (cedula.trim().length < 6) return setErrorForm('Ingresa tu número de cédula.');
    if (celular.trim().length < 7) return setErrorForm('Ingresa tu número de celular.');
    if (password.length < 8) return setErrorForm('La contraseña debe tener al menos 8 caracteres.');
    if (!aceptaLopdp) {
      return setErrorForm('Debes aceptar el consentimiento de datos personales (LOPDP) para continuar.');
    }

    setOcupado(true);
    try {
      await kayraApi.registerAccountV2({
        first_name: nombre.trim(),
        last_name: apellido.trim(),
        username: usuario.trim().toLowerCase(),
        national_id: cedula.trim(),
        phone_number: celular.trim(),
        password,
        role: 'caregiver',
        institutional_code: codigo.trim() || null,
        share_realtime_location: false,
        share_biometrics_and_kawsay: false,
        consent_lopdp: true,
        consent_version: 'v1',
      });

      router.replace('/(auth)/login');
    } catch (err) {
      setErrorForm(err?.message || 'No se pudo crear la cuenta.');
      if (err?.suggestions?.length) {
        setEstadoUsuario('ocupado');
        setSugerencias(err.suggestions);
      }
    } finally {
      setOcupado(false);
    }
  };

  return (
      <AuthOnboardingTemplate fondo={<FondoAcceso />} centrado={false}>
        <Pressable
            onPress={() => router.replace('/')}
            style={styles.botonAtras}
            accessibilityRole="button"
            accessibilityLabel="Volver a la bienvenida"
        >
          <ChevronLeft size={20} color={FIGMA.verde} strokeWidth={2.6} />
        </Pressable>

        <View style={styles.titulos}>
          <Typography variant="display" color={FIGMA.textoFuerte} style={styles.titulo}>
            Crea tu cuenta
          </Typography>
          <Typography variant="body" color={FIGMA.textoSuave} style={styles.subtitulo}>
            Después de iniciar sesión podrás vincularte con tu círculo de cuidado.
          </Typography>
        </View>

        <Tarjeta>
          <Etiqueta>Nombre</Etiqueta>
          <Campo
              value={nombre}
              onChangeText={(t) => { setErrorForm(null); setNombre(t); }}
              placeholder="Ej. Sofía"
              autoCapitalize="words"
              maxLength={40}
          />

          <Etiqueta estilo={styles.separado}>Apellido</Etiqueta>
          <Campo
              value={apellido}
              onChangeText={(t) => { setErrorForm(null); setApellido(t); }}
              placeholder="Ej. Andrade"
              autoCapitalize="words"
              maxLength={40}
          />

          <Etiqueta estilo={styles.separado}>Usuario (único)</Etiqueta>
          <Campo
              value={usuario}
              onChangeText={(t) => { setErrorForm(null); setUsuario(t.toLowerCase().replace(/\s+/g, '')); }}
              placeholder="Ej. sofia24"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={24}
          />
          {estadoUsuario === 'disponible' ? (
              <Typography variant="caption" color={FIGMA.verde}>Usuario disponible</Typography>
          ) : null}
          {estadoUsuario === 'ocupado' ? (
              <View style={styles.bloqueError}>
                <Typography variant="caption" color={FIGMA.error}>Usuario ocupado. Elige uno:</Typography>
                <View style={styles.filaChips}>
                  {sugerencias.map((s) => (
                      <Pressable key={s} onPress={() => setUsuario(s)} style={styles.chip}>
                        <Typography variant="caption" color={FIGMA.verde}>{s}</Typography>
                      </Pressable>
                  ))}
                </View>
              </View>
          ) : null}

          <Etiqueta estilo={styles.separado}>Cédula</Etiqueta>
          <Campo
              value={cedula}
              onChangeText={(t) => { setErrorForm(null); setCedula(t); }}
              placeholder="Ej. 1712345678"
              keyboardType="number-pad"
              maxLength={15}
          />

          <Etiqueta estilo={styles.separado}>Celular</Etiqueta>
          <Campo
              value={celular}
              onChangeText={(t) => { setErrorForm(null); setCelular(t); }}
              placeholder="Ej. 0991234567"
              keyboardType="phone-pad"
              maxLength={15}
          />

          <Etiqueta estilo={styles.separado}>Contraseña</Etiqueta>
          <Campo
              value={password}
              onChangeText={(t) => { setErrorForm(null); setPassword(t); }}
              placeholder="Mínimo 8 caracteres"
              secureTextEntry
              autoCapitalize="none"
          />
        </Tarjeta>

        <Tarjeta calida>
          <Etiqueta>Código institucional (opcional)</Etiqueta>
          <Campo
              value={codigo}
              onChangeText={(t) => setCodigo(t.toUpperCase())}
              placeholder="Ej. KAYRA-2026"
              autoCapitalize="characters"
              maxLength={20}
          />
        </Tarjeta>

        <Tarjeta>
          <Pressable
              onPress={() => { setErrorForm(null); setAceptaLopdp((v) => !v); }}
              style={styles.filaLopdp}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: aceptaLopdp }}
          >
            <View style={[styles.cajaLopdp, aceptaLopdp && styles.cajaLopdpActiva]}>
              {aceptaLopdp ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
            </View>
            <Typography variant="caption" color={FIGMA.textoSuave} style={styles.textoLopdp}>
              Acepto el tratamiento de mis datos personales según la Ley Orgánica de Protección de Datos Personales (LOPDP). Mi cédula se guarda enmascarada y puedo revocar mis permisos en cualquier momento.
            </Typography>
          </Pressable>

          {errorForm ? (
              <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="assertive" style={styles.mensajeError}>
                {errorForm}
              </Typography>
          ) : null}
        </Tarjeta>

        <View style={styles.espaciador} />
        <BotonDegradado
            etiqueta="Crear cuenta"
            conFlecha
            idDegradado="degradadoCrearCuenta"
            cargando={ocupado}
            deshabilitado={!puedeEnviar}
            onPress={puedeEnviar ? crearCuenta : undefined}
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
  botonAtras: {
    width: 44,
    height: 42,
    borderRadius: 16,
    backgroundColor: FIGMA.botonClaro,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulos: { gap: 6, paddingHorizontal: spacing.xs },
  titulo: { fontSize: 32, lineHeight: 36, fontWeight: '700' },
  subtitulo: { fontSize: 15, lineHeight: 20 },
  tarjeta: {
    backgroundColor: FIGMA.tarjeta,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
    ...sombraTarjeta,
  },
  tarjetaCalida: { backgroundColor: FIGMA.tarjetaCalida },
  etiqueta: { fontSize: 15, lineHeight: 19 },
  separado: { marginTop: 6 },
  campo: {
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    backgroundColor: FIGMA.campo,
    paddingHorizontal: 13,
    fontSize: 15,
    fontWeight: '600',
    color: FIGMA.textoFuerte,
  },
  bloqueError: { gap: 4, marginTop: 2 },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: FIGMA.chip,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: FIGMA.borde,
  },
  filaLopdp: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cajaLopdp: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: FIGMA.verde,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cajaLopdpActiva: { backgroundColor: FIGMA.verde },
  textoLopdp: { flex: 1, fontSize: 14, lineHeight: 19 },
  mensajeError: { marginTop: 6 },
  espaciador: { flexGrow: 1, minHeight: spacing.md },
});