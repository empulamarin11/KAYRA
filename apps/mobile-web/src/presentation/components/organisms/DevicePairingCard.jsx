import React from 'react';
import { StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Cpu, Copy, Check } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { IconWrapper } from '../atoms/IconWrapper.jsx';
import { Typography } from '../atoms/Typography.jsx';
export const DevicePairingCard = ({ uniqueId, ownerName, deviceMac, pairedName, onCopied, }) => {
    const [copied, setCopied] = React.useState(false);
    const handleCopy = async () => {
        try {
            await Clipboard.setStringAsync(uniqueId);
        }
        catch {
            // fallback silently
        }
        setCopied(true);
        onCopied?.();
        setTimeout(() => setCopied(false), 2000);
    };
    return (<CardSurface tone="mint" radius="feature" padding={spacing.lg} style={styles.card}>
      <View style={styles.topRow}>
        <IconWrapper bg="#CCFBF1" size={46}>
          <Cpu size={22} color={colors.primaryTeal}/>
        </IconWrapper>
        <View style={{ flex: 1, gap: 2 }}>
          <Typography variant="h2" color={colors.nightSlate}>
            Cápsula RIKUY · {ownerName}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            ESP32-C3 + MAX30102 + MPU-6050 · MAC {deviceMac}
          </Typography>
        </View>
        <BadgePill label="LOPDP Activo" tone="emerald"/>
      </View>

      <View style={styles.idRow}>
        <View style={{ gap: 2 }}>
          <Typography variant="caption" color={colors.mutedText}>
            Identificador Único de Vinculación
          </Typography>
          <Typography variant="display" color={colors.primaryTeal} style={styles.idCode}>
            {uniqueId}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            Vinculada con: {pairedName}
          </Typography>
        </View>

        <Button label={copied ? '¡Copiado!' : 'Copiar ID'} variant={copied ? 'emerald' : 'primary'} fullWidth={false} icon={copied ? <Check size={16} color={colors.white}/> : <Copy size={16} color={colors.white}/>} onPress={handleCopy}/>
      </View>
    </CardSurface>);
};
const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        flexWrap: 'wrap',
    },
    idRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        flexWrap: 'wrap',
    },
    idCode: {
        letterSpacing: 1.2,
    },
});
