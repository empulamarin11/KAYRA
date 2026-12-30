import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { ChevronRight, MapPin } from 'lucide-react-native';
import { NIVEL_RIESGO } from '../../../domain/safety/valueObjects.js';
import { Typography } from '../atoms/Typography.jsx';

/** Medidas y colores del marco "Mapa de recorrido" de Figma A2 (nodo 1:1844) y B1 (nodo 1:2256). */
const ANCHO = 350;
const ALTO = 420;
const FIGMA = Object.freeze({
  fondo: '#DDECE3',
  calle: '#FFFFFF',
  manzana: '#D2E3D9',
  rio: '#C5E3E6',
  ruta: '#0F766E',
  texto: '#163C36',
  textoRuta: '#0F766E',
  verde: '#10B981',
  verdeRelleno: '#BFE8D3',
  ambar: '#F59E0B',
  ambarBorde: '#B7791F',
  ambarRelleno: '#FBE7BF',
  coral: '#E11D48',
  coralRelleno: '#FBD5DC',
});
const ESTILO_ZONA = Object.freeze({
  [NIVEL_RIESGO.SEGURA]: { relleno: FIGMA.verdeRelleno, borde: FIGMA.ruta, punto: FIGMA.verde, orden: 0 },
  [NIVEL_RIESGO.PRECAUCION]: { relleno: FIGMA.ambarRelleno, borde: FIGMA.ambarBorde, punto: FIGMA.ambar, orden: 1 },
  [NIVEL_RIESGO.PELIGROSA]: { relleno: FIGMA.coralRelleno, borde: FIGMA.coral, punto: FIGMA.coral, orden: 2 },
});
const estiloDe = (geocerca) => ESTILO_ZONA[geocerca.nivelRiesgo] ?? ESTILO_ZONA[NIVEL_RIESGO.PRECAUCION];
const METROS_POR_GRADO = 111320;
// Zona útil para dibujar: deja libre la píldora de arriba y la leyenda de abajo.
const AREA = Object.freeze({ izquierda: 28, derecha: 322, arriba: 78, abajo: 356 });
// B1 · En Vivo usa un marco más bajo (350 × 308 en Figma): el SVG se recorta 56 px arriba y abajo.
const ALTO_CUIDADORA = 308;
const AREA_CUIDADORA = Object.freeze({ izquierda: 28, derecha: 322, arriba: 112, abajo: 312 });
// Encuadre mínimo (~450 m) para que un solo punto no quede con un zoom exagerado.
const METROS_MINIMOS_ENCUADRE = 450;

const nombreCorto = (nombre = '') => nombre.split('·')[0].trim();

/**
 * Proyección equirectangular local en metros: el este-oeste se corrige con cos(latitud), así las
 * distancias y los radios de las zonas quedan a escala real en los dos ejes.
 * @param {Array<{latitud: number, longitud: number, radioMetros?: number}>} puntos
 */
const crearProyeccion = (puntos, area = AREA) => {
  const latitudReferencia = puntos.reduce((suma, p) => suma + p.latitud, 0) / puntos.length;
  const metrosPorGradoLon = METROS_POR_GRADO * Math.cos((latitudReferencia * Math.PI) / 180);
  const aMetros = ({ latitud, longitud }) => ({ este: longitud * metrosPorGradoLon, norte: latitud * METROS_POR_GRADO });
  const extremos = puntos.flatMap((p) => {
    const m = aMetros(p);
    const r = p.radioMetros ?? 0;
    return [{ este: m.este - r, norte: m.norte - r }, { este: m.este + r, norte: m.norte + r }];
  });
  const minEste = Math.min(...extremos.map((m) => m.este));
  const maxEste = Math.max(...extremos.map((m) => m.este));
  const minNorte = Math.min(...extremos.map((m) => m.norte));
  const maxNorte = Math.max(...extremos.map((m) => m.norte));
  const anchoMetros = Math.max(maxEste - minEste, METROS_MINIMOS_ENCUADRE);
  const altoMetros = Math.max(maxNorte - minNorte, METROS_MINIMOS_ENCUADRE);
  const pxPorMetro = Math.min((area.derecha - area.izquierda) / anchoMetros, (area.abajo - area.arriba) / altoMetros);
  const centroEste = (minEste + maxEste) / 2;
  const centroNorte = (minNorte + maxNorte) / 2;
  const centroX = (area.izquierda + area.derecha) / 2;
  const centroY = (area.arriba + area.abajo) / 2;
  return {
    punto: (coordenada) => {
      const m = aMetros(coordenada);
      return { x: centroX + (m.este - centroEste) * pxPorMetro, y: centroY - (m.norte - centroNorte) * pxPorMetro };
    },
    pxPorMetro,
  };
};

