import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Typography } from '../atoms/Typography.jsx';

/** Colores y medidas del Figma A5 · Modo silencioso camuflado (nodo 1:2199). */
const FIGMA = Object.freeze({
  fondo: '#F8FAFC',
  texto: '#163C36',
  textoSuave: '#405C53',
  pantalla: '#FFFCF5',
  tecla: '#E8F3EC',
  operador: '#DCE2E4',
  igual: '#253339',
  borde: 'rgba(15, 118, 110, 0.10)',
  ambar: '#F59E0B',
  degradadoInicio: '#0F766E',
  degradadoFin: '#115E59',
});

const TECLAS = Object.freeze([
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '−'],
  ['C', '0', '=', '+'],
]);
const OPERADORES = Object.freeze(['÷', '×', '−', '+']);
const CODIGO_SOS = '911';
const MS_PARA_VOLVER = 3000;

export const ESTADO_INICIAL = Object.freeze({ pantalla: '0', guardado: null, operador: null, expresion: '' });

const operar = (a, b, operador) => {
  if (operador === '+') return a + b;
  if (operador === '−') return a - b;
  if (operador === '×') return a * b;
  return b === 0 ? 0 : a / b;
};
const formatear = (numero) => String(Number(numero.toFixed(6)));

/**
 * Lógica pura de la calculadora camuflada. Devuelve el nuevo estado y, si se marcó
 * el código secreto 911 seguido de «=», la señal `sos: true` (sin mostrar nada distinto).
 */
export const presionarTecla = (estado, tecla) => {
  if (tecla === 'C') return { estado: ESTADO_INICIAL, sos: false };
  if (OPERADORES.includes(tecla)) {
    const valor = estado.guardado !== null && estado.operador
      ? operar(estado.guardado, Number(estado.pantalla), estado.operador)
      : Number(estado.pantalla);
    return { estado: { pantalla: '0', guardado: valor, operador: tecla, expresion: `${formatear(valor)} ${tecla}` }, sos: false };
  }
  if (tecla === '=') {
    if (estado.guardado === null && estado.pantalla === CODIGO_SOS) return { estado: ESTADO_INICIAL, sos: true };
    if (estado.guardado === null || !estado.operador) return { estado, sos: false };
    const resultado = formatear(operar(estado.guardado, Number(estado.pantalla), estado.operador));
    return { estado: { pantalla: resultado, guardado: null, operador: null, expresion: `${estado.expresion} ${estado.pantalla} =` }, sos: false };
  }
  if (estado.pantalla.length >= 12) return { estado, sos: false };
  return { estado: { ...estado, pantalla: estado.pantalla === '0' ? tecla : `${estado.pantalla}${tecla}` }, sos: false };
};

/**
 * A5 · Modo Silencioso camuflado (Integrante 2). Calculadora funcional que oculta KAYRA.
 * - Mantener «=» 3 s o tocar «Salir» vuelve a A2 · Mi ruta segura.
 * - Marcar 911 y «=» pide ayuda en silencio: la pantalla se ve igual que una calculadora normal.
 * @param {{visible: boolean, onExitStealth: () => void, onSilentSos: () => void}} props
 */
