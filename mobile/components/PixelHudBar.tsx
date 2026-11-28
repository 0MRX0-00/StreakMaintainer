// PixelHudBar — Top 3-column RPG status bar (Crown Level | Heart Streak | Gem XP) + Rank ! trigger
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PixelCrownIcon, PixelGemIcon, PixelHeartIcon } from './PixelIcons';
import { getLeagueRank } from './RankSystem';
import { Colors, Fonts } from './Theme';

interface PixelHudBarProps {
  level: number;
  currentStreak: number;
  totalXp: number;
  onPressRank: () => void;
}

export function PixelHudBar({
  level,
  currentStreak,
  totalXp,
  onPressRank,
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
        <PixelHeartIcon size={19} />
        <Text style={styles.hudText}>{currentStreak}d</Text>
        <View style={[styles.rankTag, { borderColor: league.accentColor + '88' }]}>
          <Text style={[styles.rankTagText, { color: league.accentColor }]} numberOfLines={1}>
            {league.crestEmoji}
          </Text>
          <View style={styles.infoDot}>
            <Text style={styles.infoDotText}>!</Text>
          </View>
        </View>
      </Pressable>

      {/* Right: Total XP */}
      <View style={[styles.hudItem, { justifyContent: 'flex-end' }]}>
        <PixelGemIcon size={19} />
        <Text style={styles.hudText}>{totalXp}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
  },
  hudItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudItemCenter: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  hudText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
  rankTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 2,
  },
  rankTagText: {
    fontSize: 11,
  },
  infoDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoDotText: {
    color: '#181622',
    fontFamily: Fonts.pixelBold,
    fontSize: 9,
    lineHeight: 11,
  },
});
