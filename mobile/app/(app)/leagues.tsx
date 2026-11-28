// Monthly Challenge & Leaderboard Screen — Exact Habicat Screenshots 3 & 4 Layout
// "Monthly Challenge" -> Month Banner -> "Choose Challenge" radio list -> "Join Challenge" CTA -> Challenge Details -> Leaderboard Top 10
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PixelFeatherIcon,
  PixelStaffIcon,
  PixelSwordIcon,
} from '../../components/PixelIcons';
import { RankInfoModal } from '../../components/RankInfoModal';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { ProgressDTO, api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';

interface ChallengeOption {
  id: string;
  title: string;
  subtitle: string;
  iconType: 'sword' | 'staff' | 'feather';
  honorReward: number;
}

const CHALLENGES: ChallengeOption[] = [
  {
    id: 'ch_sitting',
    title: 'Bidding Farewell to Prolonged Sitting',
    subtitle: 'Saying goodbye to the chair, stand & stretch daily',
    iconType: 'sword',
    honorReward: 1200,
  },
  {
    id: 'ch_reading',
    title: 'Relishing Daily Reading Time',
    subtitle: 'Bookworm mode activated, intellect & knowledge +1',
    iconType: 'staff',
    honorReward: 1200,
  },
  {
    id: 'ch_diet',
    title: 'Balanced Diet Versatility',
    subtitle: 'Protein, vitamins, minerals... wholesome daily meals',
    iconType: 'feather',
    honorReward: 1200,
  },
];

interface LeaderboardEntry {
  rank: number;
  name: string;
  honor: number;
  avatarEmoji: string;
  barColor: string;
  pct: number;
}

const LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    name: '羅栗 (Hero Emperor)',
    honor: 10966,
    avatarEmoji: '🧙‍♂️',
    barColor: '#F59E0B',
    pct: 100,
  },
  {
    rank: 2,
    name: '전율하는알감자',
    honor: 2447,
    avatarEmoji: '⚔️',
    barColor: '#22C55E',
    pct: 75,
  },
  {
    rank: 3,
    name: 'Zimmer Volkovsky',
    honor: 1897,
    avatarEmoji: '🔮',
    barColor: '#22C55E',
    pct: 60,
  },
  {
    rank: 4,
    name: '亞舞 (Starlight)',
    honor: 677,
    avatarEmoji: '✨',
    barColor: '#F5C542',
    pct: 45,
  },
  {
    rank: 5,
    name: '悩める仔羊案内人',
    honor: 434,
    avatarEmoji: '🛡️',
    barColor: '#F5C542',
    pct: 35,
  },
  {
    rank: 6,
    name: 'Shining Star Guardian',
    honor: 399,
    avatarEmoji: '🌟',
    barColor: '#F5C542',
    pct: 30,
  },
  {
    rank: 7,
    name: 'Sugarteeth',
    honor: 392,
    avatarEmoji: '🍭',
    barColor: '#F5C542',
    pct: 28,
  },
  {
    rank: 8,
    name: 'Irene W',
    honor: 296,
    avatarEmoji: '🏹',
    barColor: '#F5C542',
    pct: 22,
  },
  {
    rank: 9,
    name: '11月の雨',
    honor: 195,
    avatarEmoji: '🌧️',
    barColor: '#F5C542',
    pct: 18,
  },
  {
    rank: 10,
    name: '宇 (Cosmos)',
    honor: 138,
    avatarEmoji: '🌌',
    barColor: '#F5C542',
    pct: 14,
  },
];

