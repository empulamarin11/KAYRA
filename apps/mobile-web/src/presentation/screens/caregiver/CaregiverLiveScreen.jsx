import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { Heart } from 'lucide-react-native';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { HeaderGreeting } from '../../components/molecules/HeaderGreeting.jsx';
import { IdSyncBadge } from '../../components/molecules/IdSyncBadge.jsx';
import { RutaSeguraMap } from '../../components/organisms/RutaSeguraMap.jsx';
import { useRutaSegura } from '../../hooks/useRutaSegura.js';
export const CaregiverLiveScreen = () => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isWide = format !== '9:16';
    const snapshot = useKayraStore((s) => s.snapshot);
    const sendAffectionTouch = useKayraStore((s) => s.sendAffectionTouch);
    const [touchSentPulse, setTouchSentPulse] = useState(false);
    // Mapa familiar (Integrante 2): ubicación de la pulsera en tiempo real vía Rikuy.
    // Nombre e id de la Portadora vinculada (cuentas nuevas) o de la demo.
    const { ruta, recorrido, portadoraId, nombrePortadora } = useRutaSegura();
    const handleTouch = async () => {
        setTouchSentPulse(true);
        await sendAffectionTouch();
        setTimeout(() => setTouchSentPulse(false), 2400);
    };
    return (<View style={styles.root}>
      <CardSurface radius="feature" padding={spacing.lg} style={styles.heroCard}>
        <HeaderGreeting name={snapshot.caregiver.full_name} subtitle={`Acompañando en tiempo real a ${nombrePortadora}`} initials="ME" rightSlot={<IdSyncBadge uniqueId={snapshot.caregiver.unique_id} pairedName={`${nombrePortadora} (${portadoraId ?? ''})`} isOnline={snapshot.watchdog.status === 'online'}/>}/>
      </CardSurface>


      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={[styles.col, isWide && { flex: 1.25 }]}>
          <RutaSeguraMap ruta={ruta} recorrido={recorrido} nombrePortadora={nombrePortadora.split(' ')[0]} vista="cuidadora"/>
        </View>

        <View style={[styles.col, isWide && { flex: 0.9 }]}>
          <CardSurface tone={snapshot.latest_emotion === 'Quiero hablar' ? 'coral' : 'mint'} radius="card" padding={spacing.lg} style={styles.emotionCard}>
            <View style={styles.rowBetween}>
              <Typography variant="h2" color={colors.nightSlate}>
                Estado Emocional en Vivo
              </Typography>
              <BadgePill label={snapshot.latest_emotion} tone={snapshot.latest_emotion === 'Quiero hablar' ? 'coral' : 'emerald'}/>
            </View>
            <Typography variant="body" color={colors.mutedText}>
              {nombrePortadora} eligió &quot;{snapshot.latest_emotion}&quot; en su último check-in KAWSAY.
            </Typography>

          </CardSurface>

          <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.touchCard}>
            <Typography variant="h2" color={colors.nightSlate}>
              💚 Toque de Cariño Háptico
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
                  Envía un aviso de cariño a {nombrePortadora}.
            </Typography>
            <Button label={touchSentPulse
            ? '💚 Toque enviado · Pulsera vibrando...'
            : 'Enviar toque de cariño (vibrar pulsera)'} variant={touchSentPulse ? 'emerald' : 'primary'} icon={<Heart size={18} color={colors.white}/>} onPress={handleTouch}/>
          </CardSurface>
        </View>
      </View>
    </View>);
};
const styles = StyleSheet.create({
    root: {
        gap: spacing.lg,
    },
    heroCard: {
        gap: spacing.sm,
    },
    columns: {
        gap: spacing.lg,
    },
    columnsWide: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    col: {
        gap: spacing.lg,
    },
    emotionCard: {
        gap: spacing.md,
    },
    rowBetween: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },

    touchCard: {
        gap: spacing.md,
    },
});
