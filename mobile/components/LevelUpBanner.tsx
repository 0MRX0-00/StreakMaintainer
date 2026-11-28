import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { PixelHeroSprite } from './PixelHeroSprite';
import { CharacterStage } from '../services/apiClient';
import { useAuth } from '../services/authContext';
import { Colors, Fonts, Radii, Spacing } from './Theme';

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
  const { selectedAvatar } = useAuth();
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
            <PixelHeroSprite gender={selectedAvatar} stage={stage} size={68} />
          </View>

          <Text style={styles.kicker}>LEVEL UP!</Text>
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
    color: Colors.gold,
    fontFamily: Fonts.pixel,
    fontSize: 13,
    letterSpacing: 1.5,
  },
  levelHeadline: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 22,
    marginTop: 6,
  },
  bodyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 10,
    marginBottom: Spacing.lg,
  },
  button: {
    backgroundColor: Colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: Colors.deepViolet,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radii.sm,
  },
  buttonText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
});
