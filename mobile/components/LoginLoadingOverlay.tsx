/**
 * LoginLoadingOverlay – Premium RPG-style loading screen for StreakUp.
 *
 * Uses only React Native Animated (no external animation libs).
 * Renders as a Modal so it always sits above the keyboard / nav stack.
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { Colors } from './Theme';

// ─────────────────────────── Types ───────────────────────────────────────────

export type LoadingState = 'initial' | 'authenticating' | 'loading';

interface Props {
  visible: boolean;
  state: LoadingState;
}

// ─────────────────────────── Constants ───────────────────────────────────────

const MESSAGES: Record<LoadingState, string> = {
  initial: 'Preparing your adventure...',
  authenticating: 'Verifying your credentials...',
  loading: 'Loading your progress...',
};

const AURA_VIOLET = 'rgba(139, 92, 246, 0.22)';
const AURA_RING = 'rgba(139, 92, 246, 0.55)';
const PARTICLE_COLORS = [
  'rgba(139, 92, 246, 0.9)',
  'rgba(196, 181, 253, 0.8)',
  'rgba(109, 40, 217, 0.9)',
  'rgba(167, 139, 250, 0.7)',
  'rgba(245, 158, 11, 0.6)',
];

// ─────────────────────────── Particle ────────────────────────────────────────

interface ParticleSpec {
  x: number; // 0-1 relative to container width
  y: number; // 0-1 relative to container height
  size: number;
  delay: number;
  color: string;
}

const PARTICLES: ParticleSpec[] = [
  { x: 0.18, y: 0.28, size: 5, delay: 0, color: PARTICLE_COLORS[0] },
  { x: 0.82, y: 0.32, size: 4, delay: 400, color: PARTICLE_COLORS[1] },
  { x: 0.12, y: 0.55, size: 3, delay: 800, color: PARTICLE_COLORS[2] },
  { x: 0.88, y: 0.58, size: 4, delay: 200, color: PARTICLE_COLORS[3] },
  { x: 0.25, y: 0.72, size: 3, delay: 600, color: PARTICLE_COLORS[4] },
  { x: 0.75, y: 0.70, size: 5, delay: 1000, color: PARTICLE_COLORS[0] },
  { x: 0.50, y: 0.20, size: 3, delay: 300, color: PARTICLE_COLORS[1] },
  { x: 0.42, y: 0.78, size: 4, delay: 700, color: PARTICLE_COLORS[2] },
];

function Particle({ spec, containerW, containerH }: { spec: ParticleSpec; containerW: number; containerH: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -18,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity, translateY, spec.delay]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spec.x * containerW - spec.size / 2,
        top: spec.y * containerH - spec.size / 2,
        width: spec.size,
        height: spec.size,
        borderRadius: spec.size / 2,
        backgroundColor: spec.color,
        opacity,
        transform: [{ translateY }],
      }}
    />
  );
}

// ─────────────────────────── Character SVG (Beginner) ─────────────────────────
// Standalone inline — doesn't need stage prop since we don't know user stage at login.
// Use the Apprentice artwork which is visually nicest at this size.

function LoginCharacterArtwork() {
  return (
    <Svg width={160} height={160} viewBox="0 0 140 140">
      <Defs>
        <SvgGradient id="ldrAura" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#7C5CFF" stopOpacity="0.4" />
          <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
        </SvgGradient>
      </Defs>
      <Circle cx="70" cy="70" r="58" fill="url(#ldrAura)" />
      <Circle cx="70" cy="70" r="52" stroke="#7C5CFF" strokeWidth="1.5" strokeDasharray="6 6" fill="none" opacity="0.5" />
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

// ─────────────────────────── Aura Rings ──────────────────────────────────────

function AuraRings() {
  const scale1 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0.6)).current;
  const scale2 = useRef(new Animated.Value(1)).current;
  const opacity2 = useRef(new Animated.Value(0.3)).current;
  const scale3 = useRef(new Animated.Value(1)).current;
  const opacity3 = useRef(new Animated.Value(0.15)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulsing rings — staggered durations for organic feel
    const makeRingPulse = (scale: Animated.Value, opacity: Animated.Value, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scale, { toValue: 1.08, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.9, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.3, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
        ])
      );

    const r1 = makeRingPulse(scale1, opacity1, 1800);
    const r2 = makeRingPulse(scale2, opacity2, 2200);
    const r3 = makeRingPulse(scale3, opacity3, 2800);

    // Slow rotation on outer ring
    const rot = Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    r1.start(); r2.start(); r3.start(); rot.start();
    return () => { r1.stop(); r2.stop(); r3.stop(); rot.stop(); };
  }, [scale1, opacity1, scale2, opacity2, scale3, opacity3, rotate]);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={styles.auraContainer}>
      {/* Outermost — slow rotating dashed ring */}
      <Animated.View style={[styles.auraRing, styles.auraRingOuter, { transform: [{ scale: scale3 }, { rotate: spin }], opacity: opacity3 }]} />
      {/* Middle ring */}
      <Animated.View style={[styles.auraRing, styles.auraRingMid, { transform: [{ scale: scale2 }], opacity: opacity2 }]} />
      {/* Inner glow */}
      <Animated.View style={[styles.auraRing, styles.auraRingInner, { transform: [{ scale: scale1 }], opacity: opacity1 }]} />
    </View>
  );
}

// ─────────────────────────── Orb Dots Progress ───────────────────────────────

