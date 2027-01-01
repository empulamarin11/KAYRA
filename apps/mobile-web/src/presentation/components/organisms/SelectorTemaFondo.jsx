import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Typography } from '../atoms/Typography.jsx';

/** Muestras de color de cada tema (Figma A4 · "Estilo de fondo personal"). */
export const MUESTRAS_TEMA = Object.freeze({
  'Calma Andina': Object.freeze(['#8ED0BA', '#D2F5E5']),
  'Atardecer Cálido': Object.freeze(['#F1AE92', '#FFDE9A']),
  'Bosque Sereno': Object.freeze(['#A6C2A2', '#DDEBCD']),
  'Cielo Estelar': Object.freeze(['#A0B8D6', '#DDEAF8']),
});

const Muestra = ({ tema, elegido }) => {
  const [inicio, fin] = MUESTRAS_TEMA[tema] ?? MUESTRAS_TEMA['Calma Andina'];
  const id = `muestra-${tema.replace(/\s/g, '')}`;
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={inicio} />
          <Stop offset="1" stopColor={fin} />
        </LinearGradient>
      </Defs>
      <Circle cx="22" cy="22" r="20" fill={`url(#${id})`} />
      {elegido ? <Circle cx="22" cy="22" r="21" fill="none" stroke="#0F766E" strokeWidth="2" /> : null}
    </Svg>
  );
};

export const TEMAS_POR_DEFECTO = Object.freeze(Object.keys(MUESTRAS_TEMA));

/**
 * Tarjeta "Estilo de fondo personal" de Figma A4: cuatro círculos de tema y el tema activo.
 * Solo presentación: avisa con onElegir/onSelect/onChange(tema); quien la usa decide cómo guardarlo.
 * @param {{temas?: ReadonlyArray<string>, activo?: string, value?: string, onElegir?: (tema: string) => void, onSelect?: (tema: string) => void, onChange?: (tema: string) => void, deshabilitado?: boolean}} props
 */
export const SelectorTemaFondo = ({
  temas = TEMAS_POR_DEFECTO,
  activo,
  value,
  onElegir,
  onSelect,
  onChange,
  deshabilitado = false,
}) => {
  const listaTemas = Array.isArray(temas) && temas.length > 0 ? temas : TEMAS_POR_DEFECTO;
  const temaActivo = activo ?? value ?? TEMAS_POR_DEFECTO[0];
  const manejarSeleccion = onElegir ?? onSelect ?? onChange;

  return (
    <View style={styles.tarjeta}>
      <Typography variant="h1" color="#163C36" style={styles.titulo}>Estilo de fondo personal</Typography>
      <Typography variant="micro" color="#365A54" style={styles.activo}>{`Activo: ${temaActivo}`}</Typography>
      <View style={styles.fila}>
        {listaTemas.map((tema) => {
          const elegido = tema === temaActivo;
          const [primera, ...resto] = tema.split(' ');
          return (
            <Pressable
              key={tema}
              onPress={() => manejarSeleccion?.(tema)}
              disabled={deshabilitado}
              accessibilityRole="radio"
              accessibilityLabel={`Tema ${tema}`}
              accessibilityState={{ selected: elegido, disabled: deshabilitado }}
              style={({ pressed }) => [styles.opcion, pressed && styles.presionado]}
            >
              <Muestra tema={tema} elegido={elegido} />
              <Typography variant="micro" color="#163C36" align="center" style={styles.nombre}>
                {`${primera}\n${resto.join(' ')}`}
              </Typography>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D9E8E3',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 8,
  },
  titulo: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '700',
  },
  activo: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  opcion: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  nombre: {
    fontSize: 11,
    lineHeight: 15,
  },
  presionado: {
    opacity: 0.8,
  },
});
