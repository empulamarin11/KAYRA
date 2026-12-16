import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { HeaderGreeting } from '../../components/molecules/HeaderGreeting.jsx';
import { DirectCareActionsPanel } from '../../components/organisms/DirectCareActionsPanel.jsx';
import { EmotionCheckInPanel } from '../../components/organisms/EmotionCheckInPanel.jsx';
export const CarrierTodayScreen = () => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isWide = format !== '9:16';
    const snapshot = useKayraStore((s) => s.snapshot);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);
    const sendCareRequest = useKayraStore((s) => s.sendCareRequest);
    return (<View style={styles.root}>
        {/* 1. Saludo + ID sincronizado + Puntos */}
        <CardSurface tone="surface" radius="feature" padding={spacing.lg} style={styles.heroCard}>
            <HeaderGreeting
                name={snapshot.carrier.full_name}
                subtitle={`Cuidada y conectada con ${snapshot.caregiver.full_name}`}
                initials={snapshot.carrier.full_name.slice(0, 1).toUpperCase()}
            />
            <View style={{ alignSelf: 'flex-start' }}>
                <BadgePill label={`✨ ${snapshot.gamification.calm_points} pts`} tone="amber" />
            </View>
        </CardSurface>

      {/* Grid adaptativo 1 col (9:16) o 2 cols (1:1 y 16:9) */}
      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={[styles.col, isWide && { flex: 1.1 }]}>
          {/* 2. Selector emocional (+20 pts) */}
          <EmotionCheckInPanel selectedEmotion={snapshot.latest_emotion} onSelectEmotion={submitEmotionCheckIn}/>

        </View>

        <View style={[styles.col, isWide && { flex: 0.9 }]}>
            {/* 4. Botones táctiles de cuidado directo */}
            <DirectCareActionsPanel
                caregiverName={snapshot.caregiver.full_name}
                onNeedToTalk={() => sendCareRequest('need_to_talk')}
                onAccompanyRoute={() => sendCareRequest('accompany_route')}
            />
          <CardSurface tone="mint" radius="card" padding={spacing.md}>
            <Typography variant="caption" color={colors.primaryTeal}>
              💚 Tu aviso llega al instante a {snapshot.caregiver.full_name}.
            </Typography>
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
        gap: spacing.md,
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

});
