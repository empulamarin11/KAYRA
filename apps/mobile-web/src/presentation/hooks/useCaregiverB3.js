import { useCallback, useEffect, useMemo, useState } from 'react';
import { assistantComposition } from '../../infrastructure/composition/assistantComposition.js';

export const CAREGIVER_B3_THEMES = Object.freeze([
  Object.freeze({ name: 'Calma Andina', fondo: '#F0FDF9', acento: '#0F766E', muestra: '#BFE6D6' }),
  Object.freeze({ name: 'Atardecer Cálido', fondo: '#FFF7ED', acento: '#9F1239', muestra: '#F2B69F' }),
  Object.freeze({ name: 'Bosque Sereno', fondo: '#F0FDF4', acento: '#166534', muestra: '#A7DDB9' }),
  Object.freeze({ name: 'Cielo Estelar', fondo: '#EFF6FF', acento: '#1D4ED8', muestra: '#AFCBF2' }),
]);

const DEFAULT_THEME = CAREGIVER_B3_THEMES[0];

/**
 * Hook fino para los marcos B3 Gestión de IDs y apoyo (#1:2674) y B3-B Nuevo ID sincronizado (#1:2746).
 * Obtiene el contexto, IDs y tema desde assistantComposition; delega vinculación B3 y preferencias
 * de fondo a sus casos de uso. Expone eventos para vincular, volver a B3 y seleccionar tema.
 */
export const useCaregiverB3 = () => {
  const [caregiverId, setCaregiverId] = useState('FAM-3018');
  const [linkedIds, setLinkedIds] = useState([]);
  const [activeTheme, setActiveTheme] = useState(DEFAULT_THEME.name);
  const [viewState, setViewState] = useState('B3');
  const [newlyLinkedId, setNewlyLinkedId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const theme = useMemo(
    () => CAREGIVER_B3_THEMES.find((option) => option.name === activeTheme) || DEFAULT_THEME,
    [activeTheme],
  );

  const loadB3 = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    const context = assistantComposition.obtenerContextoAsistente();
    const currentCaregiverId = context.cuidadoraId || 'FAM-3018';
    setCaregiverId(currentCaregiverId);
    try {
      const ids = await assistantComposition.listarPulserasVinculadas(currentCaregiverId, {
        portadoraId: context.portadoraId,
        nombre: context.nombrePortadora,
        estado: 'sincronizada',
      });
      setLinkedIds(ids);
      const preferences = await assistantComposition.cambiarTemaConsolaCuidadora.obtener(currentCaregiverId);
      const preferredTheme = preferences?.tema;
      setActiveTheme(CAREGIVER_B3_THEMES.some((option) => option.name === preferredTheme)
        ? preferredTheme
        : DEFAULT_THEME.name);
    } catch (error) {
      setErrorMessage(error?.message || 'No se pudo cargar la información de IDs.');
      setLinkedIds(context.portadoraId ? [{
        portadoraId: context.portadoraId,
        nombre: context.nombrePortadora || 'Camila',
        estado: 'sincronizada',
      }] : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadB3();
  }, [loadB3]);

  const linkNewId = useCallback(async (carrierId, carrierName = '') => {
    const normalizedId = String(carrierId || '').trim().toUpperCase();
    if (!/^RKY-\d{4}$/.test(normalizedId)) {
      setErrorMessage('Escribe un código válido con el formato RKY-XXXX.');
      return null;
    }
    setIsSaving(true);
    setErrorMessage('');
    setFeedbackMessage('');
    try {
      const result = await assistantComposition.vincularNuevaPortadoraB3.ejecutar({
        portadoraId: normalizedId,
        cuidadoraId: caregiverId,
        nombre: String(carrierName || '').trim() || undefined,
        temaVisual: activeTheme,
      });
      const pending = Boolean(result?.vinculo?.vinculoPendiente);
      setNewlyLinkedId({
        portadoraId: normalizedId,
        nombre: String(carrierName || '').trim() || result?.vinculo?.portadora?.nombre || null,
        estado: pending ? 'pendiente de sincronización' : 'Pulsera conectada',
        pendiente: pending,
      });
      setViewState('B3-B');
      setFeedbackMessage(pending
        ? 'El ID quedó guardado y está pendiente de sincronización.'
        : 'El nuevo ID quedó vinculado y sincronizado.');
      const ids = await assistantComposition.listarPulserasVinculadas(caregiverId).catch(() => null);
      if (ids) setLinkedIds(ids);
      return result;
    } catch (error) {
      setErrorMessage(error?.message || 'No se pudo vincular el ID. Revisa el código y vuelve a intentarlo.');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [activeTheme, caregiverId]);

  const returnToB3 = useCallback(() => {
    setViewState('B3');
    setNewlyLinkedId(null);
    setErrorMessage('');
    setFeedbackMessage('');
  }, []);

  const changeTheme = useCallback(async (themeName) => {
    const option = CAREGIVER_B3_THEMES.find((item) => item.name === themeName);
    if (!option) return null;
    const previousTheme = activeTheme;
    setActiveTheme(option.name);
    setIsSaving(true);
    setErrorMessage('');
    try {
      const saved = await assistantComposition.cambiarTemaConsolaCuidadora.ejecutar({
        cuidadoraId: caregiverId,
        tema: option.name,
      });
      const savedTheme = CAREGIVER_B3_THEMES.some((item) => item.name === saved?.tema)
        ? saved.tema
        : option.name;
      setActiveTheme(savedTheme);
      return saved;
    } catch (error) {
      setActiveTheme(previousTheme);
      setErrorMessage(error?.message || 'No se pudo guardar el tema visual.');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [activeTheme, caregiverId]);

  return {
    caregiverId,
    linkedIds,
    activeTheme,
    theme,
    themes: CAREGIVER_B3_THEMES,
    viewState,
    newlyLinkedId,
    isLoading,
    isSaving,
    errorMessage,
    feedbackMessage,
    loadB3,
    linkNewId,
    returnToB3,
    changeTheme,
  };
};
