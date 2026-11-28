import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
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
  onPressRank?: () => void;
}

const AVATAR_IMAGES = {
  male: require('../assets/avatars/male_3d.jpg'),
  female: require('../assets/avatars/female_3d.jpg'),
};

const STAGE_META: Record<
  CharacterStage,
  {
    subtitle: string;
    badgeBg: string;
    badgeBorder: string;
    accentColor: string;
    rangeLabel: string;
    glowColor: string;
  }
> = {
  Beginner: {
    subtitle: 'Novice Adventurer',
    badgeBg: 'rgba(139, 92, 246, 0.16)',
    badgeBorder: 'rgba(139, 92, 246, 0.45)',
    accentColor: '#C4B5FD',
    rangeLabel: 'LVL 1–4',
    glowColor: 'rgba(139, 92, 246, 0.35)',
  },
  Apprentice: {
    subtitle: 'Arcane Ranger',
    badgeBg: 'rgba(109, 40, 217, 0.25)',
    badgeBorder: 'rgba(196, 181, 253, 0.5)',
    accentColor: '#C4B5FD',
    rangeLabel: 'LVL 5–9',
    glowColor: 'rgba(109, 40, 217, 0.45)',
  },
  Warrior: {
    subtitle: 'Mythic Champion',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    badgeBorder: 'rgba(251, 191, 36, 0.45)',
    accentColor: '#FBBF24',
    rangeLabel: 'LVL 10+',
    glowColor: 'rgba(245, 158, 11, 0.45)',
  },
};

export function RpgCharacter({
  stage,
  level,
  celebrationTrigger = 0,
  avatar,
  onPressRank,
}: RpgCharacterProps) {
  const { selectedAvatar } = useAuth();
  const currentAvatar: AvatarGender = avatar || selectedAvatar || 'male';

  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const meta = STAGE_META[stage];

  useEffect(() => {
    // Smooth 3D floating animation
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -9,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // Subtle aura pulse
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2200,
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
        toValue: 1.15,
        friction: 4,
        tension: 120,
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

  return (
    <View style={styles.container}>
      {/* Stage Badge with CoC-style '!' rank info button */}
      <Pressable
        onPress={onPressRank}
        disabled={!onPressRank}
        style={({ pressed }) => [
          styles.stageBadge,
          { backgroundColor: meta.badgeBg, borderColor: meta.badgeBorder },
          pressed && { opacity: 0.8 },
        ]}
      >
        <Text style={[styles.stageBadgeText, { color: meta.accentColor }]}>
          {stage.toUpperCase()} • {meta.rangeLabel}
        </Text>
        <View style={[styles.infoExclamation, { backgroundColor: meta.accentColor }]}>
          <Text style={styles.infoExclamationText}>!</Text>
        </View>
      </Pressable>

      {/* 3D Character Avatar Container with Float & Pulse */}
      <Animated.View
        style={[
          styles.avatarWrap,
          {
            transform: [{ translateY: floatAnim }, { scale: scaleAnim }],
          },
        ]}
      >
        {/* Pulsing Outer 3D Aura Ring */}
        <Animated.View
          style={[
            styles.auraRing,
            {
              backgroundColor: meta.glowColor,
              borderColor: meta.accentColor,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        {/* 3D Circular Pedestal / Frame */}
        <View
          style={[
            styles.imageContainer,
            {
              borderColor: meta.accentColor,
            },
          ]}
        >
          <Image
            source={AVATAR_IMAGES[currentAvatar]}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        </View>

        {/* Floating 3D Base Shadow */}
        <View style={styles.shadowBase} />
      </Animated.View>

      {/* Titles */}
      <Text style={styles.titleText}>{meta.subtitle}</Text>
      <Text style={styles.levelSub}>Hero Level {level}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  stageBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  infoExclamation: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoExclamationText: {
    color: '#100B1F',
    fontSize: 10,
    fontWeight: '900',
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
    width: 170,
    height: 170,
  },
  auraRing: {
    position: 'absolute',
    width: 154,
    height: 154,
    borderRadius: 77,
    borderWidth: 1.5,
    opacity: 0.65,
  },
  imageContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    overflow: 'hidden',
    borderWidth: 3,
    backgroundColor: '#1A1230',
    elevation: 12,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  shadowBase: {
    position: 'absolute',
    bottom: -10,
    width: 110,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  titleText: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 10,
    letterSpacing: 0.3,
  },
  levelSub: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    fontWeight: '500',
  },
});
