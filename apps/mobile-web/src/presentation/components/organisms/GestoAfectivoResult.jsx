import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ESTADO_ENVIO_GESTO, GESTO, SEGUNDOS_ACUSE } from '../../../domain/communication/gestosHapticos.js';
import { Typography } from '../atoms/Typography.jsx';

/** Ilustraciones exportadas del Figma (PNG 3x). */
const IMAGEN = Object.freeze({
  beso: require('../../../../assets/gestos/beso.png'),
  camila: require('../../../../assets/gestos/avatar-camila.png'),
  mamaElena: require('../../../../assets/gestos/avatar-mama-elena.png'),
});

/**
 * Colores de "Cariño enviado" (1:2358), "Abrazo · 05 Enviado" (2002:16) y "Beso · 04 Enviado" (12:1493).
 * Los estados sin confirmación usan el ámbar de KAYRA: no se muestra "vibrando" sin acuse de la pulsera.
 */
const FIGMA = Object.freeze({
  texto: '#163C36',
  textoSuave: '#506B65',
  boton: '#0F766E',
  botonSuave: '#DFF2EB',
  onda: '#10B981',
  barraFondo: '#DDEBE6',
});
const TONO = Object.freeze({
  [GESTO.TOQUE_CALMA]: { pildora: '#E8F5F1', textoPildora: '#0F766E', tarjeta: '#E9F7F0' },
  [GESTO.ABRAZO]: { pildora: '#E7F5EE', textoPildora: '#0F766E', tarjeta: '#E9F7F0' },
  [GESTO.BESO]: { pildora: '#FCE7EF', textoPildora: '#BE123C', tarjeta: '#FDF0F4' },
});
const TONO_AVISO = Object.freeze({ pildora: '#FEF3C7', textoPildora: '#92400E', tarjeta: '#FFF8E6' });
const NOMBRE_GESTO = Object.freeze({ [GESTO.TOQUE_CALMA]: 'toque de calma', [GESTO.ABRAZO]: 'abrazo', [GESTO.BESO]: 'beso' });

/** Textos de cada estado. Los de "entregado" son los del Figma. */
export const textosDelEnvio = (envio, nombre) => {
  const gesto = NOMBRE_GESTO[envio.gesto];
  if (envio.estado === ESTADO_ENVIO_GESTO.ENTREGADO) {
    if (envio.gesto === GESTO.ABRAZO) return { titulo: '¡Abrazo enviado!', subtitulo: `Tu cariño ya va en camino a ${nombre}.`, mensaje: 'Abrazo enviado con cariño' };
    if (envio.gesto === GESTO.BESO) return { titulo: `¡Beso enviado a ${nombre}!`, subtitulo: 'Un gesto de cariño que viaja hasta su pulsera.', mensaje: 'Su pulsera ya recibió tu beso' };
    return { titulo: '¡Cariño enviado!', subtitulo: '', mensaje: `Pulsera vibrando con cariño.\n${nombre} sabrá que estás cerca.` };
  }
  if (envio.estado === ESTADO_ENVIO_GESTO.SOLICITADO) {
    return { titulo: `Enviando ${gesto}…`, subtitulo: `Esperando que la pulsera de ${nombre} lo confirme.`, mensaje: 'Conectando con la pulsera' };
  }
  if (envio.estado === ESTADO_ENVIO_GESTO.NO_ENVIADO) {
    return { titulo: 'No se pudo enviar', subtitulo: `La pulsera de ${nombre} no está conectada.`, mensaje: `Tu ${gesto} no salió. Inténtalo cuando la pulsera tenga señal.` };
  }
  if (envio.estado === ESTADO_ENVIO_GESTO.FALLIDO) {
    return { titulo: 'La pulsera no pudo vibrar', subtitulo: envio.motivoFallo || 'La pulsera respondió con un error.', mensaje: `Tu ${gesto} no llegó. Inténtalo de nuevo.` };
  }
  return { titulo: 'Sin confirmación', subtitulo: `La pulsera no respondió en ${SEGUNDOS_ACUSE} s.`, mensaje: `No sabemos si ${nombre} sintió tu ${gesto}. Puedes intentarlo de nuevo.` };
};

/** Ondas del Figma (círculos de 208 y 144 px, verde #10B981 con 22 % y 55 % de opacidad). */
const Ondas = ({ color }) => (
  <Svg width={208} height={208} viewBox="0 0 208 208" style={styles.ondas} pointerEvents="none">
    <Circle cx="104" cy="104" r="103" strokeWidth="2" stroke={color} strokeOpacity="0.22" fill="none" />
    <Circle cx="104" cy="104" r="71" strokeWidth="2" stroke={color} strokeOpacity="0.55" fill="none" />
  </Svg>
);

const Centro = ({ gesto, aviso }) => {
  if (gesto === GESTO.ABRAZO) {
    return (
      <View style={styles.avatares}>
        <Image source={IMAGEN.camila} style={styles.avatar} accessibilityLabel="Camila" />
        <Image source={IMAGEN.mamaElena} style={[styles.avatar, styles.avatarDerecha]} accessibilityLabel="Mamá Elena" />
      </View>
    );
  }
  if (gesto === GESTO.BESO) {
    return (
      <View style={[styles.circuloBeso, aviso && styles.circuloAviso]}>
        {/* El PNG del Figma trae fondo #F8EADB: el círculo interior usa ese mismo color. */}
        <View style={styles.fondoBeso} />
        <Image source={IMAGEN.beso} style={styles.imagenBeso} resizeMode="contain" />
      </View>
    );
  }
  return (
    <View style={[styles.circulo, aviso && { backgroundColor: '#B45309' }]}>
      <Typography variant="display" color="#FFFFFF" align="center" style={styles.corazon}>♡</Typography>
    </View>
  );
};

