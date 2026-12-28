import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pencil, Phone, Trash2 } from 'lucide-react-native';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { errorNombre, errorTelefono } from '../../../domain/identity/validacionesAcceso.js';
import { mensajeDeError, safetyApi } from '../../../infrastructure/api/safetyApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { AvatarCircle } from '../../components/atoms/AvatarCircle.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, CampoAcceso, FIGMA_ACCESO, TarjetaAcceso } from '../../components/molecules/AccesoUI.jsx';
import { PantallaAtmosfera } from '../../components/templates/PantallaAtmosfera.jsx';
const CONTACTO_VACIO = { nombre: '', relacion: '', telefono: '' };
const iniciales = (nombre) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
export const CareCircleScreen = () => {
    const router = useRouter();
    const { carrier, caregiver } = useKayraStore((s) => s.snapshot);
    const carrierId = carrier.unique_id;
    const [contactos, setContactos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [errorCarga, setErrorCarga] = useState(null);
    const [borrador, setBorrador] = useState(null);
    const [errorFormulario, setErrorFormulario] = useState(null);
    const [confirmando, setConfirmando] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const cargar = useCallback(async (sigueVigente = () => true) => {
        setCargando(true);
        try {
            const lista = await safetyApi.listarContactos(carrierId);
            if (!sigueVigente())
                return;
            setContactos(lista);
            setErrorCarga(null);
        }
        catch (fallo) {
            if (sigueVigente())
                setErrorCarga(mensajeDeError(fallo).replace(' Los cambios no se guardaron.', ''));
        }
        finally {
            if (sigueVigente())
                setCargando(false);
        }
    }, [carrierId]);
    useEffect(() => {
        let vigente = true;
        setContactos([]);
        void cargar(() => vigente);
        return () => { vigente = false; };
    }, [cargar]);
    const editar = (cambios) => {
        setErrorFormulario(null);
        setBorrador((actual) => ({ ...actual, ...cambios }));
    };
    const abrir = (contacto) => {
        setErrorFormulario(null);
        setConfirmando(null);
        setBorrador(contacto);
    };
    const guardar = async () => {
        const invalido = (errorNombre(borrador.nombre) && 'Escribe el nombre del contacto.')
            || (!borrador.relacion.trim() && 'Escribe la relación, por ejemplo: tía.')
            || errorTelefono(borrador.telefono);
        if (invalido)
            return setErrorFormulario(invalido);
        setGuardando(true);
        try {
            const guardado = await safetyApi.guardarContacto(carrierId, borrador);
            setContactos((lista) => (borrador.id ? lista.map((c) => (c.id === guardado.id ? guardado : c)) : [...lista, guardado]));
            setBorrador(null);
        }
        catch (fallo) {
            setErrorFormulario(mensajeDeError(fallo));
        }
        finally {
            setGuardando(false);
        }
        return undefined;
    };
    const eliminar = async (contacto) => {
        setGuardando(true);
        try {
            await safetyApi.eliminarContacto(carrierId, contacto.id);
            setContactos((lista) => lista.filter((c) => c.id !== contacto.id));
            setConfirmando(null);
            setErrorCarga(null);
        }
        catch (fallo) {
            setErrorCarga(mensajeDeError(fallo));
        }
        finally {
            setGuardando(false);
        }
    };
    const llamar = (telefono) => Linking.openURL(`tel:${telefono}`)
        .catch(() => setErrorCarga(`Este dispositivo no puede llamar. Marca el ${telefono}.`));
    return (<PantallaAtmosfera id="atmosferaCirculo" titulo="Círculo de cuidado" subtitulo={`Personas y líneas de ayuda para ${carrier.full_name}`} volverA="Solicitudes" onVolver={() => router.replace('/(caregiver)/requests')}>
      <TarjetaAcceso>
        <Typography variant="micro" color={FIGMA_ACCESO.acento}>Si necesitas ayuda</Typography>
        <View style={styles.actions}>
          <Button label="ECU 911" variant="coral" onPress={kayraUseCases.callEcu911} style={styles.linea}/>
          <BotonSuave etiqueta="Línea 171" detalle="Opción 6" onPress={kayraUseCases.callLinea171Op6} style={styles.linea}/>
        </View>
      </TarjetaAcceso>

      <TarjetaAcceso>
        <Typography variant="h2" color={FIGMA_ACCESO.textoFuerte}>Contactos de apoyo</Typography>
        <View style={styles.contactRow}>
          <AvatarCircle initials={iniciales(caregiver.full_name)}/>
          <View style={{ flex: 1 }}>
            <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte}>{caregiver.full_name}</Typography>
            <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>{caregiver.relationship} · Familiar vinculado</Typography>
          </View>
        </View>
        {cargando ? <ActivityIndicator color={colors.primaryTeal}/> : null}
        {contactos.map((contacto) => (<View key={contacto.id} style={styles.contact}>
            <View style={styles.contactRow}>
              <AvatarCircle initials={iniciales(contacto.nombre)}/>
              <View style={{ flex: 1 }}>
                <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte}>{contacto.nombre}</Typography>
                <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>{contacto.relacion} · {contacto.telefono}</Typography>
              </View>
              <Accion etiqueta={`Llamar a ${contacto.nombre}`} onPress={() => llamar(contacto.telefono)}><Phone size={18} color={colors.primaryTeal}/></Accion>
              <Accion etiqueta={`Editar a ${contacto.nombre}`} onPress={() => abrir(contacto)}><Pencil size={18} color={colors.primaryTeal}/></Accion>
              <Accion etiqueta={`Eliminar a ${contacto.nombre}`} onPress={() => setConfirmando(contacto.id)}><Trash2 size={18} color={colors.empathyCoral}/></Accion>
            </View>
            {confirmando === contacto.id ? (<View style={styles.actions}>
                <BotonSuave etiqueta="Conservar" deshabilitado={guardando} onPress={() => setConfirmando(null)} style={{ flex: 1 }}/>
                <Button label="Sí, eliminar" variant="coral" loading={guardando} onPress={() => eliminar(contacto)} style={{ flex: 1 }}/>
              </View>) : null}
          </View>))}
        {errorCarga ? (<View style={styles.error}>
            <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="polite">{errorCarga}</Typography>
            <BotonSuave etiqueta="Reintentar" onPress={() => cargar()}/>
          </View>) : null}

        {borrador ? (<View style={styles.form}>
            <Typography variant="h3" color={FIGMA_ACCESO.textoFuerte}>{borrador.id ? 'Editar contacto' : 'Nuevo contacto'}</Typography>
            <CampoAcceso etiqueta="Nombre" value={borrador.nombre} onChangeText={(nombre) => editar({ nombre })} maxLength={80} autoCapitalize="words"/>
            <CampoAcceso etiqueta="Relación" placeholder="Ej. Tía, vecina, amiga" value={borrador.relacion} onChangeText={(relacion) => editar({ relacion })} maxLength={40}/>
            <CampoAcceso etiqueta="Teléfono" placeholder="Ej. 0991234567" value={borrador.telefono} onChangeText={(telefono) => editar({ telefono })} keyboardType="phone-pad" maxLength={24}/>
            {errorFormulario ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{errorFormulario}</Typography> : null}
            <View style={styles.actions}>
              <BotonSuave etiqueta="Cancelar" deshabilitado={guardando} onPress={() => abrir(null)} style={{ flex: 1 }}/>
              <View style={{ flex: 1 }}><BotonPrincipalAcceso etiqueta="Guardar" cargando={guardando} onPress={guardar}/></View>
            </View>
          </View>) : (<BotonPrincipalAcceso etiqueta="Agregar contacto" deshabilitado={cargando} onPress={() => abrir(CONTACTO_VACIO)}/>)}
      </TarjetaAcceso>
    </PantallaAtmosfera>);
};
const Accion = ({ etiqueta, onPress, children }) => (<Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} style={styles.iconButton}>{children}</Pressable>);
const styles = StyleSheet.create({
    linea: { flex: 1, minHeight: 52, borderRadius: 26 },
    contact: { gap: spacing.sm },
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    actions: { flexDirection: 'row', gap: spacing.sm },
    form: { gap: spacing.md },
    error: { gap: spacing.sm },
});
