import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, QrCode } from 'lucide-react-native';
import { errorNombre } from '../../../domain/identity/validacionesAcceso.js';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { InterruptorKayra } from '../../components/atoms/InterruptorKayra.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { EncabezadoPasos } from '../../components/molecules/EncabezadoPasos.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';

const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  tarjetaCalida: '#FAF0DC',
  campo: '#F2F7F6',
  borde: 'rgba(15, 118, 110, 0.1)',
  error: '#B4534B',
  chip: '#E8F3EC',
});

const ROLES = Object.freeze([
  Object.freeze({ valor: 'caregiver', etiqueta: 'Familiar / Cuidador' }),
  Object.freeze({ valor: 'carrier', etiqueta: 'Portador de pulsera' }),
]);

const Tarjeta = ({ children, calida = false, estilo }) => (
    <View style={[styles.tarjeta, calida && styles.tarjetaCalida, estilo]}>{children}</View>
);

const Etiqueta = ({ children, estilo }) => (
    <Typography variant="body" color={FIGMA.textoSuave} style={[styles.etiqueta, estilo]}>{children}</Typography>
);

const Campo = (props) => (
    <TextInput placeholderTextColor={FIGMA.textoSuave} style={styles.campo} {...props} />
);

const Titulos = ({ titulo, subtitulo }) => (
    <View style={styles.titulos}>
      <Typography variant="display" color={FIGMA.textoFuerte} style={styles.titulo}>{titulo}</Typography>
      <Typography variant="body" color={FIGMA.textoSuave} style={styles.subtitulo}>{subtitulo}</Typography>
    </View>
);

