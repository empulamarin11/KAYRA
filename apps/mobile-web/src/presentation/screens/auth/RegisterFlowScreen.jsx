import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorEdad, errorId, errorMac, errorNombre, errorTelefono, normalizarId, normalizarMac, normalizarTelefono, } from '../../../domain/identity/validacionesAcceso.js';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { ToggleSwitch } from '../../components/atoms/ToggleSwitch.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, CampoAcceso, FIGMA_ACCESO, IlustracionPulsera, PasosRegistro, TarjetaAcceso, TituloAcceso, } from '../../components/molecules/AccesoUI.jsx';
import { AccesoTemplate } from '../../components/templates/AccesoTemplate.jsx';
const Permiso = ({ titulo, descripcion, valor, onCambiar }) => (<View style={styles.permiso}>
    <View style={styles.permisoTexto}>
      <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>{titulo}</Typography>
      <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>{descripcion}</Typography>
    </View>
    <ToggleSwitch value={valor} onValueChange={onCambiar}/>
  </View>);
export const RegisterFlowScreen = () => {
    const router = useRouter();
    const registerAccount = useKayraStore((s) => s.registerAccount);
    const [step, setStep] = useState(1);
    const [role, setRole] = useState('carrier');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [age, setAge] = useState('');
    const [relationship, setRelationship] = useState('');
    const [deviceMac, setDeviceMac] = useState('');
    const [pairId, setPairId] = useState('');
    // La LOPDP exige una decisión expresa: ningún permiso viene marcado.
    const [shareLocation, setShareLocation] = useState(false);
    const [shareBiometrics, setShareBiometrics] = useState(false);
    const [errores, setErrores] = useState({});
    const [ocupado, setOcupado] = useState(false);
    const esPortadora = role === 'carrier';
    const rolVinculado = esPortadora ? 'caregiver' : 'carrier';
    const cambiar = (campo, asignar) => (valor) => {
        setErrores((actuales) => ({ ...actuales, [campo]: null }));
        asignar(valor);
    };
    const elegirRol = (nuevo) => {
        setRole(nuevo);
        setPairId('');
        setErrores({});
    };
    const sinErrores = (encontrados) => {
        setErrores(encontrados);
        return Object.values(encontrados).every((mensaje) => !mensaje);
    };
    const continuarPaso1 = () => {
        if (sinErrores({
            nombre: errorNombre(fullName),
            telefono: errorTelefono(phone),
            edad: esPortadora ? errorEdad(age) : null,
            relacion: !esPortadora && !relationship.trim() ? 'Escribe tu parentesco, por ejemplo: madre.' : null,
        }))
            setStep(2);
    };
    const continuarPaso2 = async () => {
        const correcto = sinErrores({
            mac: esPortadora ? errorMac(deviceMac) : null,
            vinculo: errorId(pairId, rolVinculado),
        });
        if (!correcto)
            return;
        // Si el ID no existe, el servidor vincularía la cuenta con el perfil de demostración.
        setOcupado(true);
        try {
            await kayraApi.demoLogin(normalizarId(pairId));
        }
        catch (fallo) {
            if (/^HTTP 404/.test(String(fallo?.message))) {
                setErrores({ vinculo: 'No existe ninguna cuenta con ese ID.' });
                return;
            }
            // Sin conexión se puede continuar: la cuenta se crea en modo local.
        }
        finally {
            setOcupado(false);
        }
        setStep(3);
    };
    const handleFinish = async () => {
        setOcupado(true);
        const created = await registerAccount({
            full_name: fullName.trim(),
            role,
            phone_number: normalizarTelefono(phone),
            ...(esPortadora
                ? { age: Number(age), device_mac: normalizarMac(deviceMac) }
                : { relationship: relationship.trim() }),
            pair_with_id: normalizarId(pairId),
            share_realtime_location: shareLocation,
            share_biometrics_and_kawsay: shareBiometrics,
        });
        setOcupado(false);
        router.replace(created.role === 'carrier' ? '/(carrier)' : '/(caregiver)');
    };
    const pasos = {
        1: {
            titulo: 'Crea tu perfil familiar',
            descripcion: 'Elige cómo quieres participar en tu círculo.',
            boton: <BotonPrincipalAcceso etiqueta={esPortadora ? 'Vincular pulsera' : 'Continuar'} onPress={continuarPaso1}/>,
        },
        2: {
            titulo: esPortadora ? 'Conecta tu cápsula KAYRA' : 'Conecta con tu familiar',
            descripcion: esPortadora ? 'Escribe el código de tu pulsera y el ID de tu familiar.' : 'Escribe el ID de la persona que lleva la pulsera.',
            boton: <BotonPrincipalAcceso etiqueta="Continuar a privacidad" flecha cargando={ocupado} onPress={continuarPaso2}/>,
        },
        3: {
            titulo: 'Cuidar sin vigilar',
            descripcion: 'Tú decides qué comparte KAYRA con tu círculo.',
            boton: <BotonPrincipalAcceso etiqueta="Activar protección y entrar" flecha cargando={ocupado} onPress={handleFinish}/>,
        },
    };
    const actual = pasos[step];
    return (<AccesoTemplate pie={actual.boton}>
      <PasosRegistro paso={step} total={3} onAtras={() => (step === 1 ? router.replace('/') : setStep(step - 1))}/>
      <TituloAcceso titulo={actual.titulo} descripcion={actual.descripcion}/>

      {step === 1 ? (<TarjetaAcceso>
          <CampoAcceso etiqueta="Nombre completo" placeholder="Ej. Sofía Andrade" error={errores.nombre} value={fullName} onChangeText={cambiar('nombre', setFullName)} autoCapitalize="words" maxLength={60}/>
          <View style={styles.grupo}>
            <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>Rol en el círculo</Typography>
            <View style={styles.roles}>
              <BotonSuave etiqueta="Familiar / Cuidador" seleccionado={!esPortadora} onPress={() => elegirRol('caregiver')} style={styles.rol}/>
              <BotonSuave etiqueta="Portador de pulsera" seleccionado={esPortadora} onPress={() => elegirRol('carrier')} style={styles.rol}/>
            </View>
            <Typography variant="micro" color={FIGMA_ACCESO.textoSuave}>{`Rol elegido: ${esPortadora ? 'Portador de pulsera' : 'Familiar / Cuidador'}`}</Typography>
          </View>
          <CampoAcceso etiqueta="Teléfono" placeholder="Ej. 0991234567" ayuda="Se usa para el respaldo por SMS." error={errores.telefono} value={phone} onChangeText={cambiar('telefono', setPhone)} keyboardType="phone-pad" maxLength={24}/>
          {esPortadora
            ? (<CampoAcceso etiqueta="Edad" placeholder="Ej. 16" error={errores.edad} value={age} onChangeText={cambiar('edad', setAge)} keyboardType="number-pad" maxLength={3}/>)
            : (<CampoAcceso etiqueta="Parentesco" placeholder="Ej. Madre, tío, hermana" error={errores.relacion} value={relationship} onChangeText={cambiar('relacion', setRelationship)} maxLength={40}/>)}
        </TarjetaAcceso>) : null}

      {step === 2 ? (<TarjetaAcceso>
          {esPortadora ? (<>
              <IlustracionPulsera />
              <CampoAcceso etiqueta="Código MAC de la pulsera" placeholder="C3:9A:4B:74:29:01" error={errores.mac} value={deviceMac} onChangeText={cambiar('mac', setDeviceMac)} autoCapitalize="characters" autoCorrect={false} maxLength={17}/>
            </>) : null}
          <CampoAcceso etiqueta={esPortadora ? 'ID de tu familiar de confianza' : 'ID de quien lleva la pulsera'} placeholder={esPortadora ? 'FAM-0000' : 'RKY-0000'} ayuda={`Para la demostración usa ${esPortadora ? 'FAM-3018 (Mamá Elena)' : 'RKY-7429 (Camila)'}.`} error={errores.vinculo} value={pairId} onChangeText={cambiar('vinculo', setPairId)} autoCapitalize="characters" autoCorrect={false} maxLength={8}/>
          <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
            Al terminar recibirás tu propio ID ({esPortadora ? 'RKY-0000' : 'FAM-0000'}). Guárdalo: lo usarás para entrar.
          </Typography>
        </TarjetaAcceso>) : null}

      {step === 3 ? (<>
          <TarjetaAcceso style={styles.permisos}>
            <Permiso titulo="Compartir ubicación en ruta y alertas" descripcion="Solo con tu familiar vinculado y en emergencias." valor={shareLocation} onCambiar={setShareLocation}/>
            <Permiso titulo="Alertas preventivas de rutina" descripcion="Usa tu pulso y tu línea base KAWSAY de 7 días. No es un diagnóstico médico." valor={shareBiometrics} onCambiar={setShareBiometrics}/>
            <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
              Por la Ley Orgánica de Protección de Datos Personales de Ecuador, ningún permiso viene activado. Puedes cambiarlos cuando quieras en Mi ID.
            </Typography>
          </TarjetaAcceso>
          <TarjetaAcceso durazno style={styles.regalo}>
            <Typography variant="micro" color={FIGMA_ACCESO.textoSuave}>✦  REGALO DE INICIO</Typography>
            <Typography variant="h1" color={FIGMA_ACCESO.textoFuerte}>+100 Puntos de Calma</Typography>
            <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>Insignia Primer Paso incluida</Typography>
          </TarjetaAcceso>
        </>) : null}
    </AccesoTemplate>);
};
const styles = StyleSheet.create({
    texto: {
        fontSize: 16,
        lineHeight: 22,
    },
    grupo: {
        gap: 6,
    },
    roles: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    rol: {
        flexGrow: 1,
        flexBasis: 140,
    },
    permisos: {
        gap: 20,
    },
    permiso: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    permisoTexto: {
        flex: 1,
        gap: 2,
    },
    regalo: {
        gap: 6,
    },
});
