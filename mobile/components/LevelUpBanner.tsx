import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CharacterStage } from '../services/apiClient';
import { Colors, Radii, Spacing } from './Theme';

interface LevelUpBannerProps {
  visible: boolean;
  newLevel: number;
  stage: CharacterStage;
  evolved: boolean;
  onDismiss: () => void;
}

export function LevelUpBanner({
  visible,
  newLevel,
  stage,
  evolved,
  onDismiss,
}: LevelUpBannerProps) {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.85);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, scale, opacity]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="sparkles" size={32} color={Colors.lightViolet} />
          </View>

          <Text style={styles.kicker}>LEVEL UP</Text>
          <Text style={styles.levelHeadline}>Level {newLevel} Reached</Text>
          <Text style={styles.bodyText}>
            {evolved
              ? `Your hero evolved into ${stage}! Keep your daily streak alive.`
              : `Your ${stage} grows stronger with every completed day.`}
          </Text>

          <Pressable style={styles.button} onPress={onDismiss}>
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 11, 31, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  kicker: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  levelHeadline: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 6,
  },
  bodyText: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
    marginBottom: Spacing.lg,
  },
  button: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  buttonText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
