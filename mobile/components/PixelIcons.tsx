// Crisp SVG Pixel-Art Icons & Illustrations for StreakUp (Habicat-inspired)
import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

/** Gold Pixel Crown for Level HUD */
export function PixelCrownIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {/* Crown tips */}
      <Rect x="2" y="3" width="2" height="2" fill="#FDE047" />
      <Rect x="7" y="2" width="2" height="3" fill="#FDE047" />
      <Rect x="12" y="3" width="2" height="2" fill="#FDE047" />
      {/* Crown body */}
      <Rect x="2" y="5" width="3" height="6" fill="#F5C542" />
      <Rect x="6" y="5" width="4" height="6" fill="#F5C542" />
      <Rect x="11" y="5" width="3" height="6" fill="#F5C542" />
      <Rect x="4" y="7" width="8" height="4" fill="#EAB308" />
      {/* Base trim */}
      <Rect x="2" y="11" width="12" height="2" fill="#CA8A04" />
      {/* Gems */}
      <Rect x="7" y="8" width="2" height="2" fill="#EF4444" />
      <Rect x="3" y="8" width="1" height="2" fill="#38BDF8" />
      <Rect x="12" y="8" width="1" height="2" fill="#38BDF8" />
    </Svg>
  );
}

/** Red Pixel Heart for Streak / HP HUD */
export function PixelHeartIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="3" y="3" width="4" height="2" fill="#EF4444" />
      <Rect x="9" y="3" width="4" height="2" fill="#EF4444" />
      <Rect x="2" y="5" width="12" height="4" fill="#DC2626" />
      <Rect x="3" y="9" width="10" height="2" fill="#B91C1C" />
      <Rect x="5" y="11" width="6" height="2" fill="#B91C1C" />
      <Rect x="7" y="13" width="2" height="1" fill="#991B1B" />
      {/* Highlight */}
      <Rect x="3" y="4" width="2" height="2" fill="#FCA5A5" />
    </Svg>
  );
}

/** Cyan Pixel Gem for XP / Points HUD */
export function PixelGemIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="5" y="2" width="6" height="2" fill="#67E8F9" />
      <Rect x="3" y="4" width="10" height="3" fill="#22D3EE" />
      <Rect x="3" y="7" width="10" height="4" fill="#06B6D4" />
      <Rect x="5" y="11" width="6" height="2" fill="#0891B2" />
      <Rect x="7" y="13" width="2" height="2" fill="#0E7490" />
      {/* Shine facets */}
      <Rect x="5" y="4" width="2" height="4" fill="#CFFAFE" />
      <Rect x="9" y="6" width="2" height="4" fill="#0284C7" />
    </Svg>
  );
}

/** Pixel Sword for STR Stat */
export function PixelSwordIcon({ size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {/* Blade tip -> hilt */}
      <Rect x="11" y="2" width="3" height="2" fill="#E2E8F0" />
      <Rect x="10" y="4" width="2" height="2" fill="#CBD5E1" />
      <Rect x="8" y="6" width="2" height="2" fill="#CBD5E1" />
      <Rect x="6" y="8" width="2" height="2" fill="#94A3B8" />
      {/* Guard */}
      <Rect x="4" y="8" width="2" height="2" fill="#F5C542" />
      <Rect x="6" y="10" width="2" height="2" fill="#F5C542" />
      <Rect x="5" y="9" width="2" height="2" fill="#D97706" />
      {/* Grip */}
      <Rect x="3" y="11" width="2" height="2" fill="#78350F" />
      <Rect x="2" y="12" width="2" height="2" fill="#F5C542" />
    </Svg>
  );
}

/** Pixel Arcane Staff for INT Stat */
export function PixelStaffIcon({ size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {/* Glowing orb */}
      <Rect x="10" y="2" width="4" height="4" fill="#8B5CF6" />
      <Rect x="11" y="3" width="2" height="2" fill="#38BDF8" />
      {/* Collar */}
      <Rect x="9" y="6" width="3" height="2" fill="#F5C542" />
      {/* Wooden shaft */}
      <Rect x="7" y="7" width="2" height="2" fill="#92400E" />
      <Rect x="5" y="9" width="2" height="2" fill="#92400E" />
      <Rect x="3" y="11" width="2" height="2" fill="#78350F" />
      <Rect x="2" y="12" width="2" height="2" fill="#451A03" />
    </Svg>
  );
}

/** Pixel Feather for AGI Stat */
export function PixelFeatherIcon({ size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="10" y="2" width="4" height="3" fill="#E2E8F0" />
      <Rect x="8" y="4" width="4" height="3" fill="#CBD5E1" />
      <Rect x="6" y="6" width="4" height="3" fill="#94A3B8" />
      <Rect x="4" y="8" width="4" height="3" fill="#64748B" />
      <Rect x="2" y="11" width="3" height="2" fill="#CBD5E1" />
      {/* Quill rib */}
      <Rect x="3" y="12" width="2" height="2" fill="#475569" />
    </Svg>
  );
}

