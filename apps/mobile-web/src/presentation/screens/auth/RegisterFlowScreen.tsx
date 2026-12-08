import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, Cpu, Lock, Sparkles, UserCheck } from 'lucide-react-native';
import { UserRole } from '@/domain/models';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import {
  BadgePill,
  Button,
  CardSurface,
  InputField,
  KayraLogo,
  ProgressBar,
  Typography,
} from '@/presentation/components/atoms';
import { ConsentCheckboxRow } from '@/presentation/components/molecules';
import { AuthOnboardingTemplate } from '@/presentation/components/templates';

export const RegisterFlowScreen: React.FC = () => {
  const router = useRouter();
  const registerAccount = useKayraStore((s) => s.registerAccount);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<UserRole>('carrier');
  const [fullName, setFullName] = useState('Camila Andrade');
  const [phone, setPhone] = useState('+593991237429');
  const [age, setAge] = useState('19');
  const [deviceMac, setDeviceMac] = useState('C3:9A:4B:74:29:01');
  const [pairId, setPairId] = useState('FAM-3018');
  const [shareLocation, setShareLocation] = useState(true);
  const [shareBiometrics, setShareBiometrics] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async () => {
    setSubmitting(true);
    const created = await registerAccount({
      full_name: fullName.trim() || 'Usuario KAYRA',
      role,
      phone_number: phone.trim() || '+593990000000',
      age: Number(age) || 19,
      relationship: role === 'caregiver' ? 'Madre' : 'Hija',
      device_mac: deviceMac.trim() || 'C3:9A:4B:74:29:01',
      pair_with_id: pairId.trim() || undefined,
      share_realtime_location: shareLocation,
      share_biometrics_and_kawsay: shareBiometrics,
    });
    setSubmitting(false);
    if (created.role === 'carrier') {
      router.replace('/(carrier)');
    } else {
      router.replace('/(caregiver)');
    }
  };

  return (
    <AuthOnboardingTemplate>
      <View style={styles.top}>
        <KayraLogo size={56} />
        <BadgePill label={`Registro · Paso ${step} de 3`} tone="teal" />
        <ProgressBar current={step} goal={3} fillColor={colors.primaryTeal} height={8} />
      </View>

      {step === 1 ? (
        <CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <UserCheck size={20} color={colors.primaryTeal} />
            <Typography variant="h2" color={colors.nightSlate}>
              1. Tus datos y elección de rol
            </Typography>
          </View>

          <View style={styles.roleRow}>
            <Button
              label="Portadora (Pulsera)"
              variant={role === 'carrier' ? 'primary' : 'outline'}
              onPress={() => {
                setRole('carrier');
                setPairId('FAM-3018');
              }}
              style={{ flex: 1 }}
            />
            <Button
              label="Familiar / Cuidador"
              variant={role === 'caregiver' ? 'emerald' : 'outline'}
              onPress={() => {
                setRole('caregiver');
                setPairId('RKY-7429');
              }}
              style={{ flex: 1 }}
            />
          </View>

          <InputField label="Nombre completo" value={fullName} onChangeText={setFullName} />
          <InputField label="Teléfono (para respaldo SMS)" value={phone} onChangeText={setPhone} />
          {role === 'carrier' ? (
            <InputField label="Edad" value={age} onChangeText={setAge} keyboardType="numeric" />
          ) : null}

          <Button label="Continuar al Paso 2" onPress={() => setStep(2)} />
        </CardSurface>
      ) : null}

      {step === 2 ? (
        <CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <Cpu size={20} color={colors.primaryTeal} />
            <Typography variant="h2" color={colors.nightSlate}>
              2. Vinculación Cápsula ESP32-C3 / ID Único
            </Typography>
          </View>

          <Typography variant="caption" color={colors.mutedText}>
            Generaremos tu identificador único ({role === 'carrier' ? 'RKY-XXXX' : 'FAM-XXXX'}) compatible con Expo Go y la cápsula ESP32-C3.
          </Typography>

          <InputField
            label="MAC Cápsula ESP32-C3 (MAX30102 + MPU-6050)"
            value={deviceMac}
            onChangeText={setDeviceMac}
          />
          <InputField
            label={
              role === 'carrier'
                ? 'ID de tu Familiar de confianza (opcional)'
                : 'ID de la Portadora a acompañar (opcional)'
            }
            value={pairId}
            onChangeText={setPairId}
          />

          <View style={styles.navRow}>
            <Button label="Atrás" variant="outline" onPress={() => setStep(1)} style={{ flex: 1 }} />
            <Button label="Continuar al Paso 3" onPress={() => setStep(3)} style={{ flex: 1 }} />
          </View>
        </CardSurface>
      ) : null}

      {step === 3 ? (
        <CardSurface radius="feature" padding={spacing.lg} style={styles.stepCard}>
          <View style={styles.stepTitle}>
            <Lock size={20} color={colors.primaryTeal} />
            <Typography variant="h2" color={colors.nightSlate}>
              3. Consentimiento Revocable LOPDP
            </Typography>
          </View>

          <Typography variant="caption" color={colors.mutedText}>
            Bajo la Ley Orgánica de Protección de Datos Personales de Ecuador, tú decides qué compartes y puedes revocarlo en cualquier momento.
          </Typography>

          <ConsentCheckboxRow
            title="Ubicación en ruta y geocercas"
            description="Solo compartida con tu familiar vinculado y en emergencias."
            value={shareLocation}
            onChange={setShareLocation}
          />
          <ConsentCheckboxRow
            title="Pulso y línea base KAWSAY (7 días)"
            description="Análisis conductual preventivo sin diagnóstico médico invasivo."
            value={shareBiometrics}
            onChange={setShareBiometrics}
          />

          <CardSurface tone="amber" radius="miniCard" padding={spacing.md}>
            <View style={styles.giftRow}>
              <Sparkles size={18} color="#B45309" />
              <Typography variant="bodyBold" color="#92400E" style={{ flex: 1 }}>
                Regalo de bienvenida: +100 Puntos de Calma iniciales ✨
              </Typography>
            </View>
          </CardSurface>

          <View style={styles.navRow}>
            <Button label="Atrás" variant="outline" onPress={() => setStep(2)} style={{ flex: 1 }} />
            <Button
              label="Activar mi cuenta"
              variant="emerald"
              loading={submitting}
              icon={<CheckCircle2 size={18} color={colors.white} />}
              onPress={handleFinish}
              style={{ flex: 1 }}
            />
          </View>
        </CardSurface>
      ) : null}

      <Button label="Cancelar" variant="ghost" onPress={() => router.back()} />
    </AuthOnboardingTemplate>
  );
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
