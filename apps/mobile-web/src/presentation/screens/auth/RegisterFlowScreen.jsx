import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { errorNombre } from '../../../domain/identity/validacionesAcceso.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { useEscalaFigma } from '../../components/atoms/MarcoFigma.jsx';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { InterruptorKayra } from '../../components/atoms/InterruptorKayra.jsx';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { EncabezadoPasos } from '../../components/molecules/EncabezadoPasos.jsx';
import { CapsulaIlustracion } from '../../components/organisms/CapsulaIlustracion.jsx';
import { AccesoTemplate } from '../../components/templates/AccesoTemplate.jsx';

/** Colores exactos de Figma (03 · 04 · 04B · 05). */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  verde: '#0F766E',
  tarjeta: '#FFFCF5',
  tarjetaCalida: '#FAF0DC',
  campo: '#F2F7F6',
  borde: 'rgba(15, 118, 110, 0.1)',
  error: '#B4534B',
});

const ROLES = Object.freeze([
  Object.freeze({ valor: 'caregiver', etiqueta: 'Familiar / Cuidador' }),
  Object.freeze({ valor: 'carrier', etiqueta: 'Portador de pulsera' }),
]);

/** Tiempo que dura la prueba de vibración antes de mostrar 04B. */
const DURACION_PRUEBA_MS = 1200;

const Tarjeta = ({ children, calida = false, estilo }) => (
  <View style={[styles.tarjeta, calida && styles.tarjetaCalida, estilo]}>{children}</View>
);

const Campo = (props) => (
  <TextInput placeholderTextColor={FIGMA.textoSuave} style={styles.campo} {...props} />
);

const Titulos = ({ titulo, subtitulo }) => (
  <>
    <Typography variant="display" color={FIGMA.textoFuerte} accessibilityRole="header" style={styles.titulo}>{titulo}</Typography>
    <TextoFigma style={styles.subtitulo}>{subtitulo}</TextoFigma>
  </>
);

/**
 * Registro en 3 pasos según Figma:
 *  - Paso 1 · 03 Perfil y respaldo: nombre, rol y código institucional opcional.
 *  - Paso 2 · 04 Vincular pulsera → 04B Pulsera vinculada (prueba de vibración).
 *  - Paso 3 · 05 Tu privacidad: interruptores de consentimiento LOPDP y regalo de +100 Puntos de Calma.
 * Ningún permiso viene activado: la persona los enciende de forma expresa (LOPDP).
 */