/** Gold Pixel Key for League Banner */
export function PixelKeyIcon({ size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="9" y="2" width="5" height="5" fill="#F5C542" />
      <Rect x="11" y="4" width="2" height="2" fill="#242132" />
      <Rect x="7" y="6" width="3" height="2" fill="#EAB308" />
      <Rect x="5" y="8" width="2" height="2" fill="#EAB308" />
      <Rect x="3" y="10" width="2" height="3" fill="#F5C542" />
      <Rect x="5" y="11" width="2" height="2" fill="#CA8A04" />
    </Svg>
  );
}

/** Tiny Pixel Paw for 3-Month Tracking Matrix */
export function PixelPawIcon({
  size = 13,
  filled = false,
  fillColor = '#EC4899',
  emptyColor = '#3D3852',
}: {
  size?: number;
  filled?: boolean;
  fillColor?: string;
  emptyColor?: string;
}) {
  const c = filled ? fillColor : emptyColor;
  return (
    <Svg width={size} height={size} viewBox="0 0 11 10">
      {/* Three toes */}
      <Rect x="1" y="2" width="2" height="2" fill={c} />
      <Rect x="4" y="0" width="3" height="2" fill={c} />
      <Rect x="8" y="2" width="2" height="2" fill={c} />
      {/* Pad */}
      <Rect x="3" y="4" width="5" height="4" fill={c} />
      <Rect x="2" y="5" width="7" height="3" fill={c} />
      {!filled && <Rect x="4" y="5" width="3" height="2" fill="#242132" />}
    </Svg>
  );
}

/** Keyword-matched Pixel Quest Icon for Habits */
export function PixelQuestIcon({ name, size = 26 }: { name: string; size?: number }) {
  const lower = name.toLowerCase();

  // Books / Study / Read
  if (lower.includes('read') || lower.includes('book') || lower.includes('study') || lower.includes('learn') || lower.includes('code') || lower.includes('leet')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="2" y="3" width="3" height="10" fill="#3B82F6" />
        <Rect x="5" y="2" width="3" height="11" fill="#EF4444" />
        <Rect x="8" y="4" width="3" height="9" fill="#22C55E" />
        <Rect x="11" y="3" width="3" height="10" fill="#F5C542" />
        <Rect x="1" y="13" width="14" height="2" fill="#92400E" />
      </Svg>
    );
  }

  // Run / Exercise / Gym / Walk / Workout
  if (lower.includes('run') || lower.includes('gym') || lower.includes('exercis') || lower.includes('walk') || lower.includes('fit') || lower.includes('push') || lower.includes('workout')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="2" y="5" width="2" height="6" fill="#94A3B8" />
        <Rect x="4" y="7" width="8" height="2" fill="#CBD5E1" />
        <Rect x="12" y="5" width="2" height="6" fill="#94A3B8" />
        <Rect x="1" y="6" width="1" height="4" fill="#64748B" />
        <Rect x="14" y="6" width="1" height="4" fill="#64748B" />
      </Svg>
    );
  }

  // Sleep / Bed / Morning
  if (lower.includes('sleep') || lower.includes('bed') || lower.includes('wake') || lower.includes('meditat') || lower.includes('journal')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="3" y="4" width="10" height="8" fill="#EC4899" />
        <Rect x="4" y="5" width="3" height="3" fill="#FBCFE8" />
        <Rect x="8" y="6" width="4" height="4" fill="#A855F7" />
        <Rect x="2" y="11" width="12" height="2" fill="#6D28D9" />
      </Svg>
    );
  }

  // Water / Drink / Diet
  if (lower.includes('water') || lower.includes('drink') || lower.includes('diet') || lower.includes('eat')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="4" y="4" width="8" height="9" fill="#F5C542" />
        <Rect x="5" y="5" width="6" height="3" fill="#38BDF8" />
        <Rect x="12" y="6" width="2" height="5" fill="#D97706" />
        <Rect x="5" y="13" width="6" height="1" fill="#B45309" />
      </Svg>
    );
  }

  // Default: Flame / Sword quest emblem
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="7" y="2" width="2" height="3" fill="#FDE047" />
      <Rect x="5" y="4" width="6" height="4" fill="#F59E0B" />
      <Rect x="4" y="7" width="8" height="5" fill="#EF4444" />
      <Rect x="6" y="9" width="4" height="4" fill="#FDE047" />
      <Rect x="5" y="13" width="6" height="1" fill="#DC2626" />
    </Svg>
  );
}

