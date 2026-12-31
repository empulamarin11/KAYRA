import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { NIVEL_RIESGO } from '../../../domain/safety/valueObjects.js';
import { IconoPunto } from '../atoms/IconosFigma.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

/** Medidas y colores del marco "Mapa de recorrido" de Figma A2 (nodo 1:1844). */
const ANCHO = 350;
const ALTO = 420;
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
});
const METROS_POR_GRADO = 111320;
// Zona útil para dibujar: deja libre la píldora de arriba y la leyenda de abajo.
const AREA = Object.freeze({ izquierda: 76, derecha: 276, arriba: 120, abajo: 320 });

const esSegura = (geocerca) => geocerca.nivelRiesgo === NIVEL_RIESGO.SEGURA;
const nombreCorto = (nombre = '') => nombre.split('·')[0].trim();

/** Ajusta todas las coordenadas al recuadro del mapa, manteniendo la proporción. */
const crearProyeccion = (puntos) => {
  const latitudes = puntos.map((p) => p.latitud);
  const longitudes = puntos.map((p) => p.longitud);
  const centroLat = (Math.min(...latitudes) + Math.max(...latitudes)) / 2;
  const centroLon = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
  const spanLat = Math.max(Math.max(...latitudes) - Math.min(...latitudes), 0.004);
  const spanLon = Math.max(Math.max(...longitudes) - Math.min(...longitudes), 0.004);
  const pxPorGrado = Math.min((AREA.derecha - AREA.izquierda) / spanLon, (AREA.abajo - AREA.arriba) / spanLat);
  const centroX = (AREA.izquierda + AREA.derecha) / 2;
  const centroY = (AREA.arriba + AREA.abajo) / 2;
  return {
    punto: ({ latitud, longitud }) => ({
      x: centroX + (longitud - centroLon) * pxPorGrado,
      y: centroY - (latitud - centroLat) * pxPorGrado,
    }),
    pxPorMetro: pxPorGrado / METROS_POR_GRADO,
  };
};

/** Polígono irregular de seis lados, como las zonas dibujadas en Figma. */
const poligonoZona = ({ x, y }, radio) => [0.95, 1.05, 0.9, 1.08, 0.92, 1]
  .map((factor, i) => {
    const angulo = (Math.PI / 3) * i - Math.PI / 2;
    return `${(x + Math.cos(angulo) * radio * factor).toFixed(1)},${(y + Math.sin(angulo) * radio * factor * 1.15).toFixed(1)}`;
  })
  .join(' ');

const MANZANAS = [
  [13.5, 23, 33.5, 55], [55, 23, 23.5, 57], [108.5, 23, 45.5, 50], [166.5, 37, 36.5, 31], [225, 23.5, 31.5, 51], [296, 23.5, 43, 48],
  [15.5, 233, 48.5, 48], [83.5, 287.5, 29.5, 25], [179, 311, 43, 28], [14.5, 369, 38.5, 40], [158, 359, 58.5, 50], [249, 351, 28.5, 58], [287, 352.5, 50, 56],
];

