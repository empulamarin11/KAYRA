import { useEffect, useState } from 'react';
import { safetyComposition } from '../../infrastructure/composition/safetyComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

/**
 * Hook de Rikuy (Integrante 2): la Portadora cuya pulsera muestran el mapa, la Cápsula, las zonas y los avisos.
 * Funciona con la demo (RKY-7429) y con las cuentas nuevas (id de cuenta + vínculo por código KRY-…).
 * Para la Cuidadora toma el nombre del vínculo, porque el snapshot trae los datos de quien inició sesión.
 * @param {{composicion?: object}} [opciones] - Composición falsa para pruebas.
 * @returns {{portadoraId: string|null, nombre: string}}
 */
export const usePortadoraActiva = ({ composicion = safetyComposition } = {}) => {
  const usuarioId = useKayraStore((s) => (s.isAuthenticated ? s.activeUserId : null));
  const rol = useKayraStore((s) => s.activeRole);
  const respaldoId = useKayraStore((s) => s.snapshot?.carrier?.unique_id ?? null);
  const respaldoNombre = useKayraStore((s) => s.snapshot?.carrier?.full_name ?? 'Camila');
  const esCuidadora = rol === 'caregiver';
  // Mientras se consulta el vínculo, la Portadora ya ve lo suyo y la Cuidadora el respaldo.
  const [portadora, setPortadora] = useState({
    portadoraId: esCuidadora ? respaldoId : (usuarioId ?? respaldoId),
    nombre: respaldoNombre,
  });

  useEffect(() => {
    let vigente = true;
    setPortadora({ portadoraId: esCuidadora ? respaldoId : (usuarioId ?? respaldoId), nombre: respaldoNombre });
    if (!composicion.resolverPortadora) return undefined; // composición de prueba sin vínculos
    composicion.resolverPortadora
      .ejecutar({ usuarioId, rol, respaldo: { id: respaldoId, nombre: respaldoNombre } })
      .then((resuelta) => { if (vigente) setPortadora(resuelta); })
      .catch(() => {});
    return () => { vigente = false; };
  }, [composicion, usuarioId, rol, esCuidadora, respaldoId, respaldoNombre]);

  return portadora;
};