/**
 * Polígono irregular de seis lados, como las zonas dibujadas en Figma. Sus vértices van por fuera
 * del círculo real de la geocerca (radio / cos 30°), así todo punto dentro de la zona se ve dentro.
 */
const poligonoZona = ({ x, y }, radio) => [1, 1.07, 1.02, 1.1, 1.04, 1.06]
  .map((factor, i) => {
    const angulo = (Math.PI / 3) * i - Math.PI / 2;
    const r = (radio / Math.cos(Math.PI / 6)) * factor;
    return `${(x + Math.cos(angulo) * r).toFixed(1)},${(y + Math.sin(angulo) * r).toFixed(1)}`;
  })
  .join(' ');

/** "hace 12 s", "hace 3 min", "hace 2 h". */
const haceCuanto = (desdeIso, ahora) => {
  const instante = Date.parse(desdeIso ?? '');
  if (!Number.isFinite(instante)) return null;
  const segundos = Math.max(0, Math.round((ahora - instante) / 1000));
  if (segundos < 60) return `hace ${segundos} s`;
  if (segundos < 3600) return `hace ${Math.floor(segundos / 60)} min`;
  return `hace ${Math.floor(segundos / 3600)} h`;
};

/** Fondo urbano decorativo: calles, manzanas y río del mapa vectorial de Figma. */
const FondoUrbano = () => (
  <>
    <Rect x="0" y="0" width={ANCHO} height={ALTO} fill={FIGMA.fondo} />
    {[[18, 40, 40, 26], [70, 40, 34, 22], [168, 36, 36, 28], [228, 30, 28, 46], [282, 36, 40, 30], [20, 236, 32, 46], [84, 290, 26, 22], [180, 310, 40, 26], [250, 352, 28, 22], [290, 356, 36, 26]]
      .map(([x, y, w, h]) => <Rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="6" fill={FIGMA.manzana} />)}
    <Path d="M -10 262 C 60 250 90 208 160 222 S 250 300 360 292" stroke={FIGMA.rio} strokeWidth="18" fill="none" />
    <Path d="M 0 100 L 350 92" stroke={FIGMA.calle} strokeWidth="10" />
    <Path d="M 0 208 L 350 192" stroke={FIGMA.calle} strokeWidth="9" />
    <Path d="M 0 318 L 350 336" stroke={FIGMA.calle} strokeWidth="11" />
    <Path d="M 140 0 L 150 420" stroke={FIGMA.calle} strokeWidth="9" />
    <Path d="M 210 0 L 222 420" stroke={FIGMA.calle} strokeWidth="11" />
    <Path d="M 282 0 L 290 190 L 340 420" stroke={FIGMA.calle} strokeWidth="9" fill="none" />
  </>
);

/**
 * Mapa de Rikuy (Integrante 2) para A2 · Mi ruta segura (vista "portadora") y el mapa familiar de
 * B1 · En Vivo (vista "cuidadora"). Dibuja a escala real las geocercas, la posición que entrega
 * ConsultarRutaSegura y el recorrido en vivo recibido. Es vectorial: sin API keys, igual en web y móvil.
 * onAbrirCapsula (opcional): muestra el botón "Mi pulsera ›" en la esquina, que lleva a 08 · Cápsula.
 * @param {{ruta: object, recorrido?: Array<object>, nombrePortadora?: string, vista?: 'portadora'|'cuidadora', onAbrirCapsula?: () => void}} props
 */
