import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BotonDegradado } from '../atoms/BotonDegradado.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';
import { MarcoFigma, useBordesFigma } from '../atoms/MarcoFigma.jsx';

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
  const { top } = useBordesFigma();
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
      <MarcoFigma>
        <ScrollView style={styles.fondo} contentContainerStyle={[styles.contenido, { paddingTop: Math.max(top, 24) + 14 }]}>
          <View style={styles.encabezado}>
            <Typography color={FIGMA.texto} accessibilityRole="header" style={styles.titulo}>Calculadora</Typography>
            {/* Punto ámbar: transmisión silenciosa activa, sin sonido ni vibración. */}
            <View style={styles.puntoSilencioso} accessibilityLabel="Transmisión silenciosa activa" />
          </View>

          <View style={styles.pantalla}>
            <TextoFigma talla={17} color={FIGMA.textoSuave} align="right" numberOfLines={1}>
              {progreso > 0 ? 'Volviendo…' : estado.expresion || ' '}
            </TextoFigma>
            <Typography color={FIGMA.texto} align="right" style={styles.numero} numberOfLines={1} adjustsFontSizeToFit>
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
                      <TextoFigma talla={26} alto={30} fuerte color={esIgual ? '#FFFFFF' : FIGMA.texto}>{tecla}</TextoFigma>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <TextoFigma talla={11} alto={14} fuerte color={FIGMA.textoSuave} align="center" style={styles.ayuda}>
            Mantén presionado «=» durante 3 s para volver.
          </TextoFigma>

          <BotonDegradado etiqueta="Salir" onPress={onExitStealth} idDegradado="degradadoSalirCalculadora" estilo={styles.botonSalir} />
        </ScrollView>
      </MarcoFigma>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: FIGMA.fondo },
  contenido: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 28 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4, paddingRight: 8 },
  titulo: { fontSize: 27, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal', lineHeight: 30 },
  puntoSilencioso: { marginBottom: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: FIGMA.ambar },
  pantalla: {
    marginTop: 29,
    height: 161,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 23,
    backgroundColor: FIGMA.pantalla,
    overflow: 'hidden',
    boxShadow: '0px 12px 32px rgba(15, 118, 110, 0.08)',
  },
  numero: { marginTop: 33, fontSize: 48, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal', lineHeight: 55 },
  barraEspera: { position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: FIGMA.ambar },
  teclado: { marginTop: 29, marginRight: 8, gap: 13 },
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
  presionada: { opacity: 0.8 },
  ayuda: { marginTop: 49, paddingLeft: 12 },
  botonSalir: { marginTop: 15 },
});