export const RegisterFlowScreen = () => {
  const router = useRouter();
  const registerAccount = useKayraStore((s) => s.registerAccount);
  const width = useWindowDimensions().width / useEscalaFigma();

  const [paso, setPaso] = useState(1);
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState('caregiver');
  const [codigo, setCodigo] = useState('');
  const [errorNombreTexto, setErrorNombreTexto] = useState(null);
  const [estadoPulsera, setEstadoPulsera] = useState('detectada'); // detectada | probando | vinculada
  const [compartirUbicacion, setCompartirUbicacion] = useState(false);
  const [alertasRutina, setAlertasRutina] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const temporizador = useRef(null);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const anchoIlustracion = Math.min(width - 40, 480) - 44;
  const tallaRol = Math.min(16, (width - 81) / 19.31);
  const rolElegido = ROLES.find((opcion) => opcion.valor === rol)?.etiqueta;

  const volver = () => {
    if (paso === 1) router.replace('/');
    else setPaso(paso - 1);
  };

  const continuarPaso1 = () => {
    const mensaje = errorNombre(nombre);
    setErrorNombreTexto(mensaje);
    if (!mensaje) setPaso(2);
  };

  const probarVibracion = () => {
    setEstadoPulsera('probando');
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setEstadoPulsera('vinculada'), DURACION_PRUEBA_MS);
  };

  const activarProteccion = async () => {
    setOcupado(true);
    const creada = await registerAccount({
      full_name: nombre.trim(),
      role: rol,
      share_realtime_location: compartirUbicacion,
      share_biometrics_and_kawsay: alertasRutina,
    });
    setOcupado(false);
    router.replace(creada.role === 'carrier' ? '/(carrier)' : '/(caregiver)');
  };

  const vinculada = estadoPulsera === 'vinculada';

  const pie = {
    1: <BotonDegradado etiqueta="Vincular pulsera" idDegradado="degradadoPaso1" onPress={continuarPaso1} />,
    2: <BotonDegradado etiqueta={vinculada ? 'Siguiente' : 'Continuar a privacidad'} conFlecha idDegradado="degradadoPaso2" onPress={() => setPaso(3)} />,
    3: <BotonDegradado etiqueta="Activar protección y entrar" conFlecha idDegradado="degradadoPaso3" cargando={ocupado} onPress={activarProteccion} />,
  }[paso];

  return (
    <AccesoTemplate key={paso} pie={pie}>
      <View style={styles.pasos}><EncabezadoPasos paso={paso} onVolver={volver} /></View>

      {paso === 1 ? (
        <>
          <Titulos titulo={'Crea tu perfil\nfamiliar'} subtitulo="Elige cómo quieres participar en tu círculo." />
          <Tarjeta estilo={styles.tarjetaPerfil}>
            <TextoFigma>Nombre completo</TextoFigma>
            <Campo
              value={nombre}
              onChangeText={(texto) => { setErrorNombreTexto(null); setNombre(texto); }}
              placeholder="Ej. Sofía Andrade"
              autoCapitalize="words"
              maxLength={60}
              accessibilityLabel="Nombre completo"
            />
            {errorNombreTexto ? (
              <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="polite" style={styles.error}>{errorNombreTexto}</Typography>
            ) : null}
            <TextoFigma style={styles.etiquetaRol}>Rol en el círculo</TextoFigma>
            <View style={styles.filaRoles}>
              {ROLES.map((opcion) => (
                <BotonClaro
                  key={opcion.valor}
                  etiqueta={opcion.etiqueta}
                  activo={rol === opcion.valor}
                  onPress={() => setRol(opcion.valor)}
                  estilo={styles.botonRol}
                >
                  <TextoFigma talla={tallaRol} fuerte color={FIGMA.verde} align="center" numberOfLines={1} adjustsFontSizeToFit style={styles.textoRol}>{opcion.etiqueta}</TextoFigma>
                </BotonClaro>
              ))}
            </View>
            <TextoFigma talla={11} alto={14} fuerte style={styles.rolElegido}>{`Rol elegido: ${rolElegido}`}</TextoFigma>
          </Tarjeta>

          <Tarjeta calida estilo={styles.tarjetaCodigo}>
            <TextoFigma talla={17}>¿Tienes código institucional?</TextoFigma>
            <TextoFigma talla={15} style={styles.detalleCodigo}>Colegio, clínica o municipio · Acceso gratuito</TextoFigma>
            <TextoFigma style={styles.etiquetaCodigo}>Código opcional</TextoFigma>
            <Campo
              value={codigo}
              onChangeText={(texto) => setCodigo(texto.toUpperCase())}
              placeholder="Ej. KAYRA-2026"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={20}
              accessibilityLabel="Código institucional opcional"
            />
          </Tarjeta>
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <Titulos titulo={'Conecta tu\ncápsula KAYRA'} subtitulo="Acerca la pulsera para completar la vinculación." />
          <Tarjeta estilo={styles.tarjetaCapsula}>
            <CapsulaIlustracion ancho={anchoIlustracion} vibrando={estadoPulsera === 'probando'} />
            <View style={styles.filaEstado}>
              <View style={styles.punto} />
              <TextoFigma color={FIGMA.verde}>{vinculada ? 'Pulsera vinculada' : 'Pulsera detectada'}</TextoFigma>
            </View>
            <TextoFigma talla={vinculada ? 14 : 16} style={styles.nota}>La pulsera usa poca batería.</TextoFigma>
          </Tarjeta>

          <BotonClaro
            etiqueta={vinculada ? 'Cápsula vinculada y vibrando' : 'Probar vibración'}
            onPress={vinculada ? undefined : probarVibracion}
            deshabilitado={estadoPulsera === 'probando'}
            estilo={styles.botonProbar}
          >
            <View style={styles.filaCentrada}>
              {vinculada ? <Check size={14} color={FIGMA.verde} strokeWidth={3} /> : null}
              <TextoFigma fuerte color={FIGMA.verde}>
                {vinculada ? 'Cápsula vinculada y vibrando' : estadoPulsera === 'probando' ? 'Vibrando…' : 'Probar vibración'}
              </TextoFigma>
            </View>
          </BotonClaro>
          <TextoFigma color={FIGMA.verde} align="center" accessibilityLiveRegion="polite" style={styles.resultado}>
            {vinculada ? '¡Vibración confirmada!' : 'Prueba de conexión'}
          </TextoFigma>
        </>
      ) : null}

      {paso === 3 ? (
        <>
          <Titulos titulo="Cuidar sin vigilar" subtitulo="Tú decides qué comparte KAYRA con tu círculo." />
          <Tarjeta estilo={styles.tarjetaPermisos}>
            <View style={styles.filaPermiso}>
              <TextoFigma style={styles.textoPermiso}>Compartir ubicación en alertas</TextoFigma>
              <InterruptorKayra valor={compartirUbicacion} onCambio={setCompartirUbicacion} etiqueta="Compartir ubicación en alertas" />
            </View>
            <View style={styles.filaPermiso}>
              <TextoFigma style={styles.textoPermiso}>Alertas preventivas de rutina</TextoFigma>
              <InterruptorKayra valor={alertasRutina} onCambio={setAlertasRutina} etiqueta="Alertas preventivas de rutina" />
            </View>
            <View style={styles.filaPermiso}>
              <TextoFigma style={[styles.textoPermiso, styles.textoPermisoLargo]}>Control revocable en cualquier momento</TextoFigma>
              <InterruptorKayra valor bloqueado etiqueta="Control revocable en cualquier momento, siempre activo" />
            </View>
          </Tarjeta>

          <Tarjeta calida estilo={styles.tarjetaRegalo}>
            <TextoFigma talla={11} alto={14} fuerte>✦  REGALO DE INICIO</TextoFigma>
            <TituloFigma color={FIGMA.textoFuerte} style={styles.regaloTitulo}>+100 Puntos de Calma</TituloFigma>
            <TextoFigma style={styles.regaloDetalle}>Insignia Primer Paso incluida</TextoFigma>
          </Tarjeta>
        </>
      ) : null}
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

// Medidas tomadas de los marcos de Figma de 390 × 844.
const styles = StyleSheet.create({
  pasos: { marginTop: 9 },
  titulo: { marginTop: 18, marginLeft: 4, fontSize: 32, lineHeight: 36, minHeight: 72, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
  // El subtítulo de Figma llega casi al borde derecho de la pantalla.
  subtitulo: { marginTop: 14, marginLeft: 4, marginRight: -18 },
  tarjeta: { marginTop: 24, backgroundColor: FIGMA.tarjeta, borderRadius: 24, paddingLeft: 18, paddingRight: 26, ...sombraTarjeta },
  tarjetaCalida: { backgroundColor: FIGMA.tarjetaCalida },
  tarjetaPerfil: { paddingTop: 18, paddingBottom: 14 },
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
  error: { marginTop: 4 },
  etiquetaRol: { marginTop: 8 },
  filaRoles: { flexDirection: 'row', gap: 8, marginTop: 7, marginLeft: -5, marginRight: -6 },
  botonRol: { flex: 1 },
  textoRol: { width: '106%', maxWidth: '106%' },
  rolElegido: { marginTop: 5 },
  tarjetaCodigo: { marginTop: 21, paddingTop: 17, paddingLeft: 17, paddingBottom: 6 },
  detalleCodigo: { marginTop: 4, marginRight: -16 },
  etiquetaCodigo: { marginTop: 21, marginLeft: 1, marginBottom: 2 },
  tarjetaCapsula: { paddingTop: 16, paddingBottom: 48 },
  filaEstado: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14, marginLeft: 1 },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: FIGMA.verde },
  nota: { marginTop: 10 },
  botonProbar: { marginTop: 24 },
  filaCentrada: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultado: { marginTop: 15, marginLeft: 12 },
  tarjetaPermisos: { marginTop: 28, paddingLeft: 17, paddingRight: 25, paddingTop: 11, paddingBottom: 25, gap: 16 },
  filaPermiso: { flexDirection: 'row', alignItems: 'center', height: 52 },
  textoPermiso: { flex: 1, marginTop: -6 },
  textoPermisoLargo: { marginTop: 14 },
  tarjetaRegalo: { marginTop: 26, paddingLeft: 17, paddingTop: 15, paddingBottom: 22 },
  regaloTitulo: { marginTop: 8, fontSize: 24, lineHeight: 30 },
  regaloDetalle: { marginTop: 10 },
});
