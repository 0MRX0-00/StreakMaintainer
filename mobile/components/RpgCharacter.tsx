import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { CharacterStage } from '../services/apiClient';
import { Colors, Radii, Spacing } from './Theme';

interface RpgCharacterProps {
  stage: CharacterStage;
  level: number;
  celebrationTrigger?: number;
}

const STAGE_META: Record<
  CharacterStage,
  {
    subtitle: string;
    badgeBg: string;
    badgeBorder: string;
    accentColor: string;
    rangeLabel: string;
  }
> = {
  Beginner: {
    subtitle: 'Novice Adventurer',
    badgeBg: 'rgba(139, 92, 246, 0.16)',
    badgeBorder: 'rgba(139, 92, 246, 0.45)',
    accentColor: '#C4B5FD',
    rangeLabel: 'LVL 1–4',
  },
  Apprentice: {
    subtitle: 'Arcane Ranger',
    badgeBg: 'rgba(109, 40, 217, 0.25)',
    badgeBorder: 'rgba(196, 181, 253, 0.5)',
    accentColor: '#C4B5FD',
    rangeLabel: 'LVL 5–9',
  },
  Warrior: {
    subtitle: 'Mythic Champion',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    badgeBorder: 'rgba(251, 191, 36, 0.45)',
    accentColor: '#FBBF24',
    rangeLabel: 'LVL 10+',
  },
};

