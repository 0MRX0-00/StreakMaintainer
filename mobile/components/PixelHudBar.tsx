// PixelHudBar — Top 3-column RPG status bar (Crown Level | Heart Streak | Gem XP) + Rank ! trigger
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PixelCrownIcon, PixelGemIcon, PixelHeartIcon } from './PixelIcons';
import { getLeagueRank } from './RankSystem';
import { Colors, Fonts, Radii } from './Theme';

interface PixelHudBarProps {
  level: number;
  currentStreak: number;
  totalXp: number;
  streakCompletedToday?: boolean;
  onPressRank: () => void;
  onPressSettings?: () => void;
}

export function PixelHudBar({
  level,
  currentStreak,
  totalXp,
  streakCompletedToday = false,
  onPressRank,
  onPressSettings,
}: PixelHudBarProps) {
  const league = getLeagueRank(level);

  return (
    <View style={styles.container}>
      {/* Left: Level */}
      <View style={styles.hudItem}>
        <PixelCrownIcon size={20} />
        <Text style={styles.hudText}>Lv.{level}</Text>
      </View>

      {/* Center: Streak + League Rank ! button */}
      <Pressable
        onPress={onPressRank}
        hitSlop={8}
        style={({ pressed }) => [styles.hudItemCenter, pressed && { opacity: 0.75 }]}
      >
        <View
          style={[
            styles.streakPill,
            streakCompletedToday && styles.streakPillCompleted,
          ]}
        >
          <PixelHeartIcon size={17} />
          <Text
            style={[
              styles.hudText,
              streakCompletedToday && styles.streakTextCompleted,
            ]}
          >
            {currentStreak}d
          </Text>
        </View>
        <View style={[styles.rankTag, { borderColor: league.accentColor + '88' }]}>
          <Text style={[styles.rankTagText, { color: league.accentColor }]} numberOfLines={1}>
            {league.crestEmoji}
          </Text>
          <View style={styles.infoDot}>
            <Text style={styles.infoDotText}>!</Text>
          </View>
        </View>
      </Pressable>

      {/* Right: Total XP & Settings Gear Icon */}
      <View style={[styles.hudItem, { justifyContent: 'flex-end', gap: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <PixelGemIcon size={19} />
          <Text style={styles.hudText}>{totalXp}</Text>
        </View>

        {onPressSettings ? (
          <Pressable
            onPress={onPressSettings}
            hitSlop={10}
            style={({ pressed }) => [styles.settingsBtn, pressed && { opacity: 0.7 }]}
            accessibilityLabel="Open Settings"
          >
            <Ionicons name="settings-sharp" size={19} color="#C4B5FD" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  hudItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudItemCenter: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  settingsBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hudText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  streakPillCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderColor: 'rgba(34, 197, 94, 0.5)',
  },
  streakTextCompleted: {
    color: '#22C55E',
  },
  rankTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderRadius: Radii.xs,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginLeft: 2,
  },
  rankTagText: {
    fontSize: 10,
    fontFamily: Fonts.pixel,
  },
  infoDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoDotText: {
    color: '#FFF',
    fontFamily: Fonts.pixelBold,
    fontSize: 8,
    lineHeight: 10,
  },
});
