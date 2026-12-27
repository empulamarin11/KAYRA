import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, Cpu, Lock, Sparkles, UserCheck } from 'lucide-react-native';
import { errorEdad, errorId, errorMac, errorNombre, errorTelefono, normalizarId, normalizarMac, normalizarTelefono, } from '../../../domain/identity/validacionesAcceso.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { kayraApi } from '../../../infrastructure/api/kayraApiClient.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { InputField } from '../../components/atoms/InputField.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { ProgressBar } from '../../components/atoms/ProgressBar.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { ConsentCheckboxRow } from '../../components/molecules/ConsentCheckboxRow.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';
const MensajeError = ({ children }) => (children
    ? (<Typography variant="micro" color={colors.empathyCoral} accessibilityLiveRegion="polite">{children}</Typography>)
    : null);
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
    return (<AuthOnboardingTemplate>
      <View style={styles.top}>
        <KayraLogo size={56}/>
        <BadgePill label={`Registro · Paso ${step} de 3`} tone="teal"/>
        <ProgressBar current={step} goal={3} fillColor={colors.primaryTeal} height={8}/>
      </View>

      {step === 1 ? (<CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <UserCheck size={20} color={colors.primaryTeal}/>
            <Typography variant="h2" color={colors.nightSlate}>
              1. Tus datos y elección de rol
            </Typography>
          </View>

          <View style={styles.roleRow}>
            <Button label="Llevo la pulsera" variant={esPortadora ? 'primary' : 'outline'} onPress={() => elegirRol('carrier')} style={styles.flexButton}/>
            <Button label="Soy familiar" variant={esPortadora ? 'outline' : 'primary'} onPress={() => elegirRol('caregiver')} style={styles.flexButton}/>
          </View>

          <View style={styles.field}>
            <InputField label="Nombre completo" accessibilityLabel="Nombre completo" value={fullName} onChangeText={cambiar('nombre', setFullName)} autoCapitalize="words" maxLength={60}/>
            <MensajeError>{errores.nombre}</MensajeError>
          </View>
          <View style={styles.field}>
            <InputField label="Teléfono (para el respaldo por SMS)" accessibilityLabel="Teléfono" placeholder="Ej. 0991234567" value={phone} onChangeText={cambiar('telefono', setPhone)} keyboardType="phone-pad" maxLength={24}/>
            <MensajeError>{errores.telefono}</MensajeError>
          </View>
          {esPortadora ? (<View style={styles.field}>
              <InputField label="Edad" accessibilityLabel="Edad" value={age} onChangeText={cambiar('edad', setAge)} keyboardType="number-pad" maxLength={3}/>
              <MensajeError>{errores.edad}</MensajeError>
            </View>) : (<View style={styles.field}>
              <InputField label="Parentesco" accessibilityLabel="Parentesco" placeholder="Ej. Madre, tío, hermana" value={relationship} onChangeText={cambiar('relacion', setRelationship)} maxLength={40}/>
              <MensajeError>{errores.relacion}</MensajeError>
            </View>)}

          <Button label="Continuar" onPress={continuarPaso1}/>
        </CardSurface>) : null}

      {step === 2 ? (<CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <Cpu size={20} color={colors.primaryTeal}/>
            <Typography variant="h2" color={colors.nightSlate}>
              {esPortadora ? '2. Tu pulsera y tu familiar' : '2. A quién vas a acompañar'}
            </Typography>
          </View>

          <Typography variant="caption" color={colors.mutedText}>
            Al terminar recibirás tu propio ID ({esPortadora ? 'RKY-0000' : 'FAM-0000'}). Guárdalo: lo usarás para entrar.
          </Typography>

          {esPortadora ? (<View style={styles.field}>
              <InputField label="Código MAC de la pulsera" accessibilityLabel="Código MAC de la pulsera" placeholder="C3:9A:4B:74:29:01" value={deviceMac} onChangeText={cambiar('mac', setDeviceMac)} autoCapitalize="characters" autoCorrect={false} maxLength={17}/>
              <MensajeError>{errores.mac}</MensajeError>
            </View>) : null}
          <View style={styles.field}>
            <InputField label={esPortadora ? 'ID de tu familiar de confianza' : 'ID de la persona que lleva la pulsera'} accessibilityLabel="ID para vincular" placeholder={esPortadora ? 'FAM-0000' : 'RKY-0000'} helperText={`Para la demostración usa ${esPortadora ? 'FAM-3018 (Mamá Elena)' : 'RKY-7429 (Camila)'}.`} value={pairId} onChangeText={cambiar('vinculo', setPairId)} autoCapitalize="characters" autoCorrect={false} maxLength={8}/>
            <MensajeError>{errores.vinculo}</MensajeError>
          </View>

          <View style={styles.navRow}>
            <Button label="Atrás" variant="outline" onPress={() => setStep(1)} style={{ flex: 1 }}/>
            <Button label="Continuar" loading={ocupado} onPress={continuarPaso2} style={{ flex: 1 }}/>
          </View>
        </CardSurface>) : null}

      {step === 3 ? (<CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <Lock size={20} color={colors.primaryTeal}/>
            <Typography variant="h2" color={colors.nightSlate}>
              3. Tú decides qué compartes
            </Typography>
          </View>

          <Typography variant="caption" color={colors.mutedText}>
            Bajo la Ley Orgánica de Protección de Datos Personales de Ecuador, ningún permiso viene activado. Puedes cambiarlos cuando quieras en Mi ID.
          </Typography>

          <ConsentCheckboxRow title="Ubicación en ruta y geocercas" description="Solo compartida con tu familiar vinculado y en emergencias." value={shareLocation} onChange={setShareLocation}/>
          <ConsentCheckboxRow title="Pulso y línea base KAWSAY (7 días)" description="Análisis conductual preventivo sin diagnóstico médico invasivo." value={shareBiometrics} onChange={setShareBiometrics}/>

          <CardSurface tone="amber" radius="miniCard" padding={spacing.md}>
            <View style={styles.giftRow}>
              <Sparkles size={18} color="#B45309"/>
              <Typography variant="bodyBold" color="#92400E" style={{ flex: 1 }}>
                Regalo de bienvenida: +100 Puntos de Calma iniciales ✨
              </Typography>
            </View>
          </CardSurface>

          <View style={styles.navRow}>
            <Button label="Atrás" variant="outline" onPress={() => setStep(2)} style={{ flex: 1 }}/>
            <Button label="Activar mi cuenta" variant="emerald" loading={ocupado} icon={<CheckCircle2 size={18} color={colors.white}/>} onPress={handleFinish} style={{ flex: 1 }}/>
          </View>
        </CardSurface>) : null}

      <Button label="Cancelar" variant="ghost" onPress={() => router.replace('/')}/>
    </AuthOnboardingTemplate>);
};
const styles = StyleSheet.create({
    top: {
        alignItems: 'center',
        gap: spacing.sm,
    },
    stepCard: {
        gap: spacing.md,
    },
    stepTitle: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    roleRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    flexButton: {
        flexGrow: 1,
        flexBasis: 140,
    },
    field: {
        gap: 4,
    },
    navRow: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    giftRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
});
