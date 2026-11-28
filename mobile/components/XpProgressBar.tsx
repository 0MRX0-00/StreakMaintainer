// XpProgressBar — Habicat-inspired dual bar: XP (violet) + streak (flame)
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing } from './Theme';

interface XpProgressBarProps {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  totalXp: number;
  currentStreak?: number;
  longestStreak?: number;
}

export function XpProgressBar({
  level,
  xpIntoLevel,
  xpForNextLevel,
  totalXp,
  currentStreak = 0,
  longestStreak = 0,
}: XpProgressBarProps) {
  const ratio = Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel));
  const widthAnim = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: ratio,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [ratio, widthAnim]);

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      {/* XP row */}
      <View style={styles.labelRow}>
        <Text style={styles.barLabel}>Experience</Text>
        <Text style={styles.barNums}>
          {xpIntoLevel} / {xpForNextLevel}
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fillWrap, { width: barWidth }]}>
          <LinearGradient
            colors={[Colors.deepViolet, Colors.primary, Colors.lightViolet]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fillGradient}
          />
        </Animated.View>
      </View>

      {/* Streak completion row */}
      <View style={[styles.labelRow, { marginTop: Spacing.sm }]}>
        <Text style={styles.barLabel}>🔥 Streak</Text>
        <Text style={[styles.barNums, { color: Colors.flame }]}>
          {currentStreak} days
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: Colors.flameSoft }]}>
        <View
          style={[
            styles.streakFill,
            {
              width: longestStreak > 0
                ? `${Math.min(100, (currentStreak / longestStreak) * 100)}%`
                : '0%',
            },
          ]}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Lv.{level} · {totalXp} Total XP</Text>
        <Text style={styles.footerText}>Best: {longestStreak}d</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  barLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  barNums: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '800',
  },
  track: {
    height: 10,
    borderRadius: Radii.full,
    backgroundColor: Colors.secondaryBackground,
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
  streakFill: {
    height: '100%',
    borderRadius: Radii.full,
    backgroundColor: Colors.flame,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  footerText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
});
