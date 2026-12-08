import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, spacing } from '@/infrastructure/theme/tokens';

interface AuthOnboardingTemplateProps {
  children: React.ReactNode;
}

export const AuthOnboardingTemplate: React.FC<AuthOnboardingTemplateProps> = ({
  children,
}) => {
  const { width } = useWindowDimensions();
  const format = getViewportFormat(width);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            format !== '9:16' && styles.wideCenter,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.cardContainer,
              format === '16:9' && { maxWidth: 580 },
              format === '1:1' && { maxWidth: 520 },
            ]}
          >
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvasBg,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  wideCenter: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  cardContainer: {
    width: '100%',
    gap: spacing.lg,
  },
});
