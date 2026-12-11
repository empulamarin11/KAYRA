import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
const KEYS = [
    ['C', '±', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
];
/**
 * Discreet camouflaged functional calculator.
 * Holding '=' for 3 seconds safely returns to KAYRA Ruta screen.
 * Typing '911' + '=' silently triggers an emergency request without visual alarm.
 */
export const StealthCalculatorOverlay = ({ visible, onExitStealth, onSilentSos, }) => {
    const [display, setDisplay] = useState('0');
    const [stored, setStored] = useState(null);
    const [op, setOp] = useState(null);
    const [holdProgress, setHoldProgress] = useState(0);
    const holdInterval = useRef(null);
    const handleKeyPress = (key) => {
        if (key === 'C') {
            setDisplay('0');
            setStored(null);
            setOp(null);
            return;
        }
        if (key === '±') {
            setDisplay((d) => (d.startsWith('-') ? d.slice(1) : d === '0' ? '0' : `-${d}`));
            return;
        }
        if (key === '%') {
            setDisplay((d) => String(Number(d) / 100));
            return;
        }
        if (['÷', '×', '-', '+'].includes(key)) {
            setStored(Number(display));
            setOp(key);
            setDisplay('0');
            return;
        }
        if (key === '=') {
            if (display === '911') {
                onSilentSos();
                setDisplay('0');
                return;
            }
            if (stored !== null && op) {
                const current = Number(display);
                let result = current;
                if (op === '+')
                    result = stored + current;
                if (op === '-')
                    result = stored - current;
                if (op === '×')
                    result = stored * current;
                if (op === '÷')
                    result = current === 0 ? 0 : stored / current;
                setDisplay(String(Number(result.toFixed(4))));
                setStored(null);
                setOp(null);
            }
            return;
        }
        if (key === '.' && display.includes('.'))
            return;
        setDisplay((d) => (d === '0' && key !== '.' ? key : `${d}${key}`));
    };
    const startHoldEquals = () => {
        setHoldProgress(1);
        const start = Date.now();
        holdInterval.current = setInterval(() => {
            const elapsed = Date.now() - start;
            const pct = Math.min(100, Math.round((elapsed / 3000) * 100));
            setHoldProgress(pct);
            if (elapsed >= 3000) {
                stopHoldEquals();
                onExitStealth();
            }
        }, 100);
    };
    const stopHoldEquals = () => {
        if (holdInterval.current) {
            clearInterval(holdInterval.current);
            holdInterval.current = null;
        }
        setHoldProgress(0);
    };
    return (<Modal visible={visible} animationType="fade">
      <View style={styles.screen}>
        <View style={styles.calcWrap}>
          <View style={styles.displayBox}>
            <Typography variant="micro" color="#475569" align="right">
              {holdProgress > 0
            ? `Volviendo a KAYRA... ${holdProgress}%`
            : 'Calculadora Estándar'}
            </Typography>
            <Typography variant="display" color={colors.white} align="right" style={styles.digits}>
              {display}
            </Typography>
          </View>

          <View style={styles.keypad}>
            {KEYS.map((row, rIdx) => (<View key={`row-${rIdx}`} style={styles.row}>
                {row.map((key) => {
                const isEquals = key === '=';
                const isOperator = ['÷', '×', '-', '+', '='].includes(key);
                return (<Pressable key={key} onPress={() => handleKeyPress(key)} onPressIn={isEquals ? startHoldEquals : undefined} onPressOut={isEquals ? stopHoldEquals : undefined} style={({ pressed }) => [
                        styles.key,
                        key === '0' && { flex: 2.15 },
                        isOperator && { backgroundColor: '#F59E0B' },
                        ['C', '±', '%'].includes(key) && { backgroundColor: '#475569' },
                        pressed && { opacity: 0.78 },
                    ]}>
                      <Typography variant="h2" color={isOperator ? colors.nightSlate : colors.white}>
                        {key}
                      </Typography>
                    </Pressable>);
            })}
              </View>))}
          </View>

          <Typography variant="micro" color="#64748B" align="center">
            Mantén pulsado &quot;=&quot; durante 3 segundos para regresar a Ruta.
          </Typography>
        </View>
      </View>
    </Modal>);
};
const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#0F172A',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    calcWrap: {
        width: '100%',
        maxWidth: 380,
        gap: spacing.md,
    },
    displayBox: {
        backgroundColor: '#1E293B',
        borderRadius: radii.card,
        padding: spacing.lg,
        gap: 8,
    },
    digits: {
        fontSize: 42,
        lineHeight: 48,
    },
    keypad: {
        gap: spacing.sm,
    },
    row: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    key: {
        flex: 1,
        height: 64,
        borderRadius: radii.card,
        backgroundColor: '#334155',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
