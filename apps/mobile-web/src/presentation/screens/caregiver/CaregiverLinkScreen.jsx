import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { useCaregiverB3 } from '../../hooks/useCaregiverB3.js';

/**
 * Pantalla de gestión de IDs B3 (#1:2674) y confirmación B3-B (#1:2746).
 * Recibe FAM/IDs/tema desde useCaregiverB3 y assistantComposition; los eventos
 * vinculan RKY, cambian el tema, vuelven a B3 y abren las dos líneas de ayuda.
 */
export const CaregiverLinkScreen = () => {
  const router = useRouter();
  const b3 = useCaregiverB3();
  const [newCarrierId, setNewCarrierId] = useState('');
  const [newCarrierName, setNewCarrierName] = useState('');
  const pageBackground = b3.theme?.fondo || '#F0FDF9';

  const handleLink = async () => {
    const result = await b3.linkNewId(newCarrierId, newCarrierName);
    if (result) {
      setNewCarrierId('');
      setNewCarrierName('');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: pageBackground }]}>
      <Header caregiverId={b3.caregiverId} theme={b3.theme} />

      <CardSurface radius="feature" padding={spacing.md} style={styles.linkedCard}>
        <Typography variant="micro" color={colors.primaryTeal}>Pulsera vinculada</Typography>
        {b3.isLoading ? (
          <Typography variant="caption" color={colors.mutedText}>Cargando IDs vinculados…</Typography>
        ) : b3.linkedIds.length ? (
          b3.linkedIds.map((device, index) => (
            <LinkedDeviceRow
              key={device.portadoraId}
              device={device}
              primary={index === 0}
            />
          ))
        ) : (
          <Typography variant="caption" color={colors.mutedText}>Todavía no hay pulseras vinculadas.</Typography>
        )}
      </CardSurface>

      {b3.viewState === 'B3-B' && b3.newlyLinkedId ? (
        <CardSurface radius="feature" padding={spacing.md} style={styles.syncCard}>
          <Typography variant="micro" color={colors.primaryTeal}>ID vinculado</Typography>
          <Typography variant="h2" color={colors.nightSlate}>✓ Nuevo ID vinculado</Typography>
          <Typography variant="body" color={colors.primaryTeal}>
            {b3.newlyLinkedId.portadoraId} · Pulsera conectada
          </Typography>
          <Button label="Volver" onPress={b3.returnToB3} />
        </CardSurface>
      ) : (
        <CardSurface radius="feature" padding={spacing.md} style={styles.formCard}>
          <Typography variant="micro" color={colors.primaryTeal}>Vincular otro ID</Typography>
          <Typography variant="body" color={colors.mutedText}>Ingresa el ID de pulsera</Typography>
          <TextInput
            accessibilityLabel="ID de la nueva pulsera"
            value={newCarrierId}
            onChangeText={(value) => setNewCarrierId(value.toUpperCase())}
            placeholder="Ej. RKY-8821"
            placeholderTextColor={colors.mutedText}
            autoCapitalize="characters"
            maxLength={8}
            style={styles.input}
          />
          <Typography variant="micro" color={colors.mutedText}>Toca para escribir el código.</Typography>
          <TextInput
            accessibilityLabel="Nombre de la nueva Portadora, opcional"
            value={newCarrierName}
            onChangeText={setNewCarrierName}
            placeholder="Nombre (opcional)"
            placeholderTextColor={colors.mutedText}
            autoCapitalize="words"
            style={styles.input}
          />
          <Button
            label="Vincular pulsera"
            loading={b3.isSaving}
            disabled={!newCarrierId.trim()}
            onPress={handleLink}
          />
        </CardSurface>
      )}

      <CardSurface radius="card" padding={spacing.md} style={styles.themeCard}>
        <Typography variant="h3" color={colors.nightSlate}>Estilo de fondo personal</Typography>
        <Typography variant="micro" color={colors.primaryTeal}>Activo: {b3.activeTheme}</Typography>
        <View style={styles.themeOptions}>
          {b3.themes.map((option) => {
            const selected = b3.activeTheme === option.name;
            return (
              <Pressable
                key={option.name}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Aplicar tema ${option.name}`}
                disabled={b3.isSaving}
                onPress={() => b3.changeTheme(option.name)}
                style={({ pressed }) => [
                  styles.themeOption,
                  { backgroundColor: option.fondo },
                  selected && styles.themeOptionSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.themeSwatch, { backgroundColor: option.muestra }]} />
                <Typography variant="micro" color={colors.nightSlate} align="center">{option.name}</Typography>
                {selected ? <Typography variant="micro" color={option.acento} align="center">✓ Activo</Typography> : null}
              </Pressable>
            );
          })}
        </View>
      </CardSurface>

      <View style={styles.benefitCard}>
        <Typography variant="bodyBold" color="#67420D">🎁 Beneficio Círculo Familiar</Typography>
        <Typography variant="caption" color="#593C17">
          ¿Tienes otro hijo? Obtén la 2da cápsula KAYRA con 50% de descuento al vincular un nuevo ID.
        </Typography>
      </View>

      <CardSurface radius="card" padding={spacing.md} style={styles.helpCard}>
        <Typography variant="micro" color={colors.primaryTeal}>Si necesitas ayuda</Typography>
        <View style={styles.helpRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Llamar a Emergencias ECU 911"
            onPress={kayraUseCases.callEcu911}
            style={({ pressed }) => [styles.emergencyButton, pressed && styles.pressed]}
          >
            <Typography variant="caption" color={colors.white}>☎  ECU 911</Typography>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Llamar a Línea 171, opción 6"
            onPress={kayraUseCases.callLinea171Op6}
            style={({ pressed }) => [styles.emotionalHelpButton, pressed && styles.pressed]}
          >
            <Typography variant="micro" color={colors.nightSlate}>♡  Línea 171 · Op. 6</Typography>
          </Pressable>
        </View>
      </CardSurface>

      {b3.feedbackMessage ? (
        <Typography variant="caption" color={colors.primaryTeal} accessibilityLiveRegion="polite">{b3.feedbackMessage}</Typography>
      ) : null}
      {b3.errorMessage ? (
        <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{b3.errorMessage}</Typography>
      ) : null}

      <Button label="‹ Volver" variant="ghost" onPress={() => router.replace('/(caregiver)')} style={styles.backButton} />
    </View>
  );
};

/** Encabezado B3: presenta el ID familiar y el tema recibido desde la composición. */
const Header = ({ caregiverId, theme }) => (
  <View style={styles.header}>
    <View style={styles.brandMark}><Typography variant="h2" color={theme?.acento || colors.primaryTeal}>K</Typography></View>
    <View style={styles.headerCopy}>
      <Typography variant="h2" color={colors.nightSlate}>Gestión de IDs y apoyo</Typography>
      <Typography variant="micro" color={colors.mutedText}>ID Familiar: {caregiverId}</Typography>
    </View>
  </View>
);

/** Resumen limpio de cada ID, sin MAC ni detalles técnicos ajenos al marco B3. */
const LinkedDeviceRow = ({ device, primary }) => (
  <View style={styles.deviceRow}>
    <View style={[styles.deviceMark, { backgroundColor: primary ? '#DDF3EB' : '#E8F3EC' }]}>
      <Typography variant="bodyBold" color={colors.primaryTeal}>✓</Typography>
    </View>
    <View style={styles.deviceCopy}>
      <Typography variant="bodyBold" color={colors.nightSlate}>
        {device.nombre || (primary ? 'Camila' : 'Nueva Portadora')} · {device.portadoraId}
      </Typography>
      <Typography variant="caption" color={colors.primaryTeal}>
        {device.pendiente ? 'Pendiente de sincronización' : 'La pulsera usa poca batería.'}
      </Typography>
    </View>
  </View>
);

const styles = StyleSheet.create({
  screen: { flexGrow: 1, gap: spacing.md, marginHorizontal: -spacing.lg, paddingHorizontal: 20, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  header: { minHeight: 82, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  brandMark: { width: 46, height: 46, borderRadius: radii.card, backgroundColor: '#E7F7EF', alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, gap: spacing.xs },
  linkedCard: { gap: spacing.sm, backgroundColor: '#E8F3EC' },
  deviceRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 15, backgroundColor: '#F6FBF8' },
  deviceMark: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  deviceCopy: { flex: 1, gap: 2 },
  formCard: { gap: spacing.sm, backgroundColor: '#FFFCF5' },
  syncCard: { gap: spacing.sm, backgroundColor: '#E8F3EC' },
  input: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: '#D9E8E3', backgroundColor: '#F9FFFA', color: colors.nightSlate, fontSize: 16 },
  themeCard: { gap: spacing.sm, borderColor: '#D9E8E3', backgroundColor: '#FFFFFF' },
  themeOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  themeOption: { flexGrow: 1, flexBasis: '22%', minHeight: 74, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 5, borderWidth: 1, borderColor: 'transparent', borderRadius: 13 },
  themeOptionSelected: { borderColor: colors.primaryTeal, borderWidth: 2 },
  themeSwatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: '#FFFFFF' },
  benefitCard: { minHeight: 80, justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: '#FFF4DD', borderRadius: radii.card },
  helpCard: { gap: spacing.sm, borderColor: '#D9E8E3', backgroundColor: '#FFFCF5' },
  helpRow: { flexDirection: 'row', gap: spacing.xs },
  emergencyButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: radii.pill, backgroundColor: '#E11D48' },
  emotionalHelpButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: radii.pill, backgroundColor: '#E5F2ED' },
  backButton: { alignSelf: 'center' },
  pressed: { opacity: 0.78 },
});
