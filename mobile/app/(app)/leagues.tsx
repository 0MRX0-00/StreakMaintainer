// League & Ranks Screen — Pure Clash & Habicat Ladder Progression
// Displays current league rank, tier perks, level-up milestones, and the complete 8-tier League Ladder
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RankInfoModal } from '../../components/RankInfoModal';
import {
  LEAGUE_RANKS,
  getLeagueRank,
  getNextLeagueRank,
} from '../../components/RankSystem';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { ProgressDTO, api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';

export default function LeaguesScreen() {
  const { token } = useAuth();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);

  const loadProgress = useCallback(
    async (refresh = false) => {
      if (!token) return;
      if (refresh) setIsRefreshing(true);
      try {
        const res = await api.getProgress(token);
        setProgress(res.progress);
      } catch {
        // silent fallback
      } finally {
        setIsRefreshing(false);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      void loadProgress(false);
    }, [loadProgress])
  );

  const level = progress?.currentLevel ?? 1;
  const totalXp = progress?.totalXp ?? 0;
  const currentRank = getLeagueRank(level);
  const nextRank = getNextLeagueRank(level);
  const levelsNeeded = nextRank ? Math.max(1, nextRank.minLevel - level) : 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadProgress(true)}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Bar */}
        <View style={styles.topHeader}>
          <View style={{ width: 60 }} />
          <Text style={styles.headerTitle}>League & Ranks</Text>
          <Pressable
            onPress={() => setIsRankModalOpen(true)}
            hitSlop={8}
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.explainLink}>Explain</Text>
          </Pressable>
        </View>

        {/* Hero Banner: Current League Status */}
        <LinearGradient
          colors={['#24294D', '#161426']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.tierPill}>
            <Text style={styles.tierPillText}>
              Tier {currentRank.tierNumber} · {currentRank.name}
            </Text>
          </View>
          <Text style={styles.bannerHeadline}>{currentRank.title}</Text>
          <View style={styles.timerRow}>
            <Ionicons name="shield-checkmark-outline" size={15} color="#C4B5FD" />
            <Text style={styles.timerText}>
              {nextRank
                ? `${levelsNeeded} ${levelsNeeded === 1 ? 'level' : 'levels'} to ${nextRank.name}`
                : 'Maximum League Achieved! 👑'}
            </Text>
          </View>
        </LinearGradient>

        {/* Current Perks & Stats Section */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeading}>Current Rank Perks</Text>
          <View style={styles.perkCard}>
            <View style={styles.perkTopRow}>
              <View style={styles.crestWrap}>
                <Text style={styles.crestEmojiLarge}>{currentRank.crestEmoji}</Text>
              </View>
              <View style={styles.perkInfo}>
                <Text style={styles.perkTitle}>{currentRank.perk}</Text>
                <Text style={styles.perkDesc}>{currentRank.description}</Text>
              </View>
            </View>

            <View style={styles.perkDivider} />

            <View style={styles.perkMetaRow}>
              <View style={styles.perkMetaItem}>
                <Ionicons name="flash-outline" size={15} color={Colors.gold} />
                <Text style={styles.perkMetaText}>Hero Level {level}</Text>
              </View>
              <View style={styles.perkMetaItem}>
                <Ionicons name="sparkles-outline" size={15} color={Colors.lightViolet} />
                <Text style={styles.perkMetaText}>{totalXp} Total XP</Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={() => setIsRankModalOpen(true)}
            style={({ pressed }) => [
              styles.openGuideBtn,
              pressed && { opacity: 0.9, transform: [{ translateY: 1 }] },
            ]}
          >
            <Text style={styles.openGuideBtnText}>Inspect All Rank Perks (!)</Text>
          </Pressable>
        </View>

        {/* All League Tiers Ladder Section */}
        <View style={styles.sectionWrap}>
          <View style={styles.ladderHeaderRow}>
            <Text style={styles.sectionHeading}>League Tiers Ladder</Text>
            <Pressable onPress={() => setIsRankModalOpen(true)}>
              <Text style={styles.showMoreLink}>Tier Guide</Text>
            </Pressable>
          </View>

          <View style={styles.ladderCard}>
            {LEAGUE_RANKS.map((rank, index) => {
              const isCurrent = rank.id === currentRank.id;
              const isUnlocked = level >= rank.minLevel;
              const tierSpan = Math.max(1, rank.maxLevel - rank.minLevel + 1);
              const pct = isUnlocked
                ? level > rank.maxLevel
                  ? 100
                  : Math.min(100, Math.round(((level - rank.minLevel + 1) / tierSpan) * 100))
                : 0;

              const crownColors = ['#F5C542', '#CBD5E1', '#D97706'];
              const barColor =
                level > rank.maxLevel
                  ? Colors.success
                  : isCurrent
                  ? Colors.gold
                  : '#3B374C';

              return (
                <Pressable
                  key={rank.id}
                  onPress={() => setIsRankModalOpen(true)}
                  style={[
                    styles.ladderRow,
                    index < LEAGUE_RANKS.length - 1 && styles.ladderRowBorder,
                    isCurrent && styles.ladderRowCurrent,
                  ]}
                >
                  {/* Rank Index / Crown */}
                  <View style={styles.rankCol}>
                    {index < 3 ? (
                      <View
                        style={[
                          styles.crownBadge,
                          {
                            backgroundColor: crownColors[index] + '25',
                            borderColor: crownColors[index],
                          },
                        ]}
                      >
                        <Text style={[styles.crownNum, { color: crownColors[index] }]}>
                          {rank.tierNumber}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.rankNumText}>{rank.tierNumber}</Text>
                    )}
                  </View>

                  {/* Crest Box */}
                  <View
                    style={[
                      styles.crestBox,
                      {
                        borderColor: isUnlocked ? rank.accentColor : Colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.crestEmoji}>{rank.crestEmoji}</Text>
                  </View>

                  {/* Name, Level Req & Progress Bar */}
                  <View style={styles.ladderMid}>
                    <View style={styles.ladderTopLine}>
                      <Text
                        style={[
                          styles.ladderName,
                          isUnlocked && { color: Colors.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {rank.name}
                      </Text>
                      <Text
                        style={[
                          styles.ladderReq,
                          isCurrent && { color: Colors.primary },
                        ]}
                      >
                        {isCurrent ? 'ACTIVE' : `Lv.${rank.minLevel}+`}
                      </Text>
                    </View>

                    <View style={styles.ladderTrack}>
                      <View
                        style={[
                          styles.ladderFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: barColor,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <RankInfoModal
        visible={isRankModalOpen}
        currentLevel={level}
        onClose={() => setIsRankModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingBottom: 90,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 16,
  },
  explainLink: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },

  // Hero Banner
  heroBanner: {
    marginHorizontal: Spacing.md,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: '#37324D',
    gap: 6,
  },
  tierPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  tierPillText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  bannerHeadline: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 17,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  timerText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },

  // Section Wrapper
  sectionWrap: {
    paddingHorizontal: Spacing.md,
    marginTop: 18,
  },
  sectionHeading: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
    marginBottom: 10,
  },

  // Perk Card
  perkCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  perkTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  crestWrap: {
    width: 48,
    height: 48,
    backgroundColor: '#28233C',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#4A4363',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestEmojiLarge: {
    fontSize: 26,
  },
  perkInfo: {
    flex: 1,
  },
  perkTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  perkDesc: {
    color: Colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  perkDivider: {
    height: 1,
    backgroundColor: Colors.divider,
  },
  perkMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  perkMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  perkMetaText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  openGuideBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: '#8B5CF6',
    borderRadius: Radii.sm,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  openGuideBtnText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  // Ladder
  ladderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  showMoreLink: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  ladderCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  ladderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  ladderRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  ladderRowCurrent: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  rankCol: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownNum: {
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },
  rankNumText: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  crestBox: {
    width: 32,
    height: 32,
    backgroundColor: '#28233C',
    borderRadius: Radii.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestEmoji: {
    fontSize: 16,
  },
  ladderMid: {
    flex: 1,
    gap: 4,
  },
  ladderTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ladderName: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  ladderReq: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  ladderTrack: {
    height: 5,
    backgroundColor: '#12101A',
    borderRadius: 3,
    overflow: 'hidden',
  },
  ladderFill: {
    height: '100%',
    borderRadius: 3,
  },
});