export const StealthCalculatorOverlay = ({ visible, onExitStealth, onSilentSos }) => {
  const [estado, setEstado] = useState(ESTADO_INICIAL);
  const [progreso, setProgreso] = useState(0);
  const temporizador = useRef(null);
  const mantuvoIgual = useRef(false);

  const detenerEspera = () => {
    if (temporizador.current) clearInterval(temporizador.current);
    temporizador.current = null;
    setProgreso(0);
  };
  useEffect(() => detenerEspera, []);
  useEffect(() => { if (!visible) { setEstado(ESTADO_INICIAL); detenerEspera(); } }, [visible]);

  const tocar = (tecla) => {
    // Si «=» se mantuvo hasta salir, ese toque no debe contarse como operación.
    if (tecla === '=' && mantuvoIgual.current) { mantuvoIgual.current = false; return; }
    const { estado: nuevo, sos } = presionarTecla(estado, tecla);
    setEstado(nuevo);
    if (sos) onSilentSos?.();
  };

  const empezarEspera = () => {
    mantuvoIgual.current = false;
    const inicio = Date.now();
    temporizador.current = setInterval(() => {
      const transcurrido = Date.now() - inicio;
      setProgreso(Math.min(1, transcurrido / MS_PARA_VOLVER));
      if (transcurrido >= MS_PARA_VOLVER) {
        mantuvoIgual.current = true;
        detenerEspera();
        onExitStealth?.();
      }
    }, 100);
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onExitStealth}>
      <ScrollView style={styles.fondo} contentContainerStyle={styles.contenido}>
        <View style={styles.encabezado}>
          <Typography variant="h1" color={FIGMA.texto} style={styles.titulo}>Calculadora</Typography>
          {/* Punto ámbar: transmisión silenciosa activa, sin sonido ni vibración. */}
          <View style={styles.puntoSilencioso} accessibilityLabel="Transmisión silenciosa activa" />
        </View>

        <View style={styles.pantalla}>
          <Typography variant="body" color={FIGMA.textoSuave} align="right" style={styles.expresion} numberOfLines={1}>
            {progreso > 0 ? 'Volviendo…' : estado.expresion || ' '}
          </Typography>
          <Typography variant="display" color={FIGMA.texto} align="right" style={styles.numero} numberOfLines={1} adjustsFontSizeToFit>
            {estado.pantalla}
          </Typography>
          {progreso > 0 ? <View style={[styles.barraEspera, { width: `${progreso * 100}%` }]} /> : null}
        </View>

        <View style={styles.teclado}>
          {TECLAS.map((fila) => (
            <View key={fila.join('')} style={styles.fila}>
              {fila.map((tecla) => {
                const esIgual = tecla === '=';
                return (
                  <Pressable
                    key={tecla}
                    accessibilityRole="button"
                    accessibilityLabel={tecla}
                    onPress={() => tocar(tecla)}
                    onPressIn={esIgual ? empezarEspera : undefined}
                    onPressOut={esIgual ? detenerEspera : undefined}
                    style={({ pressed }) => [
                      styles.tecla,
                      OPERADORES.includes(tecla) && styles.teclaOperador,
                      esIgual && styles.teclaIgual,
                      pressed && styles.presionada,
                    ]}
                  >
                    <Typography variant="h1" color={esIgual ? '#FFFFFF' : FIGMA.texto} style={styles.textoTecla}>{tecla}</Typography>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <Typography variant="micro" color={FIGMA.textoSuave} align="center" style={styles.ayuda}>
          Mantén presionado «=» durante 3 s para volver.
        </Typography>

        <Pressable onPress={onExitStealth} accessibilityRole="button" accessibilityLabel="Salir" style={({ pressed }) => [styles.botonSalir, pressed && styles.presionada]}>
          <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="degradadoSalirCalculadora" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={FIGMA.degradadoInicio} />
                <Stop offset="1" stopColor={FIGMA.degradadoFin} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#degradadoSalirCalculadora)" />
          </Svg>
          <Typography variant="h3" color="#FFFFFF" align="center" style={styles.textoSalir}>Salir</Typography>
        </Pressable>
      </ScrollView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: FIGMA.fondo },
  contenido: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 58, paddingBottom: 28 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4, paddingRight: 8 },
  titulo: { fontSize: 27, lineHeight: 30, fontWeight: '700' },
  puntoSilencioso: { width: 7, height: 7, borderRadius: 4, backgroundColor: FIGMA.ambar },
  pantalla: {
    marginTop: 29,
    height: 161,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 23,
    backgroundColor: FIGMA.pantalla,
    overflow: 'hidden',
    shadowColor: '#0F766E',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
    elevation: 3,
  },
  expresion: { fontSize: 17, lineHeight: 20 },
  numero: { marginTop: 12, fontSize: 49, lineHeight: 55, fontWeight: '700' },
  barraEspera: { position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: FIGMA.ambar },
  teclado: { marginTop: 28, gap: 13 },
  fila: { flexDirection: 'row', gap: 6 },
  tecla: {
    flex: 1,
    height: 80,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FIGMA.borde,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FIGMA.tecla,
  },
  teclaOperador: { backgroundColor: FIGMA.operador },
  teclaIgual: { backgroundColor: FIGMA.igual },
  textoTecla: { fontSize: 26, lineHeight: 29, fontWeight: '600' },
  presionada: { opacity: 0.8 },
  ayuda: { marginTop: 38, fontSize: 11, lineHeight: 14, fontWeight: '600' },
  botonSalir: {
    marginTop: 15,
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center',
    shadowColor: '#115E59',
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  textoSalir: { fontSize: 16, lineHeight: 20 },
});