export const RegisterFlowScreen = () => {
  const router = useRouter();
  const [paso, setPaso] = useState(1);

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [usuario, setUsuario] = useState('');
  const [cedula, setCedula] = useState('');
  const [celular, setCelular] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('caregiver');
  const [codigo, setCodigo] = useState('');

  const [estadoUsuario, setEstadoUsuario] = useState(null); // null | 'disponible' | 'ocupado'
  const [sugerencias, setSugerencias] = useState([]);
  const [codigoVinculo, setCodigoVinculo] = useState('');
  const [vinculoListo, setVinculoListo] = useState(false);

  const [compartirUbicacion, setCompartirUbicacion] = useState(false);
  const [alertasRutina, setAlertasRutina] = useState(false);
  const [aceptaLopdp, setAceptaLopdp] = useState(false);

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

  const rolElegido = ROLES.find((opcion) => opcion.valor === rol)?.etiqueta;

  const volver = () => {
    if (paso === 1) router.replace('/');
    else setPaso(paso - 1);
  };

  const continuarPaso1 = () => {
    setErrorForm(null);
    const errNom = errorNombre(nombre);
    if (errNom) return setErrorForm(errNom);
    if (apellido.trim().length < 2) return setErrorForm('Ingresa tu apellido.');
    if (usuario.trim().length < 3) return setErrorForm('El usuario debe tener al menos 3 caracteres.');
    if (estadoUsuario === 'ocupado') return setErrorForm('Ese usuario ya está ocupado. Elige una sugerencia.');
    if (cedula.trim().length < 6) return setErrorForm('Ingresa tu número de cédula.');
    if (celular.trim().length < 7) return setErrorForm('Ingresa tu número de celular.');
    if (password.length < 8) return setErrorForm('La contraseña debe tener al menos 8 caracteres.');
    setPaso(2);
  };

  const generarCodigoVinculo = () => {
    const base = (usuario || nombre || 'KAYRA').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5);
    const sufijo = Math.floor(1000 + Math.random() * 9000);
    setCodigoVinculo(`KQR-${base}-${sufijo}`);
    setVinculoListo(true);
  };

  const activarProteccion = async () => {
    setErrorForm(null);
    if (!aceptaLopdp) {
      setErrorForm('Debes aceptar el consentimiento LOPDP para crear tu cuenta.');
      return;
    }

    setOcupado(true);
    try {
      const creada = await kayraApi.registerAccountV2({
        first_name: nombre.trim(),
        last_name: apellido.trim(),
        username: usuario.trim().toLowerCase(),
        national_id: cedula.trim(),
        phone_number: celular.trim(),
        password,
        role: rol,
        institutional_code: codigo.trim() || null,
        share_realtime_location: compartirUbicacion,
        share_biometrics_and_kawsay: alertasRutina,
        consent_lopdp: true,
        consent_version: 'v1',
      });

      useKayraStore.setState({
        isAuthenticated: true,
        backendOnline: true,
        activeUserId: creada.kayra_id,
        activeRole: creada.role || rol,
      });

      router.replace((creada.role || rol) === 'carrier' ? '/(carrier)' : '/(caregiver)');
    } catch (err) {
      setErrorForm(err?.message || 'No se pudo registrar la cuenta.');
      if (err?.suggestions?.length) {
        setEstadoUsuario('ocupado');
        setSugerencias(err.suggestions);
        setPaso(1);
      }
    } finally {
      setOcupado(false);
    }
  };

  return (
      <AuthOnboardingTemplate fondo={<FondoAcceso />} centrado={false}>
        <EncabezadoPasos paso={paso} onVolver={volver} />

        {paso === 1 ? (
            <>
              <Titulos titulo={'Crea tu perfil\nfamiliar'} subtitulo="Registro con usuario único y datos minimizados." />
              <Tarjeta>
                <Etiqueta>Nombre</Etiqueta>
                <Campo value={nombre} onChangeText={(t) => { setErrorForm(null); setNombre(t); }} placeholder="Ej. Dayana" autoCapitalize="words" maxLength={40} />

                <Etiqueta estilo={styles.separado}>Apellido</Etiqueta>
                <Campo value={apellido} onChangeText={(t) => { setErrorForm(null); setApellido(t); }} placeholder="Ej. Pilatuña" autoCapitalize="words" maxLength={40} />

                <Etiqueta estilo={styles.separado}>Usuario (único)</Etiqueta>
                <Campo
                    value={usuario}
                    onChangeText={(t) => { setErrorForm(null); setUsuario(t.toLowerCase().replace(/\s+/g, '')); }}
                    placeholder="Ej. dayana17"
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
                <Campo value={cedula} onChangeText={(t) => { setErrorForm(null); setCedula(t); }} placeholder="Ej. 1712345678" keyboardType="number-pad" maxLength={15} />

                <Etiqueta estilo={styles.separado}>Celular</Etiqueta>
                <Campo value={celular} onChangeText={(t) => { setErrorForm(null); setCelular(t); }} placeholder="Ej. 0991234567" keyboardType="phone-pad" maxLength={15} />

                <Etiqueta estilo={styles.separado}>Contraseña</Etiqueta>
                <Campo value={password} onChangeText={(t) => { setErrorForm(null); setPassword(t); }} placeholder="Mínimo 8 caracteres" secureTextEntry autoCapitalize="none" />

                <Etiqueta estilo={styles.separado}>Rol en el círculo</Etiqueta>
                <View style={styles.filaRoles}>
                  {ROLES.map((opcion) => (
                      <BotonClaro
                          key={opcion.valor}
                          etiqueta={opcion.etiqueta}
                          activo={rol === opcion.valor}
                          onPress={() => setRol(opcion.valor)}
                          estilo={styles.botonRol}
                      >
                        <Typography variant="bodyBold" color={FIGMA.verde} align="center" style={styles.textoBoton}>{opcion.etiqueta}</Typography>
                      </BotonClaro>
                  ))}
                </View>
                <Typography variant="micro" color={FIGMA.textoSuave} style={styles.rolElegido}>{`Rol elegido: ${rolElegido}`}</Typography>
              </Tarjeta>

              <Tarjeta calida>
                <Etiqueta>Código institucional (opcional)</Etiqueta>
                <Campo value={codigo} onChangeText={(t) => setCodigo(t.toUpperCase())} placeholder="Ej. KAYRA-2026" autoCapitalize="characters" maxLength={20} />
              </Tarjeta>

              {errorForm ? <Typography variant="caption" color={FIGMA.error}>{errorForm}</Typography> : null}
              <View style={styles.espaciador} />
              <BotonDegradado etiqueta="Continuar a vinculación QR" idDegradado="degradadoPaso1" onPress={continuarPaso1} />
            </>
        ) : null}

        {paso === 2 ? (
            <>
              <Titulos titulo={'Vinculación por\ncódigo o QR'} subtitulo="Sin pulsera física: genera tu código único para enlazar tu círculo." />
              <Tarjeta estilo={styles.tarjetaCapsula}>
                <View style={styles.filaCentrada}>
                  <QrCode size={24} color={FIGMA.verde} />
                  <Typography variant="bodyBold" color={FIGMA.verde}>
                    {vinculoListo ? `Código listo: ${codigoVinculo}` : 'Listo para generar código de enlace'}
                  </Typography>
                </View>
                <Typography variant="body" color={FIGMA.textoSuave}>
                  Comparte este código o escanéalo desde el panel del familiar/portador.
                </Typography>
              </Tarjeta>

              <BotonClaro etiqueta="Generar código único" onPress={generarCodigoVinculo}>
                <View style={styles.filaCentrada}>
                  {vinculoListo ? <Check size={18} color={FIGMA.verde} strokeWidth={2.6} /> : null}
                  <Typography variant="bodyBold" color={FIGMA.verde} style={styles.textoBoton}>
                    {vinculoListo ? 'Regenerar código' : 'Generar código único'}
                  </Typography>
                </View>
              </BotonClaro>

              <View style={styles.espaciador} />
              <BotonDegradado etiqueta="Continuar a privacidad" conFlecha idDegradado="degradadoPaso2" onPress={() => setPaso(3)} />
            </>
        ) : null}

        {paso === 3 ? (
            <>
              <Titulos titulo="Cuidar sin vigilar" subtitulo="Tú decides qué comparte KAYRA con tu círculo." />
              <Tarjeta estilo={styles.tarjetaPermisos}>
                <View style={styles.filaPermiso}>
                  <Typography variant="body" color={FIGMA.textoSuave} style={styles.textoPermiso}>Compartir ubicación en alertas</Typography>
                  <InterruptorKayra valor={compartirUbicacion} onCambio={setCompartirUbicacion} etiqueta="Compartir ubicación en alertas" />
                </View>
                <View style={styles.filaPermiso}>
                  <Typography variant="body" color={FIGMA.textoSuave} style={styles.textoPermiso}>Alertas preventivas de rutina</Typography>
                  <InterruptorKayra valor={alertasRutina} onCambio={setAlertasRutina} etiqueta="Alertas preventivas de rutina" />
                </View>
                <Pressable onPress={() => { setErrorForm(null); setAceptaLopdp((v) => !v); }} style={styles.filaPermiso}>
                  <View style={[styles.cajaLopdp, aceptaLopdp && styles.cajaLopdpActiva]}>
                    {aceptaLopdp ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <Typography variant="caption" color={FIGMA.textoSuave} style={styles.textoPermiso}>
                    Acepto el tratamiento de datos según LOPDP (mi cédula se guarda enmascarada).
                  </Typography>
                </Pressable>
              </Tarjeta>

              {errorForm ? <Typography variant="caption" color={FIGMA.error}>{errorForm}</Typography> : null}
              <View style={styles.espaciador} />
              <BotonDegradado
                  etiqueta="Crear cuenta y entrar"
                  conFlecha
                  idDegradado="degradadoPaso3"
                  cargando={ocupado}
                  onPress={activarProteccion}
              />
            </>
        ) : null}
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
  titulos: { gap: 10, paddingHorizontal: spacing.xs },
  titulo: { fontSize: 32, lineHeight: 36, fontWeight: '700' },
  subtitulo: { fontSize: 16, lineHeight: 20 },
  tarjeta: {
    backgroundColor: FIGMA.tarjeta,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 17,
    gap: 6,
    ...sombraTarjeta,
  },
  tarjetaCalida: { backgroundColor: FIGMA.tarjetaCalida },
  etiqueta: { fontSize: 16, lineHeight: 20 },
  separado: { marginTop: 8 },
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
  filaRoles: { flexDirection: 'row', gap: 8 },
  botonRol: { flex: 1, paddingHorizontal: 4 },
  textoBoton: { fontSize: 16, lineHeight: 20 },
  rolElegido: { fontSize: 11, lineHeight: 14, fontWeight: '600', marginTop: 4 },
  tarjetaCapsula: { gap: 10, paddingVertical: 20 },
  filaCentrada: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tarjetaPermisos: { paddingVertical: 16, gap: 16 },
  filaPermiso: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  textoPermiso: { flex: 1, fontSize: 15, lineHeight: 20 },
  cajaLopdp: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: FIGMA.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cajaLopdpActiva: { backgroundColor: FIGMA.verde },
  espaciador: { flexGrow: 1, minHeight: spacing.md },
});