export const RutaSeguraMap = ({ ruta, recorrido = [], nombrePortadora = 'Camila', vista = 'portadora', onAbrirCapsula }) => {
  const esCuidadora = vista === 'cuidadora';
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!esCuidadora) return undefined;
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, [esCuidadora]);

  const posicion = ruta?.posicion ?? null;
  const geocercas = ruta?.geocercas ?? [];
  const sinSenal = Boolean(ruta?.continuidad?.sinSenal);
  const nivel = ruta?.riesgo?.nivel;
  const puntos = [
    ...geocercas.map((g) => ({ ...g.centro, radioMetros: g.radioMetros })),
    ...recorrido,
    ...(posicion ? [posicion] : []),
  ];
  const proyeccion = puntos.length > 0 ? crearProyeccion(puntos, esCuidadora ? AREA_CUIDADORA : AREA) : null;
  const altoVisible = esCuidadora ? ALTO_CUIDADORA : ALTO;
  const recorte = (ALTO - altoVisible) / 2;

  const zonas = proyeccion ? [...geocercas]
    .sort((a, b) => estiloDe(a).orden - estiloDe(b).orden)
    .map((geocerca) => ({
      geocerca,
      centro: proyeccion.punto(geocerca.centro),
      radio: Math.max(8, geocerca.radioMetros * proyeccion.pxPorMetro),
    })) : [];
  const marcador = proyeccion && posicion ? proyeccion.punto(posicion) : null;
  const trazo = proyeccion && recorrido.length > 1
    ? recorrido.map((p, i) => { const { x, y } = proyeccion.punto(p); return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ')
    : null;
  const colorMarcador = sinSenal ? FIGMA.ambar : nivel === NIVEL_RIESGO.PELIGROSA ? FIGMA.coral : FIGMA.verde;

  const segura = geocercas.find((g) => g.nivelRiesgo === NIVEL_RIESGO.SEGURA);
  const hayPrecaucion = geocercas.some((g) => g.nivelRiesgo === NIVEL_RIESGO.PRECAUCION);
  const hayPeligrosa = geocercas.some((g) => g.nivelRiesgo === NIVEL_RIESGO.PELIGROSA);
  // Con los tres niveles en el mapa se usan textos cortos para que la leyenda entre en una línea.
  const corta = Boolean(segura) && hayPrecaucion && hayPeligrosa;
  const leyenda = [
    segura ? { clave: 'segura', color: FIGMA.verde, texto: `${corta ? 'Segura' : 'Zona segura'} · ${nombreCorto(segura.nombre)}` } : null,
    hayPrecaucion ? { clave: 'precaucion', color: FIGMA.ambar, texto: corta ? 'Precaución' : 'Sector de precaución' } : null,
    hayPeligrosa ? { clave: 'peligrosa', color: FIGMA.coral, texto: corta ? 'Peligrosa' : 'Zona peligrosa' } : null,
  ].filter(Boolean);

  const hace = haceCuanto(ruta?.continuidad?.ultimoLatidoEn, ahora);
  const detalle = !posicion
    ? 'Buscando ubicación…'
    : sinSenal
      ? 'Sin señal · última ubicación conocida'
      : ruta.enVivo ? 'En vivo · ubicación de la pulsera' : 'Punto de prueba';
  const estadoCuidadora = !ruta
    ? { texto: 'Conectando…', color: FIGMA.ambar }
    : sinSenal
      ? { texto: hace ? `Sin señal · ${hace}` : 'Sin señal', color: FIGMA.ambar }
      : ruta.enVivo && hace
        ? { texto: `Conectada ${hace}`, color: FIGMA.verde }
        : { texto: 'Punto de prueba', color: FIGMA.ambar };

  return (
    <View style={[styles.marco, { aspectRatio: ANCHO / altoVisible }]} accessibilityLabel={`Mapa de ${nombrePortadora}. ${esCuidadora ? estadoCuidadora.texto : detalle}`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <FondoUrbano />
        {zonas.map(({ geocerca, centro, radio }) => (
          <Polygon
            key={geocerca.identificador}
            points={poligonoZona(centro, radio)}
            fill={estiloDe(geocerca).relleno}
            stroke={estiloDe(geocerca).borde}
            strokeWidth="1.2"
            strokeDasharray="4 3"
            opacity={0.92}
          />
        ))}
        {trazo ? <Path d={trazo} stroke={FIGMA.ruta} strokeWidth="2" strokeDasharray="6 4" strokeLinejoin="round" fill="none" /> : null}
        {marcador ? (
          <>
            <Circle cx={marcador.x} cy={marcador.y} r="14" fill={colorMarcador} opacity={0.22} />
            <Circle cx={marcador.x} cy={marcador.y} r="7" fill={colorMarcador} stroke="#FFFFFF" strokeWidth="2.5" />
          </>
        ) : null}
      </Svg>

      {marcador ? (
        <View style={[styles.pildoraPortadora, {
          left: `${(Math.max(4, Math.min(ANCHO - 96, marcador.x - 38)) / ANCHO) * 100}%`,
          top: `${(Math.max(4, marcador.y - recorte - 40) / altoVisible) * 100}%`,
        }]}>
          <View style={[styles.puntoPortadora, { backgroundColor: colorMarcador }]} />
          <Typography variant="micro" color={FIGMA.textoRuta} style={styles.textoPildora} numberOfLines={1}>{nombrePortadora}</Typography>
        </View>
      ) : null}

      <View style={styles.encabezado}>
        {esCuidadora ? (
          <View style={styles.pildoraLugar} accessibilityLiveRegion="polite">
            <View style={[styles.puntoEstado, { backgroundColor: estadoCuidadora.color }]} />
            <Typography variant="bodyBold" color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>{estadoCuidadora.texto}</Typography>
          </View>
        ) : (
          <>
            <View style={styles.filaEncabezado}>
              <View style={[styles.pildoraLugar, styles.encoger]}>
                <MapPin size={15} color={FIGMA.texto} />
                <Typography variant="bodyBold" color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>
                  {posicion?.etiqueta || 'Ubicación de la pulsera'}
                </Typography>
              </View>
              {onAbrirCapsula ? (
                <Pressable onPress={onAbrirCapsula} accessibilityRole="button" accessibilityLabel="Ver mi pulsera" style={({ pressed }) => [styles.botonPulsera, pressed && { opacity: 0.85 }]}>
                  <Typography variant="bodyBold" color={FIGMA.textoRuta} style={styles.textoLugar}>Mi pulsera</Typography>
                  <ChevronRight size={16} color={FIGMA.textoRuta} />
                </Pressable>
              ) : null}
            </View>
            <Typography variant="micro" color={sinSenal ? '#92400E' : FIGMA.texto} style={styles.detalle}>{detalle}</Typography>
          </>
        )}
      </View>

      {leyenda.length > 0 ? (
        <View style={styles.leyenda}>
          {leyenda.map((item) => (
            <View key={item.clave} style={styles.itemLeyenda}>
              <View style={[styles.puntoLeyenda, { backgroundColor: item.color }]} />
              <Typography variant="caption" color={FIGMA.texto} style={styles.textoLeyenda} numberOfLines={1}>{item.texto}</Typography>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  marco: {
    width: '100%',
    aspectRatio: ANCHO / ALTO,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: FIGMA.fondo,
    shadowColor: '#0F766E',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  encabezado: { position: 'absolute', left: 12, top: 12, right: 12, gap: 6 },
  pildoraLugar: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 33,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  puntoEstado: { width: 10, height: 10, borderRadius: 5 },
  filaEncabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  encoger: { flexShrink: 1 },
  botonPulsera: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 33, paddingLeft: 12, paddingRight: 8, borderRadius: 999, backgroundColor: '#FFFFFF' },
  textoLugar: { fontSize: 13, lineHeight: 17, flexShrink: 1 },
  detalle: { marginLeft: 2, fontSize: 11, lineHeight: 17, fontWeight: '600' },
  pildoraPortadora: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 24,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  puntoPortadora: { width: 12, height: 12, borderRadius: 6 },
  textoPildora: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  leyenda: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
  },
  itemLeyenda: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  puntoLeyenda: { width: 8, height: 8, borderRadius: 4 },
  textoLeyenda: { fontSize: 12, lineHeight: 17, fontWeight: '600', flexShrink: 1 },
});
