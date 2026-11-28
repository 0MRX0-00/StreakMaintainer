import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
  const scale = useRef(new Animated.Value(0.75)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.75);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, scale, opacity]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.cardWrap,
            {
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <LinearGradient
            colors={['#1E1B4B', '#141B31']}
            style={styles.card}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="sparkles" size={34} color={Colors.accentGold} />
            </View>

            <Text style={styles.kicker}>LEVEL UP!</Text>
            <Text style={styles.levelHeadline}>Level {newLevel} Reached</Text>
            <Text style={styles.bodyText}>
              {evolved
                ? `Your hero evolved into ${stage}! Keep the daily streak alive.`
                : `Your ${stage} grows stronger with every completed day.`}
            </Text>

            <Pressable style={styles.button} onPress={onDismiss}>
              <Text style={styles.buttonText}>Continue Quest</Text>
            </Pressable>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 15, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 340,
  },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.accentGold,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(251, 191, 36, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  kicker: {
    color: Colors.accentGold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
  },
  levelHeadline: {
    color: Colors.textPrimary,
    fontSize: 26,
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
    backgroundColor: Colors.accentGold,
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  buttonText: {
    color: '#090B14',
    fontSize: 15,
    fontWeight: '800',
  },
});
