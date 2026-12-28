import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { MapPin } from 'lucide-react-native';
import { NIVEL_RIESGO } from '../../../domain/safety/valueObjects.js';
import { Typography } from '../atoms/Typography.jsx';

/** Medidas y colores del marco "Mapa de recorrido" de Figma A2 (nodo 1:1844). */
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
 * Mapa de recorrido de A2 · Mi ruta segura. Dibuja las geocercas y la posición que entrega
 * ConsultarRutaSegura (vía useRutaSegura). Es un mapa vectorial: no usa API keys y funciona en web y móvil.
 * @param {{ruta: object, nombrePortadora?: string}} props
 */
export const RutaSeguraMap = ({ ruta, nombrePortadora = 'Camila' }) => {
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

  const segura = geocercas.find(esSegura);
  const precaucion = geocercas.find((g) => !esSegura(g));
  const detalle = !posicion
    ? 'Buscando ubicación…'
    : sinSenal
      ? 'Sin señal · última ubicación conocida'
      : ruta.enVivo ? 'En vivo · ubicación de la pulsera' : 'Punto de prueba';

  return (
    <View style={styles.marco} accessibilityLabel={`Mapa de recorrido de ${nombrePortadora}. ${detalle}`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <FondoUrbano />
        {zonas.map(({ geocerca, centro, radio }) => (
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
        {recorrido ? <Path d={recorrido} stroke={FIGMA.ruta} strokeWidth="2" strokeDasharray="6 4" fill="none" /> : null}
        {marcador ? (
          <>
            <Circle cx={marcador.x} cy={marcador.y} r="14" fill={sinSenal ? FIGMA.ambar : FIGMA.verde} opacity={0.22} />
            <Circle cx={marcador.x} cy={marcador.y} r="7" fill={sinSenal ? FIGMA.ambar : FIGMA.verde} stroke="#FFFFFF" strokeWidth="2.5" />
          </>
        ) : null}
      </Svg>

      {marcador ? (
        <View style={[styles.pildoraPortadora, { left: `${((marcador.x - 38) / ANCHO) * 100}%`, top: `${((marcador.y - 40) / ALTO) * 100}%` }]}>
          <View style={[styles.puntoPortadora, sinSenal && { backgroundColor: FIGMA.ambar }]} />
          <Typography variant="micro" color={FIGMA.textoRuta} style={styles.textoPildora} numberOfLines={1}>{nombrePortadora}</Typography>
        </View>
      ) : null}

      <View style={styles.encabezado}>
        <View style={styles.pildoraLugar}>
          <MapPin size={15} color={FIGMA.texto} />
          <Typography variant="bodyBold" color={FIGMA.texto} style={styles.textoLugar} numberOfLines={1}>
            {posicion?.etiqueta || 'Ubicación de la pulsera'}
          </Typography>
        </View>
        <Typography variant="micro" color={sinSenal ? '#92400E' : FIGMA.texto} style={styles.detalle}>{detalle}</Typography>
      </View>

      {segura || precaucion ? (
        <View style={styles.leyenda}>
          {segura ? (
            <View style={styles.itemLeyenda}>
              <View style={[styles.puntoLeyenda, { backgroundColor: FIGMA.verde }]} />
              <Typography variant="caption" color={FIGMA.texto} style={styles.textoLeyenda} numberOfLines={1}>{`Zona segura · ${nombreCorto(segura.nombre)}`}</Typography>
            </View>
          ) : null}
          {precaucion ? (
            <View style={styles.itemLeyenda}>
              <View style={[styles.puntoLeyenda, { backgroundColor: FIGMA.ambar }]} />
              <Typography variant="caption" color={FIGMA.texto} style={styles.textoLeyenda} numberOfLines={1}>Sector de precaución</Typography>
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
  puntoPortadora: { width: 12, height: 12, borderRadius: 6, backgroundColor: FIGMA.verde },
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
  itemLeyenda: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  puntoLeyenda: { width: 8, height: 8, borderRadius: 4 },
  textoLeyenda: { fontSize: 12, lineHeight: 17, fontWeight: '600', flexShrink: 1 },
});
