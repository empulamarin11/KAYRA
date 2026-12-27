import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { errorNombre } from '../../../domain/identity/validacionesAcceso.js';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { InterruptorKayra } from '../../components/atoms/InterruptorKayra.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { EncabezadoPasos } from '../../components/molecules/EncabezadoPasos.jsx';
import { CapsulaIlustracion } from '../../components/organisms/CapsulaIlustracion.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';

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
  const { width } = useWindowDimensions();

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

  const anchoIlustracion = Math.min(width - spacing.lg * 2, 520) - 36;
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

  return (
    <AuthOnboardingTemplate fondo={<FondoAcceso />} centrado={false}>
      <EncabezadoPasos paso={paso} onVolver={volver} />

      {paso === 1 ? (
        <>
          <Titulos titulo={'Crea tu perfil\nfamiliar'} subtitulo="Elige cómo quieres participar en tu círculo." />
          <Tarjeta>
            <Etiqueta>Nombre completo</Etiqueta>
            <Campo
              value={nombre}
              onChangeText={(texto) => { setErrorNombreTexto(null); setNombre(texto); }}
              placeholder="Ej. Sofía Andrade"
              autoCapitalize="words"
              maxLength={60}
              accessibilityLabel="Nombre completo"
            />
            {errorNombreTexto ? (
              <Typography variant="caption" color={FIGMA.error} accessibilityLiveRegion="polite">{errorNombreTexto}</Typography>
            ) : null}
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
            <Typography variant="body" color={FIGMA.textoSuave} style={styles.preguntaCodigo}>¿Tienes código institucional?</Typography>
            <Typography variant="body" color={FIGMA.textoSuave} style={styles.detalleCodigo}>Colegio, clínica o municipio · Acceso gratuito</Typography>
            <Etiqueta estilo={styles.separado}>Código opcional</Etiqueta>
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

          <View style={styles.espaciador} />
          <BotonDegradado etiqueta="Vincular pulsera" idDegradado="degradadoPaso1" onPress={continuarPaso1} />
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <Titulos titulo={'Conecta tu\ncápsula KAYRA'} subtitulo="Acerca la pulsera para completar la vinculación." />
          <Tarjeta estilo={styles.tarjetaCapsula}>
            <CapsulaIlustracion ancho={anchoIlustracion} vibrando={estadoPulsera === 'probando'} />
            <Typography variant="body" color={FIGMA.verde} style={styles.estadoPulsera}>
              {vinculada ? '●  Pulsera vinculada' : '●  Pulsera detectada'}
            </Typography>
            <Typography variant="body" color={FIGMA.textoSuave} style={vinculada ? styles.notaPequena : styles.nota}>
              La pulsera usa poca batería.
            </Typography>
          </Tarjeta>

          <BotonClaro
            etiqueta={vinculada ? 'Cápsula vinculada y vibrando' : 'Probar vibración'}
            onPress={vinculada ? undefined : probarVibracion}
            deshabilitado={estadoPulsera === 'probando'}
          >
            <View style={styles.filaCentrada}>
              {vinculada ? <Check size={18} color={FIGMA.verde} strokeWidth={2.6} /> : null}
              <Typography variant="bodyBold" color={FIGMA.verde} style={styles.textoBoton}>
                {vinculada ? 'Cápsula vinculada y vibrando' : estadoPulsera === 'probando' ? 'Vibrando…' : 'Probar vibración'}
              </Typography>
            </View>
          </BotonClaro>
          <Typography variant="body" color={FIGMA.verde} align="center" style={styles.textoBoton}>
            {vinculada ? '¡Vibración confirmada!' : 'Prueba de conexión'}
          </Typography>

          <View style={styles.espaciador} />
          <BotonDegradado
            etiqueta={vinculada ? 'Siguiente' : 'Continuar a privacidad'}
            conFlecha
            idDegradado="degradadoPaso2"
            onPress={() => setPaso(3)}
          />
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
            <View style={styles.filaPermiso}>
              <Typography variant="body" color={FIGMA.textoSuave} style={styles.textoPermiso}>Control revocable en cualquier momento</Typography>
              <InterruptorKayra valor bloqueado etiqueta="Control revocable en cualquier momento, siempre activo" />
            </View>
          </Tarjeta>

          <Tarjeta calida>
            <Typography variant="micro" color={FIGMA.textoSuave} style={styles.regaloEtiqueta}>✦  REGALO DE INICIO</Typography>
            <Typography variant="h1" color={FIGMA.textoFuerte} style={styles.regaloTitulo}>+100 Puntos de Calma</Typography>
            <Typography variant="body" color={FIGMA.textoSuave} style={styles.textoBoton}>Insignia Primer Paso incluida</Typography>
          </Tarjeta>

          <View style={styles.espaciador} />
          <BotonDegradado
            etiqueta="Activar protección y entrar"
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
  titulos: {
    gap: 10,
    paddingHorizontal: spacing.xs,
  },
  titulo: {
    fontSize: 32,
    lineHeight: 36,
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
    paddingVertical: 17,
    gap: 6,
    ...sombraTarjeta,
  },
  tarjetaCalida: {
    backgroundColor: FIGMA.tarjetaCalida,
  },
  etiqueta: {
    fontSize: 16,
    lineHeight: 20,
  },
  separado: {
    marginTop: 8,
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
  },
  filaRoles: {
    flexDirection: 'row',
    gap: 8,
  },
  botonRol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  textoBoton: {
    fontSize: 16,
    lineHeight: 20,
  },
  rolElegido: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  preguntaCodigo: {
    fontSize: 17,
    lineHeight: 20,
  },
  detalleCodigo: {
    fontSize: 15,
    lineHeight: 18,
  },
  tarjetaCapsula: {
    gap: 10,
    paddingTop: 16,
    paddingBottom: 24,
  },
  estadoPulsera: {
    fontSize: 16,
    lineHeight: 20,
    marginTop: 4,
  },
  nota: {
    fontSize: 16,
    lineHeight: 20,
  },
  notaPequena: {
    fontSize: 14,
    lineHeight: 18,
  },
  filaCentrada: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tarjetaPermisos: {
    paddingVertical: 16,
    gap: 16,
  },
  filaPermiso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textoPermiso: {
    flex: 1,
    fontSize: 16,
    lineHeight: 20,
  },
  regaloEtiqueta: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
  regaloTitulo: {
    fontSize: 24,
    lineHeight: 27,
    fontWeight: '600',
    marginTop: 8,
  },
  espaciador: {
    flexGrow: 1,
    minHeight: spacing.md,
  },
});
