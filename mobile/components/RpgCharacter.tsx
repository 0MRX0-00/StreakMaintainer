// RpgCharacter — pixel-art RPG hero panel (Habicat-inspired layout)
// Shows portrait, aura, stat badges, and hero title
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CharacterStage } from '../services/apiClient';
import { useAuth } from '../services/authContext';
import { AvatarGender } from '../services/tokenStorage';
import { Colors, Radii, Spacing } from './Theme';

interface RpgCharacterProps {
  stage: CharacterStage;
  level: number;
  celebrationTrigger?: number;
  avatar?: AvatarGender;
  currentStreak?: number;
  totalXp?: number;
}

const AVATAR_IMAGES = {
  male: require('../assets/avatars/male_3d.jpg'),
  female: require('../assets/avatars/female_3d.jpg'),
};

const STAGE_META: Record<
  CharacterStage,
  {
    title: string;
    subtitle: string;
    tier: string;
    tierColor: string;
    glowColor: string;
    borderColor: string;
    strStat: number;
    intStat: number;
    agiStat: number;
  }
> = {
  Beginner: {
    title: 'Novice Adventurer',
    subtitle: 'Starting your quest',
    tier: 'Lv 1–4',
    tierColor: '#C4B5FD',
    glowColor: 'rgba(139,92,246,0.25)',
    borderColor: '#7C3AED',
    strStat: 10,
    intStat: 10,
    agiStat: 10,
  },
  Apprentice: {
    title: 'Arcane Ranger',
    subtitle: 'Growing in power',
    tier: 'Lv 5–9',
    tierColor: '#A78BFA',
    glowColor: 'rgba(109,40,217,0.35)',
    borderColor: '#6D28D9',
    strStat: 55,
    intStat: 70,
    agiStat: 45,
  },
  Warrior: {
    title: 'Mythic Champion',
    subtitle: 'Legend of the realm',
    tier: 'Lv 10+',
    tierColor: '#FCD34D',
    glowColor: 'rgba(245,158,11,0.3)',
    borderColor: '#F59E0B',
    strStat: 201,
    intStat: 130,
    agiStat: 95,
  },
};

export function RpgCharacter({
  stage,
  level,
  celebrationTrigger = 0,
  avatar,
  currentStreak = 0,
  totalXp = 0,
}: RpgCharacterProps) {
  const { selectedAvatar } = useAuth();
  const currentAvatar: AvatarGender = avatar || selectedAvatar || 'male';
  const meta = STAGE_META[stage];

  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.85)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -7,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    pulseLoop.start();
    return () => {
      floatLoop.stop();
      pulseLoop.stop();
    };
  }, [floatAnim, pulseAnim]);

  useEffect(() => {
    if (celebrationTrigger <= 0) return;
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1.12,
        friction: 4,
        tension: 130,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [celebrationTrigger, scaleAnim]);

  // Scale stat values based on level
  const scaledStr = Math.round(meta.strStat + level * 8);
  const scaledInt = Math.round(meta.intStat + level * 5);
  const scaledAgi = Math.round(meta.agiStat + level * 3);

  return (
    <View style={styles.container}>
      {/* Stat row — STR / INT / AGI like Habicat */}
      <View style={styles.statRow}>
        <View style={[styles.statBadge, { borderColor: '#F87171' + '66' }]}>
          <Text style={styles.statEmoji}>⚔️</Text>
          <Text style={[styles.statNum, { color: '#F87171' }]}>{scaledStr}</Text>
          <Text style={styles.statKey}>STR</Text>
        </View>
        <View style={[styles.statBadge, { borderColor: Colors.lightViolet + '66' }]}>
          <Text style={styles.statEmoji}>🔮</Text>
          <Text style={[styles.statNum, { color: Colors.lightViolet }]}>{scaledInt}</Text>
          <Text style={styles.statKey}>INT</Text>
        </View>
        <View style={[styles.statBadge, { borderColor: Colors.success + '66' }]}>
          <Text style={styles.statEmoji}>⚡</Text>
          <Text style={[styles.statNum, { color: Colors.success }]}>{scaledAgi}</Text>
          <Text style={styles.statKey}>AGI</Text>
        </View>
      </View>

      {/* Character portrait with floating + aura */}
      <View style={styles.portraitArea}>
        {/* Outer glow ring */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              backgroundColor: meta.glowColor,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        {/* Inner glow ring */}
        <Animated.View
          style={[
            styles.innerGlowRing,
            {
              borderColor: meta.borderColor,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        {/* Floating avatar */}
        <Animated.View
          style={[
            styles.avatarWrap,
            {
              transform: [{ translateY: floatAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          <View style={[styles.imageFrame, { borderColor: meta.borderColor }]}>
            <Image
              source={AVATAR_IMAGES[currentAvatar]}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          </View>
        </Animated.View>

        {/* Level badge floating on portrait */}
        <View style={[styles.levelBadge, { backgroundColor: meta.borderColor }]}>
          <Text style={styles.levelBadgeText}>Lv.{level}</Text>
        </View>
      </View>

      {/* Hero title */}
      <Text style={[styles.heroTitle, { color: meta.tierColor }]}>{meta.title}</Text>
      <Text style={styles.heroSub}>{meta.subtitle}</Text>

      {/* Mini stat chips */}
      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>🔥 {currentStreak}d streak</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>✨ {totalXp} XP</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>🏅 {meta.tier}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },

  // Stat badges row
  statRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  statBadge: {
    flex: 1,
    backgroundColor: Colors.statBg,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  statEmoji: { fontSize: 14 },
  statNum: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  statKey: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },

  // Portrait
  portraitArea: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.sm,
  },
  glowRing: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  innerGlowRing: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 2,
    opacity: 0.6,
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFrame: {
    width: 136,
    height: 136,
    borderRadius: 68,
    overflow: 'hidden',
    borderWidth: 3,
    backgroundColor: Colors.secondaryBackground,
    elevation: 16,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
  },
  avatarImage: {
    width: '100%',
    height: '160%',
    top: '-10%',
  },
  levelBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    elevation: 8,
  },
  levelBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Hero labels
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginTop: 4,
  },
  heroSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    marginBottom: Spacing.sm,
  },

  // Chip row
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 2,
  },
  chip: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
});
