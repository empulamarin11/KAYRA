import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';

/**
 * Pantalla accesible del marco A1 Guía (#29:212) o B1 Guía (#29:420).
 * Recibe rol y pasos ya resueltos por ObtenerGuiaAsistente desde la pantalla padre,
 * muestra una secuencia táctil por pasos y dispara volver, avanzar y repetir lectura.
 */
export const AsistenteOkeyKayraGuideScreen = ({ role, steps = [], onBack, onRepeat }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const currentStep = steps[stepIndex];
  const roleTitle = role === 'Cuidadora' ? 'En Vivo' : 'Hoy';
  const progressLabel = useMemo(
    () => currentStep ? `Paso ${stepIndex + 1} de ${steps.length}` : 'Guía visual',
    [currentStep, stepIndex, steps.length],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.brandMark}><Typography variant="h2" color={colors.primaryTeal}>K</Typography></View>
        <View style={styles.identity}>
          <Typography variant="h2">{role === 'Cuidadora' ? 'Mamá Elena' : 'Hola, Camila'}</Typography>
          <Typography variant="micro" color={colors.mutedText}>{role} · Guía accesible</Typography>
        </View>
        <View style={styles.headerPill}><Typography variant="micro" color={colors.primaryTeal}>🎙️ Okey KAYRA</Typography></View>
      </View>

      <CardSurface radius="feature" padding={spacing.lg} style={styles.guideCard}>
        <View style={styles.orbHalo}>
          <View style={styles.orb}><Typography style={styles.orbEmoji}>〰️</Typography></View>
        </View>
        <Typography variant="micro" color={colors.primaryTeal} align="center">GUÍA VISUAL</Typography>
        <Typography variant="display" align="center" style={styles.title}>
          {currentStep?.titulo || `Estás en ${roleTitle}`}
        </Typography>
        <Typography variant="body" color={colors.mutedText} align="center" style={styles.instruction}>
          {currentStep?.instruccion || 'La guía se está preparando. Vuelve al inicio para continuar.'}
        </Typography>
        <Typography variant="caption" color={colors.primaryTeal} align="center" accessibilityLiveRegion="polite">
          {progressLabel}
        </Typography>
      </CardSurface>

      <View style={styles.stepList} accessibilityRole="list" accessibilityLabel="Pasos de la guía">
        {steps.map((step, index) => (
          <Pressable
            key={`${step.numero}-${step.titulo}`}
            accessibilityRole="button"
            accessibilityState={{ selected: index === stepIndex }}
            accessibilityLabel={`Paso ${step.numero}: ${step.titulo}. ${step.instruccion}`}
            onPress={() => setStepIndex(index)}
            style={[styles.stepRow, index === stepIndex && styles.stepRowSelected]}
          >
            <View style={[styles.stepNumber, index === stepIndex && styles.stepNumberSelected]}>
              <Typography variant="bodyBold" color={index === stepIndex ? colors.white : colors.primaryTeal}>{step.numero}</Typography>
            </View>
            <View style={styles.stepText}>
              <Typography variant="bodyBold">{step.titulo}</Typography>
              <Typography variant="caption" color={colors.mutedText}>{step.instruccion}</Typography>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.actions}>
        <Button label="‹  Volver" variant="outline" fullWidth={false} onPress={onBack} style={styles.backButton} />
        <Button label="Repetir guía" variant="primary" fullWidth={false} onPress={onRepeat} style={styles.repeatButton} />
        {stepIndex < steps.length - 1 ? (
          <Button label="Siguiente paso  ›" variant="outline" fullWidth={false} onPress={() => setStepIndex((index) => Math.min(index + 1, steps.length - 1))} style={styles.nextButton} />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl, backgroundColor: '#F0FDF9' },
  header: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandMark: { width: 46, height: 46, borderRadius: radii.card, backgroundColor: '#E7F7EF', alignItems: 'center', justifyContent: 'center' },
  identity: { flex: 1, gap: 2 },
  headerPill: { backgroundColor: '#CDEDE1', borderWidth: 1, borderColor: '#B6DDD0', borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 11 },
  guideCard: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg, paddingBottom: spacing.lg, backgroundColor: '#F8FFFC', borderRadius: 28 },
  orbHalo: { width: 156, height: 144, borderRadius: 78, backgroundColor: '#BBEADD', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  orb: { width: 120, height: 120, borderRadius: 42, backgroundColor: colors.primaryTeal, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] },
  orbEmoji: { color: colors.white, fontSize: 44 },
  title: { fontSize: 28, lineHeight: 34, marginTop: 2 },
  instruction: { maxWidth: 310, lineHeight: 22 },
  stepList: { gap: spacing.sm },
  stepRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderLight },
  stepRowSelected: { backgroundColor: '#DDF3EB', borderColor: '#9CCFC0' },
  stepNumber: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7F7EF' },
  stepNumberSelected: { backgroundColor: colors.primaryTeal },
  stepText: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  backButton: { flexGrow: 1 },
  repeatButton: { flexGrow: 1 },
  nextButton: { flexGrow: 1 },
});