function OrbDots() {
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = anims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 220),
          Animated.timing(anim, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.delay((2 - i) * 220),
        ])
      )
    );
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [anims]);

  return (
    <View style={styles.orbRow}>
      {anims.map((anim, i) => {
        const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.3] });
        const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
        return (
          <Animated.View
            key={i}
            style={[styles.orbDot, { transform: [{ scale }], opacity }]}
          />
        );
      })}
    </View>
  );
}

// ─────────────────────────── Shimmer Progress Bar ────────────────────────────

function ShimmerBar({ state }: { state: LoadingState }) {
  const shimmerX = useRef(new Animated.Value(-1)).current;
  const fillAnim = useRef(new Animated.Value(0.3)).current;

  const targetFill = state === 'initial' ? 0.3 : state === 'authenticating' ? 0.65 : 0.92;

  useEffect(() => {
    // Advance fill
    Animated.timing(fillAnim, {
      toValue: targetFill,
      duration: 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [state, targetFill, fillAnim]);

  useEffect(() => {
    // Shimmer sweep — repeating
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerX, { toValue: 2, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(shimmerX, { toValue: -1, duration: 0, useNativeDriver: true }),
        Animated.delay(600),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shimmerX]);

  return (
    <View style={styles.barTrack}>
      <Animated.View
        style={[
          styles.barFill,
          {
            width: fillAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.barShimmer,
            {
              transform: [
                {
                  translateX: shimmerX.interpolate({
                    inputRange: [-1, 2],
                    outputRange: [-80, 300],
                  }),
                },
              ],
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

// ─────────────────────────── Message Fade ────────────────────────────────────

function FadingMessage({ state }: { state: LoadingState }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const prevState = useRef(state);

  useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;

    Animated.sequence([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [state, opacity]);

  return (
    <Animated.Text style={[styles.loadingMessage, { opacity }]}>
      {MESSAGES[state]}
    </Animated.Text>
  );
}

// ─────────────────────────── Main Overlay ────────────────────────────────────

export function LoginLoadingOverlay({ visible, state }: Props) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const entryAnim = useRef(new Animated.Value(0)).current;
  const [containerSize, setContainerSize] = React.useState({ w: 400, h: 800 });

  // Character float
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -10,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Entry fade-in when visible
  useEffect(() => {
    if (visible) {
      entryAnim.setValue(0);
      Animated.timing(entryAnim, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, entryAnim]);

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="none"
      statusBarTranslucent
    >
      <Animated.View
        style={[styles.root, { opacity: entryAnim }]}
        onLayout={e => {
          const { width, height } = e.nativeEvent.layout;
          setContainerSize({ w: width, h: height });
        }}
      >
        {/* Ambient particles */}
        {PARTICLES.map((p, i) => (
          <Particle key={i} spec={p} containerW={containerSize.w} containerH={containerSize.h} />
        ))}

        {/* Top brand mark */}
        <View style={styles.brandMark}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandFlame}>⚔</Text>
          </View>
          <Text style={styles.brandText}>StreakUp</Text>
        </View>

        {/* Character + aura */}
        <View style={styles.characterSection}>
          <AuraRings />
          <Animated.View
            style={[
              styles.characterWrap,
              { transform: [{ translateY: floatAnim }] },
            ]}
          >
            <LoginCharacterArtwork />
          </Animated.View>
        </View>

        {/* Loading text */}
        <View style={styles.textSection}>
          <Text style={styles.enteringText}>Entering Your World</Text>
          <FadingMessage state={state} />
        </View>

        {/* Progress */}
        <View style={styles.progressSection}>
          <ShimmerBar state={state} />
          <OrbDots />
        </View>

        {/* Bottom decorative rune row */}
        <View style={styles.runeRow}>
          {['✦', '◆', '✦'].map((r, i) => (
            <Text key={i} style={styles.rune}>{r}</Text>
          ))}
        </View>
      </Animated.View>
    </Modal>
  );
}

// ─────────────────────────── Styles ──────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },

  // Brand
  brandMark: {
    position: 'absolute',
    top: 56,
    alignItems: 'center',
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  brandFlame: {
    fontSize: 20,
  },
  brandText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Character
  characterSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 36,
  },
  characterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Aura
  auraContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  auraRing: {
    position: 'absolute',
    borderRadius: 999,
  },
  auraRingInner: {
    width: 170,
    height: 170,
    backgroundColor: AURA_VIOLET,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 28,
    elevation: 10,
  },
  auraRingMid: {
    width: 220,
    height: 220,
    borderWidth: 1.5,
    borderColor: AURA_RING,
    backgroundColor: 'transparent',
  },
  auraRingOuter: {
    width: 272,
    height: 272,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },

  // Text
  textSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  enteringText: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  loadingMessage: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.3,
  },

  // Progress bar
  progressSection: {
    width: '100%',
    alignItems: 'center',
    gap: 20,
  },
  barTrack: {
    width: '80%',
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.cardBackground,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primary,
    overflow: 'hidden',
  },
  barShimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 80,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 3,
    transform: [{ skewX: '-20deg' }],
  },

  // Orb dots
  orbRow: {
    flexDirection: 'row',
    gap: 10,
  },
  orbDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
  },

  // Runes
  runeRow: {
    position: 'absolute',
    bottom: 48,
    flexDirection: 'row',
    gap: 16,
  },
  rune: {
    color: Colors.border,
    fontSize: 12,
  },
});