/** Empty-State Illustration: Black Pixel Cat peeking over stacked books + GOAL scroll (exact Screenshot 4 vibe) */
export function PixelCatGoalIllustration({ size = 128 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 30">
      {/* Cat ears */}
      <Rect x="10" y="2" width="2" height="3" fill="#111019" />
      <Rect x="20" y="2" width="2" height="3" fill="#111019" />
      <Rect x="11" y="3" width="1" height="1" fill="#EC4899" />
      <Rect x="20" y="3" width="1" height="1" fill="#EC4899" />
      {/* Cat head */}
      <Rect x="10" y="4" width="12" height="7" fill="#161421" />
      <Rect x="9" y="5" width="14" height="5" fill="#161421" />
      {/* Golden eyes */}
      <Rect x="12" y="7" width="2" height="2" fill="#F5C542" />
      <Rect x="18" y="7" width="2" height="2" fill="#F5C542" />
      <Rect x="12" y="7" width="1" height="1" fill="#111019" />
      <Rect x="18" y="7" width="1" height="1" fill="#111019" />
      {/* Cat paws resting on book */}
      <Rect x="10" y="11" width="3" height="2" fill="#2A263D" />
      <Rect x="19" y="11" width="3" height="2" fill="#2A263D" />

      {/* Top golden book */}
      <Rect x="5" y="12" width="22" height="4" fill="#F5C542" />
      <Rect x="6" y="13" width="20" height="2" fill="#FDE047" />
      {/* Middle purple book */}
      <Rect x="4" y="16" width="24" height="4" fill="#7C3AED" />
      <Rect x="5" y="17" width="22" height="2" fill="#A78BFA" />
      {/* Bottom deep book */}
      <Rect x="6" y="20" width="20" height="3" fill="#3B82F6" />

      {/* GOAL paper scroll draped over books */}
      <Rect x="10" y="11" width="12" height="14" fill="#BAE6FD" />
      <Rect x="10" y="11" width="12" height="2" fill="#7DD3FC" />
      {/* Tiny pixel lines representing GOAL text */}
      <Rect x="12" y="15" width="8" height="2" fill="#0284C7" />
      <Rect x="12" y="19" width="7" height="1" fill="#38BDF8" />
      <Rect x="12" y="21" width="5" height="1" fill="#38BDF8" />
    </Svg>
  );
}

/** Cute Pixel Cat peeking from corner of Settings Banner (Screenshot 5) */
export function PixelCatPeekIcon({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 16">
      <Rect x="3" y="2" width="3" height="3" fill="#2E1065" />
      <Rect x="12" y="2" width="3" height="3" fill="#2E1065" />
      <Rect x="4" y="3" width="1" height="1" fill="#F472B6" />
      <Rect x="13" y="3" width="1" height="1" fill="#F472B6" />
      <Rect x="2" y="5" width="14" height="11" fill="#1E103C" />
      <Rect x="5" y="8" width="2" height="2" fill="#FBBF24" />
      <Rect x="11" y="8" width="2" height="2" fill="#FBBF24" />
      <Rect x="8" y="11" width="2" height="1" fill="#F472B6" />
    </Svg>
  );
}

/** Clean Pixel-Art Bottom Navigation Tab Icons */
export function PixelTabIcon({
  tab,
  active,
  size = 24,
}: {
  tab: 'quests' | 'leagues' | 'inventory' | 'profile' | 'journal' | 'settings';
  active: boolean;
  size?: number;
}) {
  const main = active ? '#8B5CF6' : '#6F6A82';
  const detail = active ? '#C4B5FD' : '#181622';

  if (tab === 'quests') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="3" y="2" width="10" height="12" fill={main} />
        <Rect x="4" y="3" width="8" height="10" fill={active ? '#7C3AED' : '#242132'} />
        <Rect x="5" y="5" width="2" height="2" fill={detail} />
        <Rect x="8" y="5" width="3" height="2" fill={detail} />
        <Rect x="5" y="8" width="2" height="2" fill={detail} />
        <Rect x="8" y="8" width="3" height="2" fill={detail} />
        <Rect x="5" y="11" width="6" height="1" fill={detail} />
      </Svg>
    );
  }

  if (tab === 'leagues') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        {/* Crossed Pixel Swords */}
        <Path
          d="M3 2h2v2h2v2h2v2h2v2h2v3h-3v-2H8v-2H6V9H4V7H2V4h1V2zm10 0h-2v2H9v2H7v2H5v2H3v3h3v-2h2v-2h2V9h2V7h2V4h-1V2z"
          fill={main}
        />
        <Rect x="6" y="6" width="4" height="4" fill={detail} opacity={0.35} />
      </Svg>
    );
  }

  if (tab === 'inventory' || tab === 'settings') {
    // Treasure Chest
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="2" y="4" width="12" height="9" fill={main} />
        <Rect x="3" y="5" width="10" height="3" fill={active ? '#A78BFA' : '#2D2940'} />
        <Rect x="3" y="8" width="10" height="4" fill={active ? '#6D28D9' : '#1E1B2B'} />
        <Rect x="2" y="7" width="12" height="1.5" fill={detail} />
        <Rect x="7" y="6" width="2" height="3" fill={active ? '#F5C542' : main} />
      </Svg>
    );
  }

  // Profile / Journal ID Card (Screenshot 1 & 8)
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Rect x="2" y="3" width="12" height="10" rx="1" fill={main} />
      <Rect x="3" y="4" width="10" height="8" rx="0.5" fill={active ? '#7C3AED' : '#242132'} />
      {/* Photo frame */}
      <Rect x="4" y="5" width="3" height="4" fill={detail} />
      <Rect x="5" y="6" width="1" height="2" fill={active ? '#2E1065' : '#181622'} />
      {/* Details lines */}
      <Rect x="8" y="5" width="4" height="1.5" fill={detail} />
      <Rect x="8" y="7.5" width="4" height="1.5" fill={detail} />
    </Svg>
  );
}

