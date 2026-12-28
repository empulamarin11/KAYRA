import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorId, normalizarId } from '../../../domain/identity/validacionesAcceso.js';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonAtras, BotonPrincipalAcceso, BotonSuave, CampoAcceso, EnlaceAcceso, FIGMA_ACCESO, MarcaAcceso, TarjetaAcceso, TituloAcceso, } from '../../components/molecules/AccesoUI.jsx';
import { AccesoTemplate } from '../../components/templates/AccesoTemplate.jsx';
import { useIdentity } from '../../hooks/useIdentity.js';
const explicarError = (mensaje) => {
    if (/^HTTP 404/.test(mensaje))
        return 'No encontramos ese ID. Revísalo o crea una cuenta.';
    if (/^HTTP \d{3}/.test(mensaje))
        return 'El servidor no pudo iniciar tu sesión. Inténtalo de nuevo.';
    return 'No hay conexión con el servidor. Mientras tanto puedes entrar con un perfil de demostración.';
};
export const LoginScreen = () => {
    const router = useRouter();
    const { iniciarSesionDemo, cargando, error } = useIdentity();
    const [id, setId] = useState('');
    const [entrandoCon, setEntrandoCon] = useState(null);
    const [aviso, setAviso] = useState(null);
    const entrar = async (valor) => {
        const invalido = errorId(valor);
        setAviso(invalido);
        if (invalido)
            return;
        const identificador = normalizarId(valor);
        setEntrandoCon(identificador);
        const sesion = await iniciarSesionDemo(identificador);
        setEntrandoCon(null);
        if (sesion)
            router.replace(sesion.rol === 'Portadora' ? '/(carrier)' : '/(caregiver)');
    };
    const mensaje = aviso || (error ? explicarError(error) : null);
    return (<AccesoTemplate pie={<BotonPrincipalAcceso etiqueta="Ingresar a mi círculo" flecha cargando={cargando && entrandoCon === normalizarId(id)} deshabilitado={cargando} onPress={() => entrar(id)}/>}>
      <View style={styles.cabecera}>
        <BotonAtras etiqueta="Volver al inicio" onPress={() => router.replace('/')}/>
        <MarcaAcceso />
      </View>
      <TituloAcceso titulo="Bienvenido de vuelta" descripcion="Tu círculo de cuidado te espera."/>

      <TarjetaAcceso>
        <CampoAcceso etiqueta="Tu ID de KAYRA" placeholder="RKY-0000 o FAM-0000" error={mensaje} value={id} onChangeText={(texto) => {
            setAviso(null);
            setId(texto.toUpperCase());
        }} autoCapitalize="characters" autoCorrect={false} maxLength={8} returnKeyType="go" onSubmitEditing={() => entrar(id)}/>
      </TarjetaAcceso>

      <TarjetaAcceso>
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.subtitulo}>Entrada rápida</Typography>
        <BotonSuave etiqueta="Entrar como Mamá Elena" detalle="Familiar / Cuidadora · ID: FAM-3018" cargando={entrandoCon === 'FAM-3018'} deshabilitado={cargando} onPress={() => entrar('FAM-3018')}/>
        <BotonSuave etiqueta="Entrar como Camila" detalle="Portadora · ID: RKY-7429" cargando={entrandoCon === 'RKY-7429'} deshabilitado={cargando} onPress={() => entrar('RKY-7429')}/>
      </TarjetaAcceso>

      <EnlaceAcceso etiqueta="Crear una cuenta" onPress={() => router.replace('/(auth)/register')}/>
    </AccesoTemplate>);
};
const styles = StyleSheet.create({
    cabecera: {
        gap: 10,
    },
    subtitulo: {
        fontSize: 16,
        lineHeight: 22,
    },
});
