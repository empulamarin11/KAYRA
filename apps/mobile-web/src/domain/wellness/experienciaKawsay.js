/**
 * Reglas de la experiencia Kawsay: hitos, insignias, cofre, retos del día y cupón.
 * Solo refuerzo positivo: lo que falta se muestra como pendiente y nunca resta puntos.
 */
export const HITOS_CALMA = Object.freeze([
    Object.freeze({ puntos: 100, nombre: 'Primer Paso' }),
    Object.freeze({ puntos: 200, nombre: 'Racha 7 Días' }),
    Object.freeze({ puntos: 300, nombre: 'Cofre + cupón' }),
]);

export const CUPON_HELADO_CINE = Object.freeze({
    identificador: 'helado-cine-2x1',
    titulo: '2×1 en helado / cine',
    descripcion: 'Ganaste este cupón por tu racha saludable.',
});

export const ESTADO_COFRE = Object.freeze({ CERRADO: 'cerrado', LISTO: 'listo', ABIERTO: 'abierto' });
export const ESTADO_CUPON = Object.freeze({ BLOQUEADO: 'bloqueado', DISPONIBLE: 'disponible', USADO: 'usado' });

export const estadoCofre = (progreso) => {
    if (progreso.chest_opened) return ESTADO_COFRE.ABIERTO;
    return progreso.chest_unlocked ? ESTADO_COFRE.LISTO : ESTADO_COFRE.CERRADO;
};

export const estadoCupon = (progreso, usado) => {
    if (usado) return ESTADO_CUPON.USADO;
    return progreso.chest_opened ? ESTADO_CUPON.DISPONIBLE : ESTADO_CUPON.BLOQUEADO;
};

/** Las tres insignias de Figma. Las dos primeras se ganan con los hitos de puntos; la tercera, respirando. */
export const insigniasDeCalma = (progreso) => [
    { id: 'primer-paso', nombre: HITOS_CALMA[0].nombre, desbloqueada: progreso.calm_points >= HITOS_CALMA[0].puntos },
    { id: 'racha-7-dias', nombre: HITOS_CALMA[1].nombre, desbloqueada: progreso.calm_points >= HITOS_CALMA[1].puntos },
    {
        id: 'maestro-respiro',
        nombre: 'Maestro del Respiro',
        desbloqueada: (progreso.badges || []).some((b) => b.badge_id === 'breath_master' && b.unlocked),
    },
];

const NIVEL_CALMA = Object.freeze({ stable: 'Alta', mild_shift: 'Media', significant_deviation: 'Baja' });
/** El servidor puede enviar fechas UTC sin zona; JavaScript las leería como hora local. */
const leerFecha = (texto) => new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(texto) ? texto : `${texto}Z`);
const mismoDia = (a, b) => a.toDateString() === b.toDateString();

/** Los eventos EVT-LOCAL-* son el contenido de ejemplo con el que arranca la app, no actividad real. */
const eventoDeHoy = (timeline, categoria, titulo, ahora) => (timeline || []).find((evento) => (
    evento.category === categoria
    && evento.title.startsWith(titulo)
    && !String(evento.event_id).startsWith('EVT-LOCAL-')
    && mismoDia(leerFecha(evento.created_at), ahora)
));

const hechoHoy = (...datos) => Boolean(eventoDeHoy(...datos));

/**
 * Sugerencia del aviso preventivo, o null si no hace falta.
 * El servidor recalcula la línea base en cada consulta y puede volver a "estable" enseguida:
 * por eso también cuenta la desviación registrada hoy en la línea de tiempo.
 */
export const avisoPreventivo = ({ kawsay, timeline }, ahora = new Date()) => {
    if (kawsay?.status === 'significant_deviation') return kawsay.recommendation;
    return eventoDeHoy(timeline, 'wellness', 'Desviación KAWSAY', ahora)?.detail ?? null;
};
export const nivelDeCalma = (snapshot) => (avisoPreventivo(snapshot) ? NIVEL_CALMA.significant_deviation : NIVEL_CALMA[snapshot.kawsay?.status] || NIVEL_CALMA.stable);

/**
 * @param {object} snapshot
 * @param {string[]} completadosEnServidor ids que el servidor ya da por hechos hoy.
 */
export const retosDeHoy = (snapshot, completadosEnServidor = [], ahora = new Date()) => {
    const { calm_points: puntos, weekly_goal: meta } = snapshot.gamification;
    const hecho = (id, local) => local || completadosEnServidor.includes(id);
    return [
        { id: 'check-in', titulo: 'Cuenta cómo te sientes', completado: hecho('check-in', hechoHoy(snapshot.timeline, 'wellness', 'Check-in emocional', ahora)) },
        { id: 'respiracion', titulo: 'Respira a tu ritmo', completado: hecho('respiracion', hechoHoy(snapshot.timeline, 'gamification', 'Respiración guiada', ahora)) },
        { id: 'cofre', titulo: 'Llega al cofre semanal', completado: puntos >= meta || snapshot.gamification.chest_unlocked },
    ];
};
