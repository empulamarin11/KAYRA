import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { TramaOndas } from '../../components/atoms/TramaOndas.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { useCaregiverB3 } from '../../hooks/useCaregiverB3.js';

const THEME_VISUALS = Object.freeze({
  'Calma Andina': Object.freeze({
    bgStops: ['#F0FDF9', '#F0FDF9', '#D9F5E9'],
    swatchStops: ['#82CBB4', '#C9F1DF'],
    lines: ['Calma', 'Andina'],
  }),
  'Atardecer Cálido': Object.freeze({
    bgStops: ['#FFF7ED', '#FFF7ED', '#FCE6DE'],
    swatchStops: ['#EEA992', '#FFD899'],
    lines: ['Atardecer', 'Cálido'],
  }),
  'Bosque Sereno': Object.freeze({
    bgStops: ['#F2F8F3', '#F2F8F3', '#E2EFE4'],
    swatchStops: ['#9BBB9A', '#D8E8C9'],
    lines: ['Bosque', 'Sereno'],
  }),
  'Cielo Estelar': Object.freeze({
    bgStops: ['#EFF6FF', '#EFF6FF', '#DEE9F9'],
    swatchStops: ['#93AFCD', '#D8E6F5'],
    lines: ['Cielo', 'Estelar'],
  }),
});

/**
 * Pantalla de gestión de IDs B3 (#1:2674), confirmación B3-B (#1:2746)
 * y variantes de tema (#32:1498..#32:2010) con fidelidad visual exacta a Figma.
 */
