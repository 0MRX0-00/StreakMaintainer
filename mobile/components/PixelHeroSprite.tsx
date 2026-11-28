// PixelHeroSprite — Original 16-bit RPG hero sprites with dynamic dress & equipment layering
// Reflects equipped Head, Upper, Lower, Back, Left (Shield) and Right (Weapon) gear!
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { CharacterStage } from '../services/apiClient';
import { EquippedGear } from '../services/inventoryService';
import { AvatarGender } from '../services/tokenStorage';

interface PixelHeroSpriteProps {
  gender: AvatarGender;
  stage: CharacterStage;
  size?: number;
  celebrationTrigger?: number;
  equipped?: EquippedGear | null;
}

export function PixelHeroSprite({
  gender,
  stage,
  size = 76,
  celebrationTrigger = 0,
  equipped,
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

  // Parse equipped item names for visual rendering
  const headName = equipped?.head?.name?.toLowerCase() ?? '';
  const upperName = equipped?.upper?.name?.toLowerCase() ?? '';
  const lowerName = equipped?.lower?.name?.toLowerCase() ?? '';
  const backName = equipped?.back?.name?.toLowerCase() ?? '';
  const leftName = equipped?.left?.name?.toLowerCase() ?? '';
  const rightName = equipped?.right?.name?.toLowerCase() ?? '';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ translateY: floatAnim }, { scale: scaleAnim }] }}>
        <Svg width={size} height={size} viewBox="0 0 24 26">
          {/* Ground shadow */}
          <Rect x="6" y="23" width="12" height="2" fill="rgba(0,0,0,0.4)" />

          {/* 1. BACK GEAR LAYER (Drawn behind body) */}
          {backName ? (
            backName.includes('wing') ? (
              // Dragon / Angel Wings
              <>
                <Rect x="2" y="6" width="4" height="12" fill={backName.includes('gold') ? '#F5C542' : '#6D28D9'} />
                <Rect x="18" y="6" width="4" height="12" fill={backName.includes('gold') ? '#F5C542' : '#6D28D9'} />
                <Rect x="1" y="8" width="2" height="8" fill={backName.includes('gold') ? '#FDE047' : '#9353FF'} />
                <Rect x="21" y="8" width="2" height="8" fill={backName.includes('gold') ? '#FDE047' : '#9353FF'} />
              </>
            ) : backName.includes('thruster') || backName.includes('jetpack') ? (
              // Cybernetic Thruster Pack
              <>
                <Rect x="4" y="9" width="3" height="10" fill="#334155" />
                <Rect x="17" y="9" width="3" height="10" fill="#334155" />
                <Rect x="4" y="19" width="3" height="3" fill="#38BDF8" />
                <Rect x="17" y="19" width="3" height="3" fill="#38BDF8" />
              </>
            ) : (
              // Cape / Cloak (Flowing behind)
              <>
                <Rect x="5" y="10" width="14" height="12" fill={backName.includes('crimson') ? '#DC2626' : '#7C3AED'} />
                <Rect x="4" y="12" width="16" height="10" fill={backName.includes('crimson') ? '#B91C1C' : '#5B21B6'} />
              </>
            )
          ) : isWarrior ? (
            // Default warrior cape
            <>
              <Rect x="5" y="10" width="2" height="10" fill="#7C3AED" />
              <Rect x="17" y="10" width="2" height="10" fill="#7C3AED" />
              <Rect x="4" y="14" width="1" height="5" fill="#A78BFA" />
              <Rect x="19" y="14" width="1" height="5" fill="#A78BFA" />
            </>
          ) : null}

          {/* 2. BASE SKIN & FACE */}
          {gender === 'male' ? (
            <>
              {/* Spiky black hair */}
              <Rect x="7" y="2" width="10" height="3" fill="#181824" />
              <Rect x="6" y="3" width="2" height="3" fill="#181824" />
              <Rect x="16" y="3" width="2" height="3" fill="#181824" />
              <Rect x="9" y="1" width="2" height="2" fill="#27273A" />
              <Rect x="13" y="1" width="2" height="2" fill="#27273A" />

              {/* Face */}
              <Rect x="7" y="5" width="10" height="6" fill="#FCD5B5" />
              <Rect x="8" y="10" width="8" height="1" fill="#E8B892" />
              {/* Blue anime eyes */}
              <Rect x="8" y="7" width="2" height="2" fill="#38BDF8" />
              <Rect x="14" y="7" width="2" height="2" fill="#38BDF8" />
              <Rect x="9" y="7" width="1" height="1" fill="#1E1B4B" />
              <Rect x="15" y="7" width="1" height="1" fill="#1E1B4B" />
            </>
          ) : (
            <>
              {/* Long flowing black hair (Urban Mystic) */}
              <Rect x="6" y="2" width="12" height="4" fill="#14131E" />
              <Rect x="5" y="4" width="2" height="12" fill="#14131E" />
              <Rect x="17" y="4" width="2" height="12" fill="#14131E" />
              <Rect x="7" y="3" width="4" height="1" fill="#2E2A42" />

              {/* Face */}
              <Rect x="7" y="5" width="10" height="6" fill="#FDE2CC" />
              <Rect x="7" y="9" width="1" height="1" fill="#FDA4AF" />
              <Rect x="16" y="9" width="1" height="1" fill="#FDA4AF" />
              {/* Blue anime eyes */}
              <Rect x="8" y="7" width="2" height="2" fill="#60A5FA" />
              <Rect x="14" y="7" width="2" height="2" fill="#60A5FA" />
              <Rect x="9" y="7" width="1" height="1" fill="#1E1B4B" />
              <Rect x="15" y="7" width="1" height="1" fill="#1E1B4B" />
              {/* Earrings */}
              <Rect x="6" y="9" width="1" height="2" fill="#CBD5E1" />
              <Rect x="17" y="9" width="1" height="2" fill="#CBD5E1" />
            </>
          )}

          {/* 3. HEAD GEAR LAYER */}
          {headName ? (
            headName.includes('crown') || headName.includes('halo') || headName.includes('tiara') ? (
              // Gleaming Golden Crown
              <>
                <Rect x="6" y="0" width="12" height="2" fill="#F5C542" />
                <Rect x="7" y="0" width="2" height="3" fill="#FDE047" />
                <Rect x="11" y="0" width="2" height="4" fill="#FDE047" />
                <Rect x="15" y="0" width="2" height="3" fill="#FDE047" />
                <Rect x="11" y="2" width="2" height="2" fill="#EF4444" />
                <Rect x="7" y="2" width="2" height="2" fill="#38BDF8" />
                <Rect x="15" y="2" width="2" height="2" fill="#38BDF8" />
              </>
            ) : headName.includes('hat') || headName.includes('top hat') ? (
              // Magician Top Hat
              <>
                <Rect x="5" y="2" width="14" height="2" fill="#1E1B2B" />
                <Rect x="7" y="0" width="10" height="3" fill="#24183D" />
                <Rect x="7" y="2" width="10" height="1" fill="#8B5CF6" />
                <Rect x="15" y="0" width="2" height="2" fill="#E2E8F0" />
              </>
            ) : headName.includes('helm') || headName.includes('visor') ? (
              // Steel Knight Helm
              <>
                <Rect x="6" y="1" width="12" height="7" fill="#475569" />
                <Rect x="7" y="2" width="10" height="4" fill="#64748B" />
                <Rect x="8" y="6" width="8" height="2" fill="#8B5CF6" />
              </>
            ) : headName.includes('hood') ? (
              // Assassin Hood
              <>
                <Rect x="6" y="1" width="12" height="6" fill="#1E1B2B" />
                <Rect x="5" y="3" width="2" height="6" fill="#1E1B2B" />
                <Rect x="17" y="3" width="2" height="6" fill="#1E1B2B" />
              </>
            ) : headName.includes('goggle') ? (
              // Steampunk Brass Goggles
              <>
                <Rect x="6" y="3" width="12" height="2" fill="#78350F" />
                <Rect x="8" y="2" width="3" height="3" fill="#D97706" />
                <Rect x="13" y="2" width="3" height="3" fill="#D97706" />
                <Rect x="9" y="3" width="1" height="1" fill="#67E8F9" />
                <Rect x="14" y="3" width="1" height="1" fill="#67E8F9" />
              </>
            ) : null
          ) : isWarrior ? (
            // Golden Headband
            <Rect x="7" y="4" width="10" height="1" fill="#F5C542" />
          ) : null}

          {/* 4. UPPER BODY (Dress / Tunic / Armor) */}
          {upperName ? (
            upperName.includes('cuirass') || upperName.includes('armor') || upperName.includes('dragon') ? (
              // Dragon Scale / Plate Armor
              <>
                <Rect x="6" y="11" width="12" height="7" fill="#F59E0B" />
                <Rect x="8" y="12" width="8" height="5" fill="#FBBF24" />
                <Rect x="11" y="13" width="2" height="3" fill="#EF4444" />
                <Rect x="5" y="11" width="3" height="3" fill="#D97706" />
                <Rect x="16" y="11" width="3" height="3" fill="#D97706" />
              </>
            ) : upperName.includes('coat') || upperName.includes('paladin') || upperName.includes('royal') ? (
              // Royal Velvet Coat
              <>
                <Rect x="6" y="11" width="12" height="7" fill="#6D28D9" />
                <Rect x="10" y="11" width="4" height="7" fill="#FDE047" />
                <Rect x="5" y="11" width="3" height="3" fill="#F5C542" />
                <Rect x="16" y="11" width="3" height="3" fill="#F5C542" />
              </>
            ) : upperName.includes('robe') || upperName.includes('silk') ? (
              // Arcane Silk Robe
              <>
                <Rect x="6" y="11" width="12" height="8" fill="#3B82F6" />
                <Rect x="10" y="11" width="4" height="8" fill="#93C5FD" />
                <Rect x="5" y="11" width="3" height="4" fill="#2563EB" />
                <Rect x="16" y="11" width="3" height="4" fill="#2563EB" />
              </>
            ) : upperName.includes('tunic') || upperName.includes('linen') ? (
              // Adventurer Linen Tunic
              <>
                <Rect x="6" y="11" width="12" height="7" fill="#E2E8F0" />
                <Rect x="11" y="11" width="2" height="5" fill="#94A3B8" />
                <Rect x="6" y="16" width="12" height="2" fill="#78350F" />
              </>
            ) : (
              // Cyber / Other Custom Dress
              <>
                <Rect x="6" y="11" width="12" height="7" fill="#8B5CF6" />
                <Rect x="9" y="12" width="6" height="5" fill="#C4B5FD" />
              </>
            )
          ) : gender === 'male' ? (
            // Default male martial gi
            <>
              <Rect x="6" y="11" width="12" height="7" fill="#F1F5F9" />
              <Rect x="11" y="11" width="2" height="5" fill="#CBD5E1" />
              <Rect x="6" y="16" width="12" height="2" fill="#181824" />
            </>
          ) : (
            // Default female jacket
            <>
              <Rect x="6" y="11" width="4" height="7" fill="#60A5FA" />
              <Rect x="14" y="11" width="4" height="7" fill="#60A5FA" />
              <Rect x="10" y="11" width="4" height="7" fill="#F8FAFC" />
            </>
          )}

          {/* Arms & Hands */}
          <Rect x="4" y="12" width="2" height="5" fill={gender === 'male' ? '#E2E8F0' : '#3B82F6'} />
          <Rect x="18" y="12" width="2" height="5" fill={gender === 'male' ? '#E2E8F0' : '#3B82F6'} />
          <Rect x="4" y="17" width="2" height="1" fill="#FCD5B5" />
          <Rect x="18" y="17" width="2" height="1" fill="#FCD5B5" />

          {/* 5. LOWER BODY (Pants & Boots) */}
          {lowerName ? (
            lowerName.includes('greave') || lowerName.includes('plate') || lowerName.includes('solleret') ? (
              // Heavy Armored Greaves
              <>
                <Rect x="7" y="18" width="4" height="4" fill="#94A3B8" />
                <Rect x="13" y="18" width="4" height="4" fill="#94A3B8" />
                <Rect x="6" y="22" width="5" height="2" fill="#475569" />
                <Rect x="13" y="22" width="5" height="2" fill="#475569" />
              </>
            ) : lowerName.includes('hakama') || lowerName.includes('silk') ? (
              // Midnight Silk Hakama
              <>
                <Rect x="6" y="18" width="12" height="5" fill="#1E1B2B" />
                <Rect x="6" y="23" width="5" height="1" fill="#3B82F6" />
                <Rect x="13" y="23" width="5" height="1" fill="#3B82F6" />
              </>
            ) : lowerName.includes('dragon') || lowerName.includes('legging') ? (
              // Dragonhide Leggings
              <>
                <Rect x="7" y="18" width="4" height="4" fill="#B45309" />
                <Rect x="13" y="18" width="4" height="4" fill="#B45309" />
                <Rect x="6" y="22" width="5" height="2" fill="#78350F" />
                <Rect x="13" y="22" width="5" height="2" fill="#78350F" />
              </>
            ) : (
              // Leather Breeches
              <>
                <Rect x="7" y="18" width="4" height="4" fill="#78350F" />
                <Rect x="13" y="18" width="4" height="4" fill="#78350F" />
                <Rect x="6" y="22" width="5" height="2" fill="#451A03" />
                <Rect x="13" y="22" width="5" height="2" fill="#451A03" />
              </>
            )
          ) : gender === 'male' ? (
            // Default dark trousers
            <>
              <Rect x="7" y="18" width="4" height="4" fill="#334155" />
              <Rect x="13" y="18" width="4" height="4" fill="#334155" />
              <Rect x="6" y="22" width="5" height="2" fill="#1E293B" />
              <Rect x="13" y="22" width="5" height="2" fill="#1E293B" />
            </>
          ) : (
            // Default female skirt/boots
            <>
              <Rect x="7" y="18" width="10" height="3" fill="#2563EB" />
              <Rect x="7" y="21" width="4" height="2" fill="#FDE2CC" />
              <Rect x="13" y="21" width="4" height="2" fill="#FDE2CC" />
              <Rect x="6" y="22" width="5" height="2" fill="#1E1B2E" />
              <Rect x="13" y="22" width="5" height="2" fill="#1E1B2E" />
            </>
          )}

          {/* 6. LEFT HAND GEAR (Shield / Off-Hand) */}
          {leftName ? (
            leftName.includes('shield') || leftName.includes('aegis') ? (
              // Shield held on left arm
              <>
                <Rect x="2" y="11" width="4" height="8" rx="1" fill="#38BDF8" />
                <Rect x="3" y="12" width="2" height="6" fill="#F8FAFC" />
                <Rect x="3" y="14" width="2" height="2" fill="#0284C7" />
              </>
            ) : leftName.includes('spellbook') || leftName.includes('tome') ? (
              // Arcane Tome
              <>
                <Rect x="2" y="13" width="4" height="5" fill="#7C3AED" />
                <Rect x="3" y="14" width="2" height="3" fill="#FDE047" />
              </>
            ) : leftName.includes('orb') ? (
              // Emerald Orb
              <>
                <Rect x="2" y="14" width="3" height="3" rx="1.5" fill="#10B981" />
                <Rect x="2.5" y="14.5" width="1" height="1" fill="#A7F3D0" />
              </>
            ) : null
          ) : null}

          {/* 7. RIGHT HAND GEAR (Weapon) */}
          {rightName ? (
            rightName.includes('sword') || rightName.includes('blade') || rightName.includes('claymore') ? (
              // Radiant / Magma Sword
              <>
                <Rect x="20" y="4" width="2" height="11" fill={rightName.includes('flame') ? '#EF4444' : '#38BDF8'} />
                <Rect x="20.5" y="5" width="1" height="8" fill="#FFFFFF" />
                <Rect x="19" y="14" width="4" height="1" fill="#F5C542" />
                <Rect x="20" y="15" width="2" height="3" fill="#78350F" />
              </>
            ) : rightName.includes('staff') || rightName.includes('wand') ? (
              // Archmage Staff with glowing crystal orb
              <>
                <Rect x="20" y="2" width="3" height="3" rx="1" fill="#8B5CF6" />
                <Rect x="21" y="3" width="1" height="1" fill="#CFFAFE" />
                <Rect x="21" y="5" width="1" height="14" fill="#92400E" />
              </>
            ) : rightName.includes('hammer') ? (
              // Thunder Warhammer
              <>
                <Rect x="19" y="5" width="4" height="4" fill="#F5C542" />
                <Rect x="20" y="6" width="2" height="2" fill="#38BDF8" />
                <Rect x="20" y="9" width="2" height="10" fill="#475569" />
              </>
            ) : rightName.includes('dagger') ? (
              // Shadow Dagger
              <>
                <Rect x="20" y="11" width="2" height="5" fill="#94A3B8" />
                <Rect x="19" y="16" width="4" height="1" fill="#475569" />
                <Rect x="20" y="17" width="2" height="2" fill="#1E1B2B" />
              </>
            ) : rightName.includes('scythe') ? (
              // Obsidian Scythe
              <>
                <Rect x="17" y="3" width="6" height="2" fill="#1E1B2B" />
                <Rect x="16" y="4" width="2" height="4" fill="#38BDF8" />
                <Rect x="20" y="4" width="1" height="16" fill="#334155" />
              </>
            ) : (
              // Default weapon
              <>
                <Rect x="20" y="5" width="2" height="10" fill="#38BDF8" />
                <Rect x="19" y="14" width="4" height="1" fill="#F5C542" />
                <Rect x="20" y="15" width="2" height="3" fill="#6D28D9" />
              </>
            )
          ) : isApprentice ? (
            // Default stage weapon
            <>
              <Rect x="20" y="5" width="2" height="10" fill="#38BDF8" />
              <Rect x="19" y="14" width="4" height="1" fill="#F5C542" />
              <Rect x="20" y="15" width="2" height="3" fill="#6D28D9" />
            </>
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
}
