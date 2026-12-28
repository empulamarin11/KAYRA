const esAbierta = (solicitud) => solicitud.status !== 'completed';
// El backend guarda en UTC y a veces envía la fecha sin zona horaria.
export const leerFecha = (fecha) => new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(fecha) ? fecha : `${fecha}Z`);

/** Separa las solicitudes abiertas por tipo; la más reciente queda primero. */
export function agruparSolicitudes(solicitudes = []) {
    const abiertas = solicitudes
        .filter(esAbierta)
        .sort((a, b) => leerFecha(b.created_at) - leerFecha(a.created_at));
    return {
        total: abiertas.length,
        llamada: abiertas.filter((s) => s.request_type === 'need_to_talk'),
        ruta: abiertas.filter((s) => s.request_type === 'accompany_route'),
    };
}

/** "14:15" si es de hoy, "Ayer" o "24 dic" si es anterior. Vacío si la fecha no es válida. */
export function momentoCorto(fecha, ahora = new Date()) {
    const instante = leerFecha(String(fecha));
    if (Number.isNaN(instante.getTime()))
        return '';
    const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dias = Math.round((inicioDelDia(ahora) - inicioDelDia(instante)) / 86400000);
    if (dias <= 0)
        return `${String(instante.getHours()).padStart(2, '0')}:${String(instante.getMinutes()).padStart(2, '0')}`;
    return dias === 1 ? 'Ayer' : instante.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
}

/** Cómo llama la persona portadora a su familiar: "Mamá", "Papá" o su nombre. */
export function tratoFamiliar({ relationship = '', full_name: nombre = '' } = {}) {
    const trato = { madre: 'Mamá', mamá: 'Mamá', padre: 'Papá', papá: 'Papá' };
    return trato[relationship.trim().toLowerCase()] || nombre;
}
