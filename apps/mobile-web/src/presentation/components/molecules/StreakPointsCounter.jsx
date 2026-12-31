import React from 'react';
import { StyleSheet, View } from 'react-native';
import { HITOS_CALMA } from '../../../domain/wellness/experienciaKawsay.js';
import { TituloFigma } from '../atoms/TituloFigma.jsx';
import { TextoFigma } from './AccesoUI.jsx';

const ANCHO_BARRA = 285;
/** Centro de cada hito sobre la barra, como en Figma. */
const POSICION_HITO = [55, 158, 261];

/** Tarjeta "Tus puntos": avance hacia el cofre, con los hitos de 100, 200 y 300 Puntos de Calma. */
export const StreakPointsCounter = ({ points, goal = 300, streakDays }) => (
    <View style={styles.tarjeta} accessible accessibilityLabel={`Tus puntos: ${points} de ${goal}. Racha de ${streakDays} días.`}>
        <View style={styles.fila}>
            <TituloFigma color="#163C36" style={styles.titulo}>Tus puntos</TituloFigma>
            <TextoFigma talla={14} alto={18} fuerte color="#405C53">{`${points} / ${goal} pts`}</TextoFigma>
        </View>
        <View style={styles.barra}>
            <View style={[styles.avance, { width: ANCHO_BARRA * Math.min(1, points / goal) }]} />
            {HITOS_CALMA.map((hito, i) => {
                const ultimo = i === HITOS_CALMA.length - 1;
                return (
                    <React.Fragment key={hito.puntos}>
                        <View style={[styles.punto, { left: POSICION_HITO[i] - 5.5 }, ultimo && styles.puntoCofre, !ultimo && points < hito.puntos && styles.puntoPendiente]} />
                        <View style={[styles.hito, { left: POSICION_HITO[i] - 50 }]}>
                            <TextoFigma talla={10.5} alto={14} fuerte color="#0F766E" align="center">{`${hito.puntos} pts`}</TextoFigma>
                            <TextoFigma talla={10.5} alto={14} align="center">{hito.nombre}</TextoFigma>
                        </View>
                    </React.Fragment>
                );
            })}
        </View>
    </View>
);

const styles = StyleSheet.create({
    tarjeta: { height: 136, paddingHorizontal: 15, paddingTop: 28, borderRadius: 24, borderWidth: 1, borderColor: '#DCEBE5', backgroundColor: '#FFFFFF' },
    fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titulo: { fontSize: 16, lineHeight: 21 },
    barra: { width: ANCHO_BARRA, height: 6, marginTop: 7, borderRadius: 3, backgroundColor: '#D6E8DF' },
    avance: { height: 6, borderRadius: 3, backgroundColor: '#0F766E' },
    punto: { position: 'absolute', top: -2.5, width: 11, height: 11, borderRadius: 5.5, borderWidth: 1.5, borderColor: '#FFFFFF', backgroundColor: '#0F766E' },
    puntoPendiente: { backgroundColor: '#9DB0AB' },
    puntoCofre: { borderColor: '#A85F06', backgroundColor: '#FFF6D2' },
    hito: { position: 'absolute', top: 11, width: 100 },
});