/** Fondo urbano decorativo: calles, manzanas y río del mapa vectorial de Figma. */
const FondoUrbano = () => (
  <>
    <Rect x="0" y="0" width={ANCHO} height={ALTO} fill={FIGMA.fondo} />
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
 * Mapa de recorrido de A2 · Mi ruta segura. Dibuja las geocercas y la posición que entrega
 * ConsultarRutaSegura (vía useRutaSegura). Es un mapa vectorial: no usa API keys y funciona en web y móvil.
 * esDemostracion: las zonas son las de prueba y la pulsera no transmite; se dibuja la escena de Figma.
 * @param {{ruta: object, nombrePortadora?: string, esDemostracion?: boolean, estilo?: object}} props
 */
export const RutaSeguraMap = ({ ruta, nombrePortadora = 'Camila', esDemostracion = false, estilo }) => {
  const [medida, setMedida] = useState({ width: ANCHO, height: ALTO });
  // El dibujo se ajusta al marco completo para no cortar ninguna zona; la píldora del nombre lo sigue.
  const enPantalla = (x, y) => ({ left: (x * medida.width) / ANCHO, top: (y * medida.height) / ALTO });
  const tallaLeyenda = medida.width < 345 ? 11 : 12;
  const posicion = ruta?.posicion ?? null;
  const geocercas = ruta?.geocercas ?? [];
  const sinSenal = Boolean(ruta?.continuidad?.sinSenal);
  const puntos = [...geocercas.map((g) => g.centro), ...(posicion ? [posicion] : [])];
  const proyeccion = puntos.length > 0 ? crearProyeccion(puntos) : null;

  const zonas = proyeccion ? geocercas.map((geocerca) => ({
    geocerca,
    centro: proyeccion.punto(geocerca.centro),
    radio: Math.max(20, Math.min(44, geocerca.radioMetros * proyeccion.pxPorMetro)),
  })) : [];
  const marcador = proyeccion && posicion ? proyeccion.punto(posicion) : null;

  // Recorrido de referencia: desde la zona segura más cercana hasta la posición actual.
  const origen = marcador
    ? zonas.filter((z) => esSegura(z.geocerca))
      .sort((a, b) => Math.hypot(a.centro.x - marcador.x, a.centro.y - marcador.y) - Math.hypot(b.centro.x - marcador.x, b.centro.y - marcador.y))
      .find((z) => Math.hypot(z.centro.x - marcador.x, z.centro.y - marcador.y) > 24)
    : null;
  const recorrido = origen && marcador
    ? `M ${origen.centro.x} ${origen.centro.y} L ${(origen.centro.x + marcador.x) / 2} ${origen.centro.y - 18} L ${(origen.centro.x + marcador.x) / 2 + 30} ${marcador.y - 14} L ${marcador.x} ${marcador.y}`
    : null;

  const pildora = esDemostracion
    ? enPantalla(45, 104)
    : marcador && enPantalla(marcador.x - 38, marcador.y - 40);

  const segura = geocercas.find(esSegura);
  const precaucion = geocercas.find((g) => !esSegura(g));
  const detalle = !posicion
    ? 'Buscando ubicación…'
    : sinSenal
      ? 'Sin señal · última ubicación conocida'
      : ruta.enVivo ? 'En vivo · ubicación de la pulsera' : 'Punto de prueba';

  return (
    <View onLayout={({ nativeEvent }) => setMedida(nativeEvent.layout)} style={[styles.marco, estilo]} accessibilityLabel={`Mapa de recorrido de ${nombrePortadora}. ${detalle}`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <FondoUrbano />
        {esDemostracion ? <EscenaFigma /> : zonas.map(({ geocerca, centro, radio }) => (
          <Polygon
            key={geocerca.identificador}
            points={poligonoZona(centro, radio)}
            fill={esSegura(geocerca) ? FIGMA.verdeRelleno : FIGMA.ambarRelleno}
            stroke={esSegura(geocerca) ? FIGMA.ruta : FIGMA.ambarBorde}
            strokeWidth="1.2"
            strokeDasharray="4 3"
            opacity={0.92}
          />
        ))}
        {recorrido && !esDemostracion ? <Path d={recorrido} stroke={FIGMA.ruta} strokeWidth="2" strokeDasharray="6 4" fill="none" /> : null}
        {marcador && !esDemostracion ? (
          <>
            <Circle cx={marcador.x} cy={marcador.y} r="14" fill={sinSenal ? FIGMA.ambar : FIGMA.verde} opacity={0.22} />
            <Circle cx={marcador.x} cy={marcador.y} r="7" fill={sinSenal ? FIGMA.ambar : FIGMA.verde} stroke="#FFFFFF" strokeWidth="2.5" />
          </>
        ) : null}
      </Svg>

      {pildora ? (
        <View style={[styles.pildoraPortadora, pildora]}>
          <View style={[styles.puntoPortadora, sinSenal && { backgroundColor: FIGMA.ambar }]} />
          <TextoFigma talla={11} alto={14} fuerte color={FIGMA.textoRuta} numberOfLines={1}>{nombrePortadora}</TextoFigma>
        </View>
      ) : null}

      <View style={styles.encabezado}>
        <View style={styles.pildoraLugar}>
          <IconoPunto color={FIGMA.ruta} size={15} />
          <TextoFigma talla={13} alto={17} fuerte color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>
            {esDemostracion ? ESCENA.lugar : posicion?.etiqueta || 'Ubicación de la pulsera'}
          </TextoFigma>
        </View>
        <TextoFigma talla={11} alto={14} fuerte color={sinSenal ? '#92400E' : FIGMA.texto} style={styles.detalle}>{detalle}</TextoFigma>
      </View>

      {segura || precaucion ? (
        <View style={styles.leyenda}>
          {segura ? (
            <View style={styles.itemLeyenda}>
              <View style={[styles.puntoLeyenda, { backgroundColor: FIGMA.verde }]} />
              <TextoFigma talla={tallaLeyenda} alto={17} fuerte color={FIGMA.texto} style={styles.textoLeyenda} numberOfLines={1}>{`Zona segura · ${esDemostracion ? ESCENA.zona : nombreCorto(segura.nombre)}`}</TextoFigma>
            </View>
          ) : null}
          {precaucion ? (
            <View style={[styles.itemLeyenda, styles.itemFijo]}>
              <View style={[styles.puntoLeyenda, { backgroundColor: FIGMA.ambar }]} />
              <TextoFigma talla={tallaLeyenda} alto={17} fuerte color={FIGMA.texto} numberOfLines={1}>Sector de precaución</TextoFigma>
            </View>
          ) : null}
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
  puntoPortadora: { width: 12, height: 12, borderRadius: 6, backgroundColor: FIGMA.verde },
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