function CharacterArtwork({ stage }: { stage: CharacterStage }) {
  if (stage === 'Beginner') {
    return (
      <Svg width={140} height={140} viewBox="0 0 140 140">
        <Defs>
          <SvgGradient id="begAura" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#0F1426" stopOpacity="0" />
          </SvgGradient>
        </Defs>
        <Circle cx="70" cy="70" r="56" fill="url(#begAura)" />
        <Ellipse cx="70" cy="122" rx="34" ry="8" fill="rgba(0,0,0,0.4)" />

        {/* Wooden staff */}
        <Rect x="100" y="34" width="6" height="82" rx="3" fill="#8B5A2B" />
        <Circle cx="103" cy="30" r="8" fill="#38BDF8" opacity="0.85" />
        <Circle cx="103" cy="30" r="4" fill="#E0F2FE" />

        {/* Cloak & tunic */}
        <Path d="M44 68 L96 68 L104 114 L36 114 Z" fill="#1E3A5F" />
        <Path d="M52 68 L88 68 L90 112 L50 112 Z" fill="#2563EB" />
        <Rect x="50" y="90" width="40" height="7" rx="2" fill="#92400E" />
        <Rect x="66" y="89" width="8" height="9" rx="2" fill="#FBBF24" />

        {/* Hood & head */}
        <Circle cx="70" cy="48" r="22" fill="#1E293B" />
        <Circle cx="70" cy="50" r="16" fill="#FCD5B5" />
        {/* Eyes */}
        <Circle cx="64" cy="49" r="2.4" fill="#0F172A" />
        <Circle cx="76" cy="49" r="2.4" fill="#0F172A" />
        {/* Hood peak */}
        <Path d="M48 48 Q70 20 92 48 Q70 36 48 48 Z" fill="#0EA5E9" />

        {/* Wooden shield */}
        <Circle cx="42" cy="88" r="15" fill="#78350F" stroke="#D97706" strokeWidth="3" />
        <Circle cx="42" cy="88" r="5" fill="#FBBF24" />
      </Svg>
    );
  }

  if (stage === 'Apprentice') {
    return (
      <Svg width={140} height={140} viewBox="0 0 140 140">
        <Defs>
          <SvgGradient id="appAura" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#7C5CFF" stopOpacity="0.35" />
            <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.05" />
          </SvgGradient>
        </Defs>
        <Circle cx="70" cy="70" r="58" fill="url(#appAura)" />
        <Circle
          cx="70"
          cy="70"
          r="52"
          stroke="#7C5CFF"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          fill="none"
          opacity="0.6"
        />
        <Ellipse cx="70" cy="122" rx="36" ry="8" fill="rgba(0,0,0,0.45)" />

        {/* Arcane Blade */}
        <Polygon points="106,22 112,38 109,86 103,86 100,38" fill="#38BDF8" />
        <Rect x="97" y="84" width="18" height="5" rx="2" fill="#A78BFA" />
        <Rect x="103" y="89" width="6" height="14" rx="2" fill="#4C1D95" />

        {/* Flowing mantle */}
        <Path d="M38 66 L102 66 L112 116 L28 116 Z" fill="#312E81" />
        <Path d="M50 66 L90 66 L94 112 L46 112 Z" fill="#4F46E5" />

        {/* Silver armor chest & pauldrons */}
        <Ellipse cx="45" cy="69" rx="11" ry="8" fill="#94A3B8" />
        <Ellipse cx="95" cy="69" rx="11" ry="8" fill="#94A3B8" />
        <Path d="M54 66 L86 66 L82 94 L58 94 Z" fill="#CBD5E1" />
        <Polygon points="70,71 76,80 70,89 64,80" fill="#7C5CFF" />

        {/* Head & Arcane Circlet */}
        <Circle cx="70" cy="46" r="17" fill="#FCD5B5" />
        <Path d="M52 44 Q70 26 88 44 L86 35 Q70 22 54 35 Z" fill="#4338CA" />
        <Rect x="53" y="38" width="34" height="5" rx="2" fill="#C4B5FD" />
        <Circle cx="70" cy="40" r="3.5" fill="#38BDF8" />
        <Circle cx="64" cy="48" r="2.5" fill="#1E1B4B" />
        <Circle cx="76" cy="48" r="2.5" fill="#1E1B4B" />
      </Svg>
    );
  }

  // Warrior (Level 10+)
  return (
    <Svg width={140} height={140} viewBox="0 0 140 140">
      <Defs>
        <SvgGradient id="warAura" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FBBF24" stopOpacity="0.4" />
          <Stop offset="100%" stopColor="#EF4444" stopOpacity="0.06" />
        </SvgGradient>
      </Defs>
      <Circle cx="70" cy="70" r="60" fill="url(#warAura)" />
      <Circle
        cx="70"
        cy="70"
        r="54"
        stroke="#FBBF24"
        strokeWidth="2"
        fill="none"
        opacity="0.45"
      />
      <Ellipse cx="70" cy="123" rx="38" ry="8" fill="rgba(0,0,0,0.5)" />

      {/* Crimson Cape */}
      <Path d="M32 66 L108 66 L118 118 L22 118 Z" fill="#7F1D1D" />

      {/* Blazing Greatsword */}
      <Polygon points="110,14 118,32 114,88 106,88 102,32" fill="#FDE68A" />
      <Polygon points="110,20 113,34 111,84 109,84 107,34" fill="#F59E0B" />
      <Rect x="98" y="86" width="24" height="6" rx="3" fill="#FBBF24" />
      <Rect x="107" y="92" width="6" height="16" rx="2" fill="#451A03" />

      {/* Golden Armor & Pauldrons */}
      <Path d="M48 66 L92 66 L96 114 L44 114 Z" fill="#B91C1C" />
      <Path d="M52 66 L88 66 L84 96 L56 96 Z" fill="#D97706" />
      <Polygon points="70,70 79,80 70,91 61,80" fill="#FEF08A" />
      <Path d="M33 67 Q44 54 56 68 L50 78 L34 74 Z" fill="#FBBF24" />
      <Path d="M107 67 Q96 54 84 68 L90 78 L106 74 Z" fill="#FBBF24" />

      {/* Horned Champion Helm */}
      <Path d="M52 36 Q40 24 44 16 Q50 26 57 32 Z" fill="#FDE047" />
      <Path d="M88 36 Q100 24 96 16 Q90 26 83 32 Z" fill="#FDE047" />
      <Circle cx="70" cy="46" r="18" fill="#F59E0B" />
      <Rect x="57" y="42" width="26" height="10" rx="4" fill="#1E293B" />
      <Circle cx="64" cy="47" r="2.6" fill="#38BDF8" />
      <Circle cx="76" cy="47" r="2.6" fill="#38BDF8" />
      <Polygon points="70,22 75,34 65,34" fill="#EF4444" />
    </Svg>
  );
}

export function RpgCharacter({
  stage,
  level,
  celebrationTrigger = 0,
}: RpgCharacterProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const meta = STAGE_META[stage];

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -7,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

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
      <View
        style={[
          styles.stageBadge,
          { backgroundColor: meta.badgeBg, borderColor: meta.badgeBorder },
        ]}
      >
        <Text style={[styles.stageBadgeText, { color: meta.accentColor }]}>
          {stage.toUpperCase()} • {meta.rangeLabel}
        </Text>
      </View>

      <Animated.View
        style={[
          styles.avatarWrap,
          {
            transform: [{ translateY: floatAnim }, { scale: scaleAnim }],
          },
        ]}
      >
        <CharacterArtwork stage={stage} />
      </Animated.View>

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
    paddingHorizontal: 12,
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
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  titleText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  levelSub: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
