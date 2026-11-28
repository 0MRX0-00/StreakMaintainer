// HabicatHeroCard — Horizontal pixel RPG card: hero sprite left + Experience & Completion bars right
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { CharacterStage } from '../services/apiClient';
import { useAuth } from '../services/authContext';
import { EquippedGear } from '../services/inventoryService';
import { AvatarGender } from '../services/tokenStorage';
import { PixelHeroSprite } from './PixelHeroSprite';
import { Colors, Fonts, Radii } from './Theme';

interface HabicatHeroCardProps {
  stage: CharacterStage;
  xpIntoLevel: number;
  xpForNextLevel: number;
  doneCount: number;
  totalCount: number;
  avatar?: AvatarGender;
  celebrationTrigger?: number;
  equipped?: EquippedGear | null;
}

export function HabicatHeroCard({
  stage,
  xpIntoLevel,
  xpForNextLevel,
  doneCount,
  totalCount,
  avatar,
  celebrationTrigger = 0,
  equipped,
}: HabicatHeroCardProps) {
  const { selectedAvatar } = useAuth();
  const gender: AvatarGender = avatar || selectedAvatar || 'male';

  const xpRatio = xpForNextLevel > 0 ? Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel)) : 0;
  const compRatio = totalCount > 0 ? Math.min(1, Math.max(0, doneCount / totalCount)) : 0;

  const xpAnim = useRef(new Animated.Value(xpRatio)).current;
  const compAnim = useRef(new Animated.Value(compRatio)).current;

  useEffect(() => {
    Animated.timing(xpAnim, {
      toValue: xpRatio,
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [xpRatio, xpAnim]);

  useEffect(() => {
    Animated.timing(compAnim, {
      toValue: compRatio,
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [compRatio, compAnim]);

  const xpWidth = xpAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  const compWidth = compAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.card}>
      {/* Left: Pixel Hero Sprite */}
      <View style={styles.spriteBox}>
        <PixelHeroSprite
          gender={gender}
          stage={stage}
          size={72}
          celebrationTrigger={celebrationTrigger}
          equipped={equipped}
        />
      </View>

      {/* Right: Experience & Completion crisp pixel bars */}
      <View style={styles.barsCol}>
        <View style={styles.barGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.barLabel}>Experience</Text>
            <Text style={styles.barCount}>
              {xpIntoLevel} / {xpForNextLevel}
            </Text>
          </View>
          <View style={styles.track}>
            <Animated.View style={[styles.xpFill, { width: xpWidth }]} />
          </View>
        </View>

        <View style={styles.barGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.barLabel}>Completion</Text>
            <Text style={styles.barCount}>
              {doneCount} / {totalCount}
            </Text>
          </View>
          <View style={styles.track}>
            <Animated.View style={[styles.compFill, { width: compWidth }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 14,
  },
  spriteBox: {
    width: 74,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barsCol: {
    flex: 1,
    gap: 12,
  },
  barGroup: {
    gap: 5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barLabel: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  barCount: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  track: {
    height: 11,
    borderRadius: 3,
    backgroundColor: Colors.trackBg,
    borderWidth: 1.5,
    borderColor: Colors.trackBorder,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: Colors.gold,
  },
  compFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
});
