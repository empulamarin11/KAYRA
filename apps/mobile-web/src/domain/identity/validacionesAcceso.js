/** Validaciones de los formularios de acceso. Cada función devuelve un mensaje, o null si el dato es válido. */
const PREFIJO = Object.freeze({ carrier: 'RKY', caregiver: 'FAM' });

export const normalizarId = (valor) => String(valor ?? '').trim().toUpperCase();
export const normalizarMac = (valor) => String(valor ?? '').trim().toUpperCase().replace(/-/g, ':');
export const normalizarTelefono = (valor) => String(valor ?? '').replace(/[\s().-]/g, '');

export const errorId = (valor, rol = null) => {
    const id = normalizarId(valor);
    const prefijos = rol ? PREFIJO[rol] : 'RKY|FAM';
    if (new RegExp(`^(${prefijos})-\\d{4}$`).test(id)) return null;
    return rol
        ? `Usa el formato ${PREFIJO[rol]}-0000.`
        : 'Usa el formato RKY-0000 (portadora) o FAM-0000 (familiar).';
};
export const errorNombre = (valor) => (String(valor ?? '').trim().length >= 2 ? null : 'Escribe tu nombre.');
export const errorTelefono = (valor) => (/^\+?\d{7,15}$/.test(normalizarTelefono(valor)) ? null : 'Escribe un teléfono de 7 a 15 dígitos.');
export const errorEdad = (valor) => {
    const edad = Number(valor);
    return /^\d+$/.test(String(valor).trim()) && edad >= 1 && edad <= 120 ? null : 'Escribe una edad entre 1 y 120.';
};
export const errorMac = (valor) => (/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(normalizarMac(valor)) ? null : 'Usa el formato C3:9A:4B:74:29:01.');