export default function LeaguesScreen() {
  const { token } = useAuth();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('ch_reading');
  const [hasJoined, setHasJoined] = useState(false);
  const [isExplainModalOpen, setIsExplainModalOpen] = useState(false);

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

  const handleJoinChallenge = () => {
    setHasJoined(true);
  };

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
        {/* Top Header Bar: Monthly Challenge + Explain (Screenshot 3) */}
        <View style={styles.topHeader}>
          <View style={{ width: 60 }} />
          <Text style={styles.headerTitle}>Monthly Challenge</Text>
          <Pressable
            onPress={() => setIsExplainModalOpen(true)}
            hitSlop={8}
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.explainLink}>Explain</Text>
          </Pressable>
        </View>

        {/* Month Banner: November (Screenshot 3) */}
        <View style={styles.monthBanner}>
          <View style={styles.monthPill}>
            <Text style={styles.monthPillText}>November</Text>
          </View>
          <Text style={styles.bannerHeadline}>
            The Mysterious Ritual of the Night Witch
          </Text>
          <View style={styles.timerRow}>
            <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.timerText}>3 days</Text>
          </View>
        </View>

        {/* Choose Challenge Section (Screenshot 3) */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeading}>Choose Challenge</Text>

          <View style={styles.challengeList}>
            {CHALLENGES.map((ch) => {
              const isSelected = selectedChallengeId === ch.id;
              return (
                <Pressable
                  key={ch.id}
                  onPress={() => setSelectedChallengeId(ch.id)}
                  style={[
                    styles.challengeCard,
                    isSelected && styles.challengeCardSelected,
                  ]}
                >
                  {/* Radio Indicator */}
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                    {isSelected ? <View style={styles.radioDot} /> : null}
                  </View>

                  {/* Text details */}
                  <View style={styles.challengeInfo}>
                    <Text
                      style={[
                        styles.challengeTitle,
                        isSelected && { color: Colors.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {ch.title}
                    </Text>
                    <Text style={styles.challengeSub} numberOfLines={1}>
                      {ch.subtitle}
                    </Text>
                  </View>

                  {/* Pixel Stat Icon */}
                  <View style={styles.statIconBox}>
                    {ch.iconType === 'sword' ? (
                      <PixelSwordIcon size={20} />
                    ) : ch.iconType === 'staff' ? (
                      <PixelStaffIcon size={20} />
                    ) : (
                      <PixelFeatherIcon size={20} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Join Challenge CTA Button */}
          <Pressable
            onPress={handleJoinChallenge}
            disabled={hasJoined}
            style={[
              styles.joinBtn,
              hasJoined && styles.joinBtnJoined,
            ]}
          >
            <Text style={styles.joinBtnText}>
              {hasJoined ? '✓ Joined Challenge (Active)' : 'Join Challenge'}
            </Text>
          </Pressable>
        </View>

        {/* Challenge Details Section (Screenshot 3) */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionHeading}>Challenge Details</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Ionicons name="flag-outline" size={18} color="#C4B5FD" />
              <Text style={styles.detailText}>Earn 1,200 Honor Points</Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="people-outline" size={18} color={Colors.textSecondary} />
              <Text style={styles.detailText}>
                {hasJoined ? '1 challenger (You!)' : '0 challengers'}
              </Text>
            </View>
          </View>
        </View>

        {/* Leaderboard Section (Screenshots 3 & 4) */}
        <View style={styles.sectionWrap}>
          <View style={styles.leaderboardHeader}>
            <Text style={styles.sectionHeading}>Leaderboard</Text>
            <Pressable onPress={() => setIsExplainModalOpen(true)}>
              <Text style={styles.showMoreLink}>Show More</Text>
            </Pressable>
          </View>

          <View style={styles.leaderboardCard}>
            {LEADERBOARD.map((item) => {
              const isFirst = item.rank === 1;
              const isSecond = item.rank === 2;
              const isThird = item.rank === 3;

              return (
                <View key={item.rank} style={styles.leaderboardRow}>
                  {/* Rank / Crown Badge */}
                  <View style={styles.rankCol}>
                    {isFirst ? (
                      <Ionicons name="ribbon" size={20} color="#F59E0B" />
                    ) : isSecond ? (
                      <Ionicons name="ribbon" size={18} color="#CBD5E1" />
                    ) : isThird ? (
                      <Ionicons name="ribbon" size={18} color="#D97706" />
                    ) : (
                      <Text style={styles.rankNumberText}>{item.rank}</Text>
                    )}
                  </View>

                  {/* Pixel Avatar */}
                  <View style={styles.avatarWrap}>
                    <Text style={styles.avatarEmoji}>{item.avatarEmoji}</Text>
                  </View>

                  {/* Player Name, Honor Points & Bar */}
                  <View style={styles.playerInfo}>
                    <View style={styles.playerTopLine}>
                      <Text style={styles.playerName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.playerHonor}>
                        Earned {item.honor} honor
                      </Text>
                    </View>

                    {/* Progress Bar (green or yellow matching screenshot 4) */}
                    <View style={styles.honorTrack}>
                      <View
                        style={[
                          styles.honorFill,
                          {
                            width: `${item.pct}%`,
                            backgroundColor: item.barColor,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Explanation Modal */}
      <Modal
        visible={isExplainModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsExplainModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTopRow}>
              <Text style={styles.modalTitle}>Monthly Challenges</Text>
              <Pressable onPress={() => setIsExplainModalOpen(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalBodyText}>
              Every month a new mythical ritual begins! Select one of the 3 discipline challenges to earn Honor Points.
              {'\n\n'}
              Compete on the global leaderboard against fellow heroes. Completing habits awards +100 Honor points toward the 1,200 goal.
              {'\n\n'}
              ✨ All VIP bonus rewards, accessories, and participation badges are completely unlocked and free!
            </Text>
            <Pressable
              onPress={() => setIsExplainModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseBtnText}>Understood</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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

  // Month Banner
  monthBanner: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  monthPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#242132',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.xs,
    marginBottom: 6,
  },
  monthPillText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  bannerHeadline: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 6,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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

  // Challenge List
  challengeList: {
    gap: 8,
    marginBottom: 12,
  },
  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  challengeCardSelected: {
    borderColor: '#8B5CF6',
    backgroundColor: '#262038',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioCircleActive: {
    borderColor: '#8B5CF6',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8B5CF6',
  },
  challengeInfo: {
    flex: 1,
  },
  challengeTitle: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  challengeSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  statIconBox: {
    marginLeft: 8,
  },
  joinBtn: {
    backgroundColor: '#8B5CF6',
    borderRadius: Radii.sm,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  joinBtnJoined: {
    backgroundColor: '#059669',
    borderColor: '#34D399',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },

  // Details Card
  detailsCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  // Leaderboard
  leaderboardHeader: {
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
  leaderboardCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankCol: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumberText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  avatarWrap: {
    width: 34,
    height: 34,
    backgroundColor: '#29243B',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarEmoji: {
    fontSize: 18,
  },
  playerInfo: {
    flex: 1,
  },
  playerTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  playerName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  playerHonor: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  honorTrack: {
    height: 6,
    backgroundColor: '#12101A',
    borderRadius: 3,
    overflow: 'hidden',
  },
  honorFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#8B5CF6',
    padding: 18,
  },
  modalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 16,
  },
  modalBodyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  modalCloseBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 10,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
});
