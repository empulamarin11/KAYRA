import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { NIVEL_RIESGO } from '../../../domain/safety/valueObjects.js';
import { IconoPunto } from '../atoms/IconosFigma.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

/** Medidas y colores del marco "Mapa de recorrido" de Figma A2 (nodo 1:1844) y B1 (nodo 1:2256). */
const ANCHO = 350;
const ALTO = 420;
// B1 · En Vivo usa un marco más bajo: 350 × 308 en Figma.
const ALTO_CUIDADORA = 308;
const FIGMA = Object.freeze({
  fondo: '#EAF2EA',
  calle: '#FFFFFF',
  manzana: '#DCE9DF',
  rio: '#C9E8E9',
  ruta: '#0F766E',
  texto: '#163C36',
  textoRuta: '#0F766E',
  verde: '#10B981',
  verdeBorde: '#2A9378',
  verdeRelleno: '#BCEAD3',
  ambar: '#F59E0B',
  ambarBorde: '#B7791F',
  ambarRelleno: '#F8E9C4',
  coral: '#E11D48',
  coralRelleno: '#FBD5DC',
});
const ESTILO_ZONA = Object.freeze({
  [NIVEL_RIESGO.SEGURA]: { relleno: FIGMA.verdeRelleno, borde: FIGMA.verdeBorde, orden: 0 },
  [NIVEL_RIESGO.PRECAUCION]: { relleno: FIGMA.ambarRelleno, borde: FIGMA.ambarBorde, orden: 1 },
  [NIVEL_RIESGO.PELIGROSA]: { relleno: FIGMA.coralRelleno, borde: FIGMA.coral, orden: 2 },
});
const estiloDe = (geocerca) => ESTILO_ZONA[geocerca.nivelRiesgo] ?? ESTILO_ZONA[NIVEL_RIESGO.PRECAUCION];
const METROS_POR_GRADO = 111320;
// Encuadre mínimo (~450 m) para que un solo punto no quede con un zoom exagerado.
const METROS_MINIMOS_ENCUADRE = 450;
// Márgenes libres dentro de lo visible: píldora de arriba y leyenda de abajo.
const MARGEN = Object.freeze({ lados: 28, arriba: 62, abajo: 54 });

const nombreCorto = (nombre = '') => nombre.split('·')[0].trim();

/**
 * Proyección equirectangular local en metros: el este-oeste se corrige con cos(latitud), así las
 * distancias y los radios de las zonas quedan a escala real en los dos ejes.
 * @param {Array<{latitud: number, longitud: number, radioMetros?: number}>} puntos
 * @param {{izquierda: number, derecha: number, arriba: number, abajo: number}} area - Zona útil, en unidades del dibujo.
 */
