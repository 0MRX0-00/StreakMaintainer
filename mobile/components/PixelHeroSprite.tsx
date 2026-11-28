// PixelHeroSprite — Original 16-bit style RPG hero sprites inspired by user's Male & Female characters
// Scales cleanly across Beginner -> Apprentice -> Warrior with idle float & celebration hop
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { CharacterStage } from '../services/apiClient';
import { AvatarGender } from '../services/tokenStorage';

interface PixelHeroSpriteProps {
  gender: AvatarGender;
  stage: CharacterStage;
  size?: number;
  celebrationTrigger?: number;
}

export function PixelHeroSprite({
  gender,
  stage,
  size = 76,
  celebrationTrigger = 0,
}: PixelHeroSpriteProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -4,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1300,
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
        toValue: 1.18,
        friction: 4,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [celebrationTrigger, scaleAnim]);

  const isApprentice = stage === 'Apprentice' || stage === 'Warrior';
  const isWarrior = stage === 'Warrior';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ translateY: floatAnim }, { scale: scaleAnim }] }}>
        <Svg width={size} height={size} viewBox="0 0 24 26">
          {/* Ground shadow */}
          <Rect x="6" y="23" width="12" height="2" fill="rgba(0,0,0,0.4)" />

          {/* Warrior aura / cape */}
          {isWarrior && (
            <>
              <Rect x="5" y="10" width="2" height="10" fill="#7C3AED" />
              <Rect x="17" y="10" width="2" height="10" fill="#7C3AED" />
              <Rect x="4" y="14" width="1" height="5" fill="#A78BFA" />
              <Rect x="19" y="14" width="1" height="5" fill="#A78BFA" />
            </>
          )}

          {gender === 'male' ? (
            <>
              {/* Spiky black anime hair */}
              <Rect x="7" y="2" width="10" height="3" fill="#181824" />
              <Rect x="6" y="3" width="2" height="3" fill="#181824" />
              <Rect x="16" y="3" width="2" height="3" fill="#181824" />
              <Rect x="9" y="1" width="2" height="2" fill="#27273A" />
              <Rect x="13" y="1" width="2" height="2" fill="#27273A" />
              {/* Warrior golden headband */}
              {isWarrior && <Rect x="7" y="4" width="10" height="1" fill="#F5C542" />}

              {/* Face */}
              <Rect x="7" y="5" width="10" height="6" fill="#FCD5B5" />
              <Rect x="8" y="10" width="8" height="1" fill="#E8B892" />
              {/* Blue anime eyes */}
              <Rect x="8" y="7" width="2" height="2" fill="#38BDF8" />
              <Rect x="14" y="7" width="2" height="2" fill="#38BDF8" />
              <Rect x="9" y="7" width="1" height="1" fill="#1E1B4B" />
              <Rect x="15" y="7" width="1" height="1" fill="#1E1B4B" />

              {/* White Martial Arts Gi */}
              <Rect x="6" y="11" width="12" height="7" fill="#F1F5F9" />
              <Rect x="11" y="11" width="2" height="5" fill="#CBD5E1" />
              {/* Apprentice / Warrior violet shoulder guards */}
              {isApprentice && (
                <>
                  <Rect x="5" y="11" width="3" height="2" fill="#8B5CF6" />
                  <Rect x="16" y="11" width="3" height="2" fill="#8B5CF6" />
                </>
              )}
              {/* Black belt */}
              <Rect x="6" y="16" width="12" height="2" fill="#181824" />
              {isWarrior && <Rect x="11" y="16" width="2" height="2" fill="#F5C542" />}

              {/* Arms */}
              <Rect x="4" y="12" width="2" height="5" fill="#E2E8F0" />
              <Rect x="18" y="12" width="2" height="5" fill="#E2E8F0" />
              <Rect x="4" y="17" width="2" height="1" fill="#FCD5B5" />
              <Rect x="18" y="17" width="2" height="1" fill="#FCD5B5" />

              {/* Weapon at higher stage */}
              {isApprentice && (
                <>
                  <Rect x="20" y="5" width="2" height="10" fill="#38BDF8" />
                  <Rect x="19" y="14" width="4" height="1" fill="#F5C542" />
                  <Rect x="20" y="15" width="2" height="3" fill="#6D28D9" />
                </>
              )}

              {/* Pants & Boots */}
              <Rect x="7" y="18" width="4" height="4" fill="#334155" />
              <Rect x="13" y="18" width="4" height="4" fill="#334155" />
              <Rect x="6" y="22" width="5" height="2" fill="#1E293B" />
              <Rect x="13" y="22" width="5" height="2" fill="#1E293B" />
            </>
          ) : (
            <>
              {/* Long flowing black hair (Urban Mystic) */}
              <Rect x="6" y="2" width="12" height="4" fill="#14131E" />
              <Rect x="5" y="4" width="2" height="12" fill="#14131E" />
              <Rect x="17" y="4" width="2" height="12" fill="#14131E" />
              <Rect x="7" y="3" width="4" height="1" fill="#2E2A42" />
              {isWarrior && <Rect x="8" y="3" width="8" height="1" fill="#C4B5FD" />}

              {/* Face */}
              <Rect x="7" y="5" width="10" height="6" fill="#FDE2CC" />
              {/* Rosy cheek accents */}
              <Rect x="7" y="9" width="1" height="1" fill="#FDA4AF" />
              <Rect x="16" y="9" width="1" height="1" fill="#FDA4AF" />
              {/* Blue anime eyes */}
              <Rect x="8" y="7" width="2" height="2" fill="#60A5FA" />
              <Rect x="14" y="7" width="2" height="2" fill="#60A5FA" />
              <Rect x="9" y="7" width="1" height="1" fill="#1E1B4B" />
              <Rect x="15" y="7" width="1" height="1" fill="#1E1B4B" />
              {/* Hoop earrings */}
              <Rect x="6" y="9" width="1" height="2" fill="#CBD5E1" />
              <Rect x="17" y="9" width="1" height="2" fill="#CBD5E1" />

              {/* Blue denim / mystic jacket + white inner tee */}
              <Rect x="6" y="11" width="4" height="7" fill="#60A5FA" />
              <Rect x="14" y="11" width="4" height="7" fill="#60A5FA" />
              <Rect x="10" y="11" width="4" height="7" fill="#F8FAFC" />
              {isApprentice && (
                <>
                  <Rect x="6" y="11" width="3" height="2" fill="#A78BFA" />
                  <Rect x="15" y="11" width="3" height="2" fill="#A78BFA" />
                </>
              )}

              {/* Arms */}
              <Rect x="4" y="12" width="2" height="5" fill="#3B82F6" />
              <Rect x="18" y="12" width="2" height="5" fill="#3B82F6" />
              <Rect x="4" y="17" width="2" height="1" fill="#FDE2CC" />
              <Rect x="18" y="17" width="2" height="1" fill="#FDE2CC" />

              {/* Mystic staff at Apprentice / Warrior */}
              {isApprentice && (
                <>
                  <Rect x="20" y="3" width="3" height="3" fill="#A855F7" />
                  <Rect x="21" y="4" width="1" height="1" fill="#67E8F9" />
                  <Rect x="21" y="6" width="1" height="13" fill="#92400E" />
                </>
              )}

              {/* Denim skirt/pants & boots */}
              <Rect x="7" y="18" width="10" height="3" fill="#2563EB" />
              <Rect x="7" y="21" width="4" height="2" fill="#FDE2CC" />
              <Rect x="13" y="21" width="4" height="2" fill="#FDE2CC" />
              <Rect x="6" y="22" width="5" height="2" fill="#1E1B2E" />
              <Rect x="13" y="22" width="5" height="2" fill="#1E1B2E" />
            </>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}
