import { useCallback, useEffect, useRef, useState } from 'react';
import { identityComposition } from '../../infrastructure/composition/identityComposition';
import { useKayraStore } from '../../infrastructure/storage/useKayraStore.js';

/**
 * Hook fino de identidad para las pantallas 02 Login, 03 Perfil y respaldo, 04/04B Vincular pulsera,
 * 05 Tu privacidad y A4 Mi ID y privacidad.
 * Solo traduce eventos de la UI a casos de uso de identityComposition y expone estado de carga y errores.
 * No llama a kayraApi ni conoce REST: todo pasa por la capa de aplicación.
 * @param {{composicion?: object}} [opciones] - Permite inyectar una composición falsa en pruebas.
 */
export const useIdentity = ({ composicion = identityComposition } = {}) => {
  const [sesion, setSesion] = useState(null);
  const [consentimiento, setConsentimiento] = useState(null);
  const [tema, setTema] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    composicion.obtenerSesionActual()
      .then((recordada) => { if (montado.current && recordada) setSesion(recordada); })
      .catch(() => undefined);
    return () => { montado.current = false; };
  }, [composicion]);

  /** Envuelve cada acción: activa la carga, limpia el error y lo muestra si algo falla. */
  const ejecutar = useCallback(async (accion) => {
    setCargando(true);
    setError('');
    try {
      return await accion();
    } catch (causa) {
      if (montado.current) setError(causa?.message || 'Ocurrió un error inesperado.');
      return null;
    } finally {
      if (montado.current) setCargando(false);
    }
  }, []);

  /** 02 Login: acceso rápido demo. También avisa al store para conservar la navegación actual. */
  const iniciarSesionDemo = useCallback((identificador) => ejecutar(async () => {
    const nueva = await composicion.iniciarSesionDemo.ejecutar({ identificador });
    if (montado.current) setSesion(nueva);
    await useKayraStore.getState().loginDemo(nueva.identificador);
    return nueva;
  }), [composicion, ejecutar]);

  /** 03 Perfil y respaldo: registra Portadora o Cuidadora. */
  const registrar = useCallback((datos) => ejecutar(
    () => composicion.registrarPersona.ejecutar(datos),
  ), [composicion, ejecutar]);

  /** 05 / A4: estado actual de todas las finalidades. */
  const consultarConsentimiento = useCallback((titularId) => ejecutar(async () => {
    const actual = await composicion.gestionarConsentimiento.consultar({ titularId });
    if (montado.current) setConsentimiento(actual);
    return actual;
  }), [composicion, ejecutar]);

  /** 05: otorga una o varias finalidades. */
  const otorgarFinalidades = useCallback((titularId, finalidades) => ejecutar(async () => {
    const resultado = await composicion.gestionarConsentimiento.otorgar({ titularId, finalidades });
    if (montado.current) setConsentimiento(resultado.consentimiento);
    return resultado;
  }), [composicion, ejecutar]);

  /** A4: revoca finalidades (sin lista, todas). */
  const revocarFinalidades = useCallback((titularId, finalidades) => ejecutar(async () => {
    const resultado = await composicion.gestionarConsentimiento.revocar({ titularId, finalidades });
    if (montado.current) setConsentimiento(resultado.consentimiento);
    return resultado;
  }), [composicion, ejecutar]);

  /** 04 / 04B: vincula Portadora y Cuidadora (exige consentimiento vigente). */
  const vincular = useCallback((portadoraId, cuidadoraId, datosConsentimiento) => ejecutar(
    () => composicion.vincularFamiliar.ejecutar({ portadoraId, cuidadoraId, consentimiento: datosConsentimiento }),
  ), [composicion, ejecutar]);

  /** A4: lee el tema guardado. */
  const cargarTema = useCallback((identificador) => ejecutar(async () => {
    const actual = await composicion.cambiarTemaVisual.obtener({ identificador });
    if (montado.current) setTema(actual.tema);
    return actual;
  }), [composicion, ejecutar]);

  /** A4: cambia el tema visual. */
  const cambiarTema = useCallback((identificador, nuevoTema) => ejecutar(async () => {
    const resultado = await composicion.cambiarTemaVisual.ejecutar({ identificador, tema: nuevoTema });
    if (montado.current) setTema(resultado.tema);
    return resultado;
  }), [composicion, ejecutar]);

  const cerrarSesion = useCallback(() => ejecutar(async () => {
    await composicion.cerrarSesion();
    if (montado.current) setSesion(null);
    return true;
  }), [composicion, ejecutar]);

  return {
    sesion,
    consentimiento,
    tema,
    temasDisponibles: composicion.cambiarTemaVisual.temasDisponibles(),
    cargando,
    error,
    limpiarError: () => setError(''),
    iniciarSesionDemo,
    registrar,
    consultarConsentimiento,
    otorgarFinalidades,
    revocarFinalidades,
    vincular,
    cargarTema,
    cambiarTema,
    cerrarSesion,
  };
};