const crearProyeccion = (puntos, area) => {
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

const MANZANAS = [
  [13.5, 23, 33.5, 55], [55, 23, 23.5, 57], [108.5, 23, 45.5, 50], [166.5, 37, 36.5, 31], [225, 23.5, 31.5, 51], [296, 23.5, 43, 48],
  [15.5, 233, 48.5, 48], [83.5, 287.5, 29.5, 25], [179, 311, 43, 28], [14.5, 369, 38.5, 40], [158, 359, 58.5, 50], [249, 351, 28.5, 58], [287, 352.5, 50, 56],
];

/** Fondo urbano decorativo: calles, manzanas y río del mapa vectorial de Figma. */
const FondoUrbano = () => (
  <>
    <Rect x="-200" y="-200" width={ANCHO + 400} height={ALTO + 400} fill={FIGMA.fondo} />
    <Rect x="0" y="408.5" width={ANCHO} height="12" fill={FIGMA.manzana} />
    {MANZANAS.map(([x, y, w, h]) => <Rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="6" fill={FIGMA.manzana} />)}
    <Path d="M-10 346C105 354 98 268 168 234C240 194 222 286 360 316" stroke={FIGMA.rio} strokeWidth="22" fill="none" />
    <Path d="M-5 101.5L117.3 93L237.7 108L355 89.5M-5 212.6L117.3 202.7L211 186L355 205M-5 314L93.3 340.7L232.7 347.3L355 319M96 -5L88 154L72.5 271L59.5 425M211.3 -5L202.3 160L232.7 326L227 425M276.7 -5L282.7 124L300.3 294L346 414" stroke={FIGMA.calle} strokeWidth="8" fill="none" />
  </>
);

/** Zonas y recorrido dibujados en Figma. Se muestran mientras las zonas son las de demostración. */
const ESCENA = Object.freeze({ lugar: 'Av. 5 de Junio', zona: 'Colegio' });
const EscenaFigma = () => (
  <>
    <Path d="M21.7 133Q58 108 73 137.7L70 186.3L15.3 187.7Z" fill={FIGMA.verdeRelleno} stroke={FIGMA.verdeBorde} strokeWidth="1.2" strokeDasharray="4 3" />
    <Path d="M253 139.3Q306 115 328.7 139.3L341.3 252.7L290 289.3L237.3 252.7Z" fill={FIGMA.ambarRelleno} fillOpacity={0.94} stroke={FIGMA.ambarBorde} strokeWidth="1.2" strokeDasharray="4 3" />
    <Path d="M48.7 185.7L86 179L121 144L203.3 147.3L232.3 195.7L260.7 197L290 228.7" stroke={FIGMA.ruta} strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" fill="none" />
  </>
);

/**
 * Mapa de Rikuy (Integrante 2) para A2 · Mi ruta segura (vista "portadora") y el mapa familiar de
 * B1 · En Vivo (vista "cuidadora"). Dibuja a escala real las geocercas, la posición que entrega
 * ConsultarRutaSegura y el recorrido en vivo recibido. Vectorial: sin API keys, igual en web y móvil.
 * El dibujo mantiene su proporción en cualquier tamaño de marco, así las zonas nunca se deforman.
 * esDemostracion: las zonas son las de prueba y la pulsera no transmite; se dibuja la escena de Figma.
 * @param {{ruta: object, recorrido?: Array<object>, nombrePortadora?: string, vista?: 'portadora'|'cuidadora',
 *   esDemostracion?: boolean, estilo?: object}} props
 */
export const RutaSeguraMap = ({ ruta, recorrido = [], nombrePortadora = 'Camila', vista = 'portadora', esDemostracion = false, estilo }) => {
  const esCuidadora = vista === 'cuidadora';
  const altoBase = esCuidadora ? ALTO_CUIDADORA : ALTO;
  const [medida, setMedida] = useState({ width: ANCHO, height: altoBase });
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!esCuidadora) return undefined;
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, [esCuidadora]);

  // Escala uniforme (como "xMidYMid slice"): se calcula qué parte del dibujo queda visible.
  const escala = Math.max(medida.width / ANCHO, medida.height / ALTO) || 1;
  const desfaseX = (medida.width - ANCHO * escala) / 2;
  const desfaseY = (medida.height - ALTO * escala) / 2;
  const visible = {
    izquierda: -desfaseX / escala, derecha: (medida.width - desfaseX) / escala,
    arriba: -desfaseY / escala, abajo: (medida.height - desfaseY) / escala,
  };
  const area = {
    izquierda: visible.izquierda + MARGEN.lados, derecha: visible.derecha - MARGEN.lados,
    arriba: visible.arriba + MARGEN.arriba, abajo: visible.abajo - MARGEN.abajo,
  };
  const enPantalla = (x, y) => ({ left: x * escala + desfaseX, top: y * escala + desfaseY });
  const tallaLeyenda = medida.width < 345 ? 11 : 12;

  const posicion = ruta?.posicion ?? null;
  const geocercas = ruta?.geocercas ?? [];
  const sinSenal = Boolean(ruta?.continuidad?.sinSenal);
  const nivel = ruta?.riesgo?.nivel;
  const puntos = [
    ...geocercas.map((g) => ({ ...g.centro, radioMetros: g.radioMetros })),
    ...recorrido,
    ...(posicion ? [posicion] : []),
  ];
  const proyeccion = puntos.length > 0 ? crearProyeccion(puntos, area) : null;

  const zonas = proyeccion ? [...geocercas]
    .sort((a, b) => estiloDe(a).orden - estiloDe(b).orden)
    .map((geocerca) => ({
      geocerca,
      centro: proyeccion.punto(geocerca.centro),
      radio: Math.max(8, geocerca.radioMetros * proyeccion.pxPorMetro),
    })) : [];
  const marcador = proyeccion && posicion ? proyeccion.punto(posicion) : null;
  // La línea punteada es el recorrido real recibido en vivo, no un camino inventado.
  const trazo = proyeccion && recorrido.length > 1
    ? recorrido.map((p, i) => { const { x, y } = proyeccion.punto(p); return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ')
    : null;
  const colorMarcador = sinSenal ? FIGMA.ambar : nivel === NIVEL_RIESGO.PELIGROSA ? FIGMA.coral : FIGMA.verde;

  const pildora = esDemostracion
    ? enPantalla(45, 104)
    : marcador && enPantalla(Math.max(visible.izquierda + 4, Math.min(visible.derecha - 84, marcador.x - 38)), Math.max(visible.arriba + 4, marcador.y - 40));

  const segura = geocercas.find((g) => g.nivelRiesgo === NIVEL_RIESGO.SEGURA);
  const hayPrecaucion = geocercas.some((g) => g.nivelRiesgo === NIVEL_RIESGO.PRECAUCION);
  const hayPeligrosa = geocercas.some((g) => g.nivelRiesgo === NIVEL_RIESGO.PELIGROSA);
  // Con los tres niveles en el mapa se usan textos cortos para que la leyenda entre en una línea.
  const corta = Boolean(segura) && hayPrecaucion && hayPeligrosa;
  const leyenda = esDemostracion
    ? [{ clave: 'segura', color: FIGMA.verde, texto: `Zona segura · ${ESCENA.zona}` }, { clave: 'precaucion', color: FIGMA.ambar, texto: 'Sector de precaución', fijo: true }]
    : [
      segura ? { clave: 'segura', color: FIGMA.verde, texto: `${corta ? 'Segura' : 'Zona segura'} · ${nombreCorto(segura.nombre)}` } : null,
      hayPrecaucion ? { clave: 'precaucion', color: FIGMA.ambar, texto: corta ? 'Precaución' : 'Sector de precaución', fijo: !corta } : null,
      hayPeligrosa ? { clave: 'peligrosa', color: FIGMA.coral, texto: corta ? 'Peligrosa' : 'Zona peligrosa', fijo: !corta } : null,
    ].filter(Boolean);

  const hace = haceCuanto(ruta?.continuidad?.ultimoLatidoEn, ahora);
  const detalle = !posicion
    ? 'Buscando ubicación…'
    : sinSenal
      ? 'Sin señal · última ubicación conocida'
      : ruta.enVivo
        ? (posicion.origen === 'telefono' ? 'En vivo · GPS del celular' : 'En vivo · ubicación de la pulsera')
        : 'Punto de prueba';
  const estadoCuidadora = !ruta
    ? { texto: 'Conectando…', color: FIGMA.ambar }
    : sinSenal
      ? { texto: hace ? `Sin señal · ${hace}` : 'Sin señal', color: FIGMA.ambar }
      : ruta.enVivo && hace
        ? { texto: `Conectada ${hace}`, color: FIGMA.verde }
        : { texto: 'Punto de prueba', color: FIGMA.ambar };

  return (
    <View
      onLayout={({ nativeEvent }) => setMedida(nativeEvent.layout)}
      style={[styles.marco, esCuidadora && styles.marcoCuidadora, estilo]}
      accessibilityLabel={`Mapa de ${nombrePortadora}. ${esCuidadora ? estadoCuidadora.texto : detalle}`}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <FondoUrbano />
        {esDemostracion ? <EscenaFigma /> : zonas.map(({ geocerca, centro, radio }) => (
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
        {trazo && !esDemostracion ? <Path d={trazo} stroke={FIGMA.ruta} strokeWidth="2" strokeDasharray="6 4" strokeLinejoin="round" fill="none" /> : null}
        {marcador && !esDemostracion ? (
          <>
            <Circle cx={marcador.x} cy={marcador.y} r="14" fill={colorMarcador} opacity={0.22} />
            <Circle cx={marcador.x} cy={marcador.y} r="7" fill={colorMarcador} stroke="#FFFFFF" strokeWidth="2.5" />
          </>
        ) : null}
      </Svg>

      {pildora ? (
        <View style={[styles.pildoraPortadora, pildora]}>
          <View style={[styles.puntoPortadora, { backgroundColor: esDemostracion ? FIGMA.verde : colorMarcador }]} />
          <TextoFigma talla={11} alto={14} fuerte color={FIGMA.textoRuta} numberOfLines={1}>{nombrePortadora}</TextoFigma>
        </View>
      ) : null}

      <View style={styles.encabezado}>
        {esCuidadora ? (
          <View style={styles.pildoraLugar} accessibilityLiveRegion="polite">
            <View style={[styles.puntoEstado, { backgroundColor: estadoCuidadora.color }]} />
            <TextoFigma talla={13} alto={17} fuerte color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>{estadoCuidadora.texto}</TextoFigma>
          </View>
        ) : (
          <>
            <View style={styles.pildoraLugar}>
              <IconoPunto color={FIGMA.ruta} size={15} />
              <TextoFigma talla={13} alto={17} fuerte color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>
                {esDemostracion ? ESCENA.lugar : posicion?.etiqueta || 'Ubicación de la pulsera'}
              </TextoFigma>
            </View>
            <TextoFigma talla={11} alto={14} fuerte color={sinSenal ? '#92400E' : FIGMA.texto} style={styles.detalle}>{detalle}</TextoFigma>
          </>
        )}
      </View>

      {leyenda.length > 0 ? (
        <View style={styles.leyenda}>
          {leyenda.map((item) => (
            <View key={item.clave} style={[styles.itemLeyenda, item.fijo && styles.itemFijo]}>
              <View style={[styles.puntoLeyenda, { backgroundColor: item.color }]} />
              <TextoFigma talla={tallaLeyenda} alto={17} fuerte color={FIGMA.texto} style={item.fijo ? null : styles.textoLeyenda} numberOfLines={1}>{item.texto}</TextoFigma>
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
    boxShadow: '0px 12px 32px rgba(15, 118, 110, 0.08)',
  },
  marcoCuidadora: { aspectRatio: ANCHO / ALTO_CUIDADORA },
  encabezado: { position: 'absolute', left: 12, top: 12, right: 12, gap: 9 },
  pildoraLugar: {
    alignSelf: 'flex-start',
    minWidth: 144,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 33,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 16.5,
    backgroundColor: '#FFFFFF',
  },
  puntoEstado: { width: 10, height: 10, borderRadius: 5 },
  textoLugar: { flexShrink: 1 },
  detalle: { marginLeft: 2 },
  pildoraPortadora: {
    position: 'absolute',
    minWidth: 76,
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
  leyenda: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 17,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  itemLeyenda: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemFijo: { flexShrink: 0 },
  puntoLeyenda: { width: 8, height: 8, borderRadius: 4 },
  textoLeyenda: { flexShrink: 1 },
});