export const CaregiverLinkScreen = () => {
  const router = useRouter();
  const switchRoleView = useKayraStore((s) => s.switchRoleView);
  const b3 = useCaregiverB3();
  const [newCarrierId, setNewCarrierId] = useState('');
  const pageBackground = b3.theme?.fondo || '#F0FDF9';
  const activeVisual = THEME_VISUALS[b3.activeTheme] || THEME_VISUALS['Calma Andina'];

  const handleSwitchRole = async () => {
    await switchRoleView('carrier');
    router.replace('/(carrier)');
  };

  const handleLink = async () => {
    const result = await b3.linkNewId(newCarrierId, '');
    if (result) {
      setNewCarrierId('');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: pageBackground }]}>
      <ThemeGradientBackground
        themeKey={b3.activeTheme}
        stops={activeVisual.bgStops}
      />
      <View style={styles.trama} pointerEvents="none">
        <TramaOndas ancho={118} alto={115} color="#405C53" opacidad={0.14} />
      </View>

      <Header caregiverId={b3.caregiverId} onSwitchRole={handleSwitchRole} />

      <CardSurface radius="feature" padding={15} style={styles.linkedCard}>
        <Typography variant="micro" color={colors.primaryTeal} style={styles.sectionOverline}>
          Pulsera vinculada
        </Typography>
        {b3.isLoading ? (
          <Typography variant="caption" color="#405C53">
            Cargando IDs vinculados…
          </Typography>
        ) : b3.linkedIds.length ? (
          b3.linkedIds.map((device, index) => (
            <LinkedDeviceRow
              key={device.portadoraId}
              device={device}
              primary={index === 0}
            />
          ))
        ) : (
          <Typography variant="caption" color="#405C53">
            Todavía no hay pulseras vinculadas.
          </Typography>
        )}
      </CardSurface>

      {b3.viewState === 'B3-B' && b3.newlyLinkedId ? (
        <CardSurface radius="feature" padding={15} style={styles.syncCard}>
          <View style={styles.syncInfo}>
            <Typography variant="micro" color={colors.primaryTeal} style={styles.sectionOverline}>
              ID vinculado
            </Typography>
            <Typography variant="h2" color="#405C53" style={styles.syncTitle}>
              {'✓  Nuevo ID vinculado'}
            </Typography>
            <Typography variant="caption" color={colors.primaryTeal} style={styles.syncSubtitle}>
              {b3.newlyLinkedId.portadoraId} · {b3.newlyLinkedId.pendiente ? 'Pendiente de sincronización' : 'Pulsera conectada'}
            </Typography>
          </View>
          <Button label="Volver" onPress={b3.returnToB3} style={styles.primaryAction} />
        </CardSurface>
      ) : (
        <CardSurface radius="feature" padding={15} style={styles.formCard}>
          <Typography variant="micro" color={colors.primaryTeal} style={styles.sectionOverline}>
            Vincular otro ID
          </Typography>
          <Typography variant="body" color="#405C53" style={styles.formPrompt}>
            Ingresa el ID de pulsera
          </Typography>
          <TextInput
            accessibilityLabel="ID de la nueva pulsera"
            value={newCarrierId}
            onChangeText={(value) => setNewCarrierId(value.toUpperCase())}
            placeholder="RKY-8821"
            placeholderTextColor="#0F766E"
            autoCapitalize="characters"
            maxLength={8}
            style={styles.input}
          />
          <Typography variant="caption" color="#405C53" style={styles.inputHint}>
            Toca para escribir el código.
          </Typography>
          <Button
            label="Vincular pulsera"
            loading={b3.isSaving}
            disabled={b3.isSaving}
            onPress={handleLink}
            style={styles.primaryAction}
          />
        </CardSurface>
      )}

      <CardSurface radius="card" padding={13} style={styles.themeCard}>
        <Typography variant="h3" color="#163C36" style={styles.themeTitle}>
          Estilo de fondo personal
        </Typography>
        <Typography variant="micro" color="#365A54" style={styles.themeActiveLabel}>
          Activo: {b3.activeTheme}
        </Typography>
        <View style={styles.themeOptions}>
          {b3.themes.map((option, index) => {
            const selected = b3.activeTheme === option.name;
            const visual = THEME_VISUALS[option.name] || {
              swatchStops: [option.muestra, option.fondo],
              lines: option.name.split(' '),
            };
            return (
              <Pressable
                key={option.name}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Aplicar tema ${option.name}`}
                disabled={b3.isSaving}
                onPress={() => b3.changeTheme(option.name)}
                style={({ pressed }) => [styles.themeOption, pressed && styles.pressed]}
              >
                <ThemeSwatch
                  gradientId={`b3Swatch${index}`}
                  stops={visual.swatchStops}
                  selected={selected}
                />
                <View style={styles.themeLabelWrap}>
                  {visual.lines.map((line) => (
                    <Typography
                      key={`${option.name}-${line}`}
                      variant="micro"
                      color="#163C36"
                      align="center"
                      style={styles.themeOptionText}
                    >
                      {line}
                    </Typography>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </CardSurface>

      <View style={styles.benefitCard}>
        <Typography variant="bodyBold" color="#67420D" style={styles.benefitTitle}>
          🎁 Beneficio Círculo Familiar
        </Typography>
        <Typography variant="caption" color="#593C17" style={styles.benefitCopy}>
          ¿Tienes otro hijo? Obtén la 2da cápsula KAYRA con 50% de descuento al vincular un nuevo ID.
        </Typography>
      </View>

      <CardSurface radius="feature" padding={12} style={styles.helpCard}>
        <Typography variant="micro" color={colors.primaryTeal} style={styles.helpOverline}>
          Si necesitas ayuda
        </Typography>
        <View style={styles.helpRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Emergencias ECU 911"
            onPress={kayraUseCases.callEcu911}
            style={({ pressed }) => [styles.emergencyButton, pressed && styles.pressed]}
          >
            <Typography variant="micro" color={colors.white} align="center" style={styles.helpButtonText}>
              Emergencias ECU 911
            </Typography>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Orientación Línea 171 Opción 6"
            onPress={kayraUseCases.callLinea171Op6}
            style={({ pressed }) => [styles.emotionalHelpButton, pressed && styles.pressed]}
          >
            <Typography variant="micro" color="#163C36" align="center" style={styles.helpButtonText}>
              {'Orientación · Línea 171\n(Opción 6)'}
            </Typography>
          </Pressable>
        </View>
      </CardSurface>

      {b3.errorMessage ? (
        <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">
          {b3.errorMessage}
        </Typography>
      ) : null}
    </View>
  );
};

/** Degradado diagonal suave de Fondo personal según la variante de tema activa en B3 / B3-B. */
const ThemeGradientBackground = ({ themeKey, stops }) => {
  const safeId = `b3Bg_${String(themeKey || 'default').replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={safeId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={stops[0]} />
            <Stop offset="33%" stopColor={stops[1]} />
            <Stop offset="71%" stopColor={stops[2]} />
            <Stop offset="100%" stopColor={stops[2]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${safeId})`} />
      </Svg>
    </View>
  );
};

/** Muestra circular de 40x40 con anillo exterior de 44x44 cuando el tema está activo. */
const ThemeSwatch = ({ gradientId, stops, selected }) => (
  <View style={styles.swatchContainer} aria-hidden={true}>
    <Svg width={44} height={44} viewBox="0 0 44 44" fill="none">
      <Defs>
        <LinearGradient id={gradientId} x1="8" y1="4" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={stops[0]} />
          <Stop offset="100%" stopColor={stops[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx="22" cy="22" r="20" fill={`url(#${gradientId})`} />
      {selected ? (
        <Circle cx="22" cy="22" r="21" stroke="#0F766E" strokeWidth={2} />
      ) : null}
    </Svg>
  </View>
);

/** Encabezado B3 con isotipo vectorial oficial KAYRA, ID familiar y píldora de cambio de rol. */
const Header = ({ caregiverId, onSwitchRole }) => (
  <View style={styles.headerBlock}>
    <View style={styles.header}>
      <View style={styles.brandMark}>
        <KayraLogo size={34} />
      </View>
      <View style={styles.headerCopy}>
        <Typography variant="h1" color="#163C36" style={styles.headerTitle}>
          Gestión de IDs y apoyo
        </Typography>
        <Typography variant="micro" color="#405C53" style={styles.headerSubtitle}>
          ID Familiar: {caregiverId}
        </Typography>
      </View>
    </View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cambiar vista de rol"
      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
      onPress={onSwitchRole}
      style={({ pressed }) => [styles.roleSwitchPill, pressed && styles.pressed]}
    >
      <Typography variant="micro" color={colors.primaryTeal} align="center" style={styles.roleSwitchText}>
        Cambiar vista de rol ⇄
      </Typography>
    </Pressable>
  </View>
);

/** Resumen limpio de cada ID vinculado acorde al marco B3 (#1:2674). */
const LinkedDeviceRow = ({ device, primary }) => (
  <View style={styles.deviceRow}>
    <Typography variant="h2" color="#163C36" style={styles.deviceTitle}>
      {`✓  ${device.nombre || (primary ? 'Camila' : 'Pulsera')} · ${device.portadoraId}`}
    </Typography>
    <Typography variant="body" color={colors.primaryTeal} style={styles.deviceSubtitle}>
      {device.pendiente ? 'Pendiente de sincronización' : 'La pulsera usa poca batería.'}
    </Typography>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    position: 'relative',
    overflow: 'hidden',
    gap: 10,
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.lg,
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  trama: {
    position: 'absolute',
    top: 0,
    right: 16,
  },
  headerBlock: {
    gap: 8,
    marginBottom: 2,
  },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  roleSwitchPill: {
    alignSelf: 'flex-start',
    minWidth: 146,
    minHeight: 28,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#E6F2EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleSwitchText: {
    fontSize: 11,
    lineHeight: 14,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: radii.card,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  headerTitle: {
    fontSize: 23,
    lineHeight: 26,
  },
  headerSubtitle: {
    fontSize: 11,
    lineHeight: 14,
  },
  sectionOverline: {
    fontSize: 11,
    lineHeight: 14,
  },
  linkedCard: {
    minHeight: 108,
    gap: 6,
    borderRadius: 24,
    borderWidth: 0,
    backgroundColor: '#E8F3EC',
  },
  deviceRow: {
    gap: 2,
    marginTop: 2,
  },
  deviceTitle: {
    fontSize: 21,
    lineHeight: 25,
  },
  deviceSubtitle: {
    fontSize: 14,
    lineHeight: 18,
  },
  formCard: {
    gap: 8,
    borderRadius: 24,
    borderWidth: 0,
    backgroundColor: '#FFFCF5',
  },
  formPrompt: {
    fontSize: 16,
    lineHeight: 20,
  },
  input: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.12)',
    backgroundColor: '#E8F3EC',
    color: colors.primaryTeal,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputHint: {
    fontSize: 13,
    lineHeight: 16,
  },
  primaryAction: {
    minHeight: 60,
    borderRadius: 16,
    marginTop: 2,
  },
  syncCard: {
    minHeight: 173,
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 24,
    borderWidth: 0,
    backgroundColor: '#E8F3EC',
  },
  syncInfo: {
    gap: 6,
  },
  syncTitle: {
    fontSize: 19,
    lineHeight: 23,
    fontWeight: '400',
  },
  syncSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  themeCard: {
    gap: 4,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D9E8E3',
    backgroundColor: colors.white,
  },
  themeTitle: {
    fontSize: 17,
    lineHeight: 21,
  },
  themeActiveLabel: {
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 4,
  },
  themeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 4,
  },
  themeOption: {
    flex: 1,
    minHeight: 74,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 3,
  },
  swatchContainer: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeLabelWrap: {
    alignItems: 'center',
  },
  themeOptionText: {
    fontSize: 11,
    lineHeight: 15,
  },
  benefitCard: {
    minHeight: 80,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFF4DD',
    borderRadius: 16,
  },
  benefitTitle: {
    fontSize: 15,
    lineHeight: 19,
  },
  benefitCopy: {
    fontSize: 12,
    lineHeight: 16,
  },
  helpCard: {
    minHeight: 76,
    gap: 8,
    borderRadius: 24,
    borderWidth: 0,
    backgroundColor: '#FFFCF5',
  },
  helpOverline: {
    fontSize: 11,
    lineHeight: 14,
    paddingHorizontal: 3,
  },
  helpRow: {
    flexDirection: 'row',
    gap: 9,
  },
  emergencyButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.1)',
    backgroundColor: '#E11D48',
  },
  emotionalHelpButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.1)',
    backgroundColor: '#E5F2ED',
  },
  helpButtonText: {
    fontSize: 11,
    lineHeight: 14,
  },
  pressed: {
    opacity: 0.8,
  },
});
