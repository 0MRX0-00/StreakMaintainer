import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing } from './Theme';

interface XpProgressBarProps {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  totalXp: number;
}

export function XpProgressBar({
  level,
  xpIntoLevel,
  xpForNextLevel,
  totalXp,
}: XpProgressBarProps) {
  const ratio = Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel));
  const widthAnim = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: ratio,
      duration: 450,
      useNativeDriver: false,
    }).start();
  }, [ratio, widthAnim]);

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.levelPill}>
          <Text style={styles.levelText}>LEVEL {level}</Text>
        </View>
        <Text style={styles.totalXpText}>{totalXp} Total XP</Text>
      </View>

      <View style={styles.xpRow}>
        <Text style={styles.xpLabel}>
          XP: {xpIntoLevel} / {xpForNextLevel}
        </Text>
        <Text style={styles.xpRemaining}>
          {xpForNextLevel - xpIntoLevel} XP to Level {level + 1}
        </Text>
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.fillWrap, { width: barWidth }]}>
          <LinearGradient
            colors={[Colors.accentPurple, Colors.accentBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fillGradient}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  levelPill: {
    backgroundColor: 'rgba(124, 92, 255, 0.18)',
    borderColor: 'rgba(124, 92, 255, 0.45)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  levelText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  totalXpText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  xpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  xpLabel: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  xpRemaining: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  track: {
    height: 12,
    borderRadius: Radii.full,
    backgroundColor: '#0B0F1E',
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  fillWrap: {
    height: '100%',
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  fillGradient: {
    flex: 1,
  },
});