/** Pixel Potion for Consumables */
export function PixelPotionIcon({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {/* Cork */}
      <Rect x="6" y="2" width="4" height="2" fill="#D97706" />
      {/* Glass neck */}
      <Rect x="7" y="4" width="2" height="2" fill="#CBD5E1" opacity={0.8} />
      {/* Flask body */}
      <Rect x="4" y="6" width="8" height="7" rx="1" fill="#DC2626" />
      <Rect x="5" y="7" width="2" height="4" fill="#FCA5A5" opacity={0.8} />
      {/* Liquid bubbles */}
      <Rect x="9" y="8" width="1" height="1" fill="#FEF08A" />
      <Rect x="8" y="10" width="2" height="1" fill="#FEF08A" />
      {/* Base */}
      <Rect x="5" y="13" width="6" height="1" fill="#991B1B" />
    </Svg>
  );
}

/** Pixel Resurrection Card */
export function PixelResurrectionCardIcon({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {/* Card Border */}
      <Rect x="2" y="2" width="12" height="12" rx="1" fill="#10B981" />
      <Rect x="3" y="3" width="10" height="10" fill="#064E3B" />
      {/* Angelic Glowing Avatar */}
      <Rect x="7" y="4" width="2" height="2" fill="#FEF08A" />
      <Rect x="6" y="6" width="4" height="4" fill="#E0E7FF" />
      {/* Wings */}
      <Rect x="4" y="5" width="2" height="3" fill="#BAE6FD" />
      <Rect x="10" y="5" width="2" height="3" fill="#BAE6FD" />
      {/* Aura sparks */}
      <Rect x="7" y="11" width="2" height="1" fill="#FDE047" />
    </Svg>
  );
}

/** Floating Purple Unbox Chest Button Icon */
export function PixelUnboxChestIcon({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      {/* Gold & Violet Chest */}
      <Rect x="2" y="5" width="16" height="12" rx="1" fill="#F59E0B" />
      <Rect x="3" y="6" width="14" height="4" fill="#8B5CF6" />
      <Rect x="3" y="11" width="14" height="5" fill="#6D28D9" />
      {/* Trim */}
      <Rect x="2" y="10" width="16" height="2" fill="#FDE047" />
      <Rect x="9" y="8" width="2" height="4" fill="#FEF08A" />
    </Svg>
  );
}

/** Cute Paw Prints for Habicat Calendar Matrix (Screenshot 1 & 8) */
export function PixelPawPrint({
  filled = false,
  size = 14,
  color = '#EC4899',
}: {
  filled?: boolean;
  size?: number;
  color?: string;
}) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 12 12">
        {/* 4 toe pads */}
        <Rect x="2" y="2" width="1.8" height="2" rx="0.5" fill={color} />
        <Rect x="4.5" y="1" width="1.8" height="2" rx="0.5" fill={color} />
        <Rect x="7" y="1" width="1.8" height="2" rx="0.5" fill={color} />
        <Rect x="9" y="2" width="1.8" height="2" rx="0.5" fill={color} />
        {/* Main pad */}
        <Rect x="3.5" y="4.5" width="5.5" height="4.5" rx="1.5" fill={color} />
      </Svg>
    );
  }

  // Dotted / outlined paw
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Rect x="2" y="2" width="1.8" height="2" rx="0.5" fill="#3D3752" />
      <Rect x="4.5" y="1" width="1.8" height="2" rx="0.5" fill="#3D3752" />
      <Rect x="7" y="1" width="1.8" height="2" rx="0.5" fill="#3D3752" />
      <Rect x="9" y="2" width="1.8" height="2" rx="0.5" fill="#3D3752" />
      <Rect x="3.5" y="4.5" width="5.5" height="4.5" rx="1.5" fill="#2E2840" />
    </Svg>
  );
}