/** Barra de espera del acuse (la "Barra_Tiempo" del Figma de abrazo). */
const useProgresoEspera = (activo) => {
  const [progreso, setProgreso] = useState(0);
  useEffect(() => {
    if (!activo) { setProgreso(0); return undefined; }
    const inicio = Date.now();
    const temporizador = setInterval(() => setProgreso(Math.min(1, (Date.now() - inicio) / (SEGUNDOS_ACUSE * 1000))), 250);
    return () => clearInterval(temporizador);
  }, [activo]);
  return progreso;
};

/**
 * Resultado de un gesto háptico (Integrante 2): "Enviando…", "¡Abrazo enviado!", "Sin confirmación", etc.
 * Sólo dice que la pulsera vibró cuando el envío está ENTREGADO (con acuse de la cápsula).
 * @param {{envio: object, nombrePortadora?: string, portadoraId?: string, etiquetaVolver?: string, onVolver: () => void, onReintentar?: () => void}} props
 */
export const GestoAfectivoResult = ({ envio, nombrePortadora = 'Camila', portadoraId = '', etiquetaVolver = 'Volver', onVolver, onReintentar }) => {
  const esperando = envio.estado === ESTADO_ENVIO_GESTO.SOLICITADO;
  const aviso = envio.terminado && !envio.entregado;
  const progreso = useProgresoEspera(esperando);
  const tono = aviso ? TONO_AVISO : TONO[envio.gesto];
  const { titulo, subtitulo, mensaje } = textosDelEnvio(envio, nombrePortadora);

  return (
    <View style={styles.raiz} accessibilityLiveRegion="polite">
      <View style={[styles.pildora, { backgroundColor: tono.pildora }]}>
        <Typography variant="caption" color={tono.textoPildora} align="center" style={styles.textoPildora}>
          {`PARA ${nombrePortadora.toUpperCase()}${portadoraId ? ` · ${portadoraId}` : ''}`}
        </Typography>
      </View>

      <Typography variant="display" color={FIGMA.texto} align="center" style={styles.titulo}>{titulo}</Typography>
      {subtitulo ? <Typography variant="body" color={FIGMA.textoSuave} align="center" style={styles.subtitulo}>{subtitulo}</Typography> : null}

      <View style={[styles.tarjeta, { backgroundColor: tono.tarjeta }]}>
        <View style={styles.escena}>
          <Ondas color={aviso ? '#F59E0B' : FIGMA.onda} />
          <Centro gesto={envio.gesto} aviso={aviso} />
        </View>
        <Typography variant="body" color={FIGMA.texto} align="center" style={styles.mensaje}>{mensaje}</Typography>
      </View>

      {esperando || (envio.entregado && envio.gesto === GESTO.ABRAZO) ? (
        <View style={styles.barra}>
          <View style={[styles.progreso, { width: `${(esperando ? progreso : 1) * 100}%` }]} />
        </View>
      ) : null}

      <View style={styles.acciones}>
        {aviso && onReintentar ? (
          <Pressable onPress={onReintentar} accessibilityRole="button" accessibilityLabel="Intentar de nuevo" style={({ pressed }) => [styles.botonSuave, pressed && styles.presionado]}>
            <Typography variant="bodyBold" color="#115E59" align="center" style={styles.textoBoton}>Intentar de nuevo</Typography>
          </Pressable>
        ) : null}
        <Pressable onPress={onVolver} disabled={esperando} accessibilityRole="button" accessibilityLabel={etiquetaVolver} style={({ pressed }) => [styles.boton, (pressed || esperando) && styles.presionado]}>
          <Typography variant="bodyBold" color="#FFFFFF" align="center" style={styles.textoBoton}>{etiquetaVolver}</Typography>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  raiz: { width: '100%', maxWidth: 430, alignSelf: 'center', alignItems: 'center' },
  pildora: { minWidth: 208, height: 32, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center' },
  textoPildora: { fontSize: 12, lineHeight: 18, fontWeight: '600', letterSpacing: 0.3 },
  titulo: { marginTop: 24, fontSize: 31, lineHeight: 39, fontWeight: '700' },
  subtitulo: { marginTop: 6, fontSize: 15, lineHeight: 21 },
  tarjeta: {
    marginTop: 24,
    width: '100%',
    height: 320,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#163C36',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  escena: { marginTop: 24, width: 208, height: 208, alignItems: 'center', justifyContent: 'center' },
  ondas: { position: 'absolute', left: 0, top: 0 },
  circulo: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: FIGMA.boton },
  corazon: { fontSize: 54, lineHeight: 62, fontWeight: '700' },
  avatares: { flexDirection: 'row' },
  avatar: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: '#FFFFFF' },
  avatarDerecha: { marginLeft: -9 },
  circuloBeso: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FBD5DF' },
  circuloAviso: { backgroundColor: '#FDE68A' },
  fondoBeso: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: '#F8EADB' },
  imagenBeso: { width: 60, height: 60 },
  mensaje: { marginTop: 4, paddingHorizontal: 16, fontSize: 15, lineHeight: 21 },
  barra: { marginTop: 20, width: '100%', height: 8, borderRadius: 999, overflow: 'hidden', backgroundColor: FIGMA.barraFondo },
  progreso: { height: 8, borderRadius: 999, backgroundColor: FIGMA.onda },
  acciones: { marginTop: 28, width: '100%', gap: 12 },
  boton: { height: 56, borderRadius: 16, justifyContent: 'center', backgroundColor: FIGMA.boton },
  botonSuave: { height: 56, borderRadius: 16, justifyContent: 'center', backgroundColor: FIGMA.botonSuave },
  textoBoton: { fontSize: 15, lineHeight: 21 },
  presionado: { opacity: 0.6 },
});
