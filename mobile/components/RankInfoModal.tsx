import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LEAGUE_RANKS, getLeagueRank, getNextLeagueRank } from './RankSystem';
import { Colors, Fonts, Radii, Spacing } from './Theme';

interface RankInfoModalProps {
  visible: boolean;
  currentLevel: number;
  onClose: () => void;
}

export function RankInfoModal({
  visible,
  currentLevel,
  onClose,
}: RankInfoModalProps) {
  const currentRank = getLeagueRank(currentLevel);
  const nextRank = getNextLeagueRank(currentLevel);
  const levelsNeeded = nextRank ? nextRank.minLevel - currentLevel : 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* CoC-Style Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.trophyBadge}>
                <Ionicons name="trophy" size={20} color="#FBBF24" />
              </View>
              <View>
                <Text style={styles.headerTitle}>LEAGUES & RANKS</Text>
                <Text style={styles.headerSub}>Clash of Habits League Roster</Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && { opacity: 0.7 },
              ]}
              accessibilityLabel="Close league info"
            >
              <Ionicons name="close" size={20} color={Colors.textPrimary} />
            </Pressable>
          </View>

          {/* Current Rank Spotlight Card */}
          <View
            style={[
              styles.currentSpotlight,
              {
                borderColor: currentRank.accentColor,
                backgroundColor: currentRank.badgeBg,
              },
            ]}
          >
            <View style={styles.spotlightTop}>
              <View
                style={[
                  styles.spotlightCrest,
                  { borderColor: currentRank.accentColor },
                ]}
              >
                <Text style={styles.spotlightEmoji}>{currentRank.crestEmoji}</Text>
              </View>
              <View style={styles.spotlightDetails}>
                <View style={styles.currentTagRow}>
                  <View style={styles.currentTag}>
                    <Text style={styles.currentTagText}>YOUR CURRENT LEAGUE</Text>
                  </View>
                </View>
                <Text style={[styles.spotlightName, { color: currentRank.accentColor }]}>
                  {currentRank.name}
                </Text>
                <Text style={styles.spotlightTitle}>{currentRank.title} • Hero Level {currentLevel}</Text>
              </View>
            </View>

            {nextRank ? (
              <View style={styles.nextRankBar}>
                <Ionicons name="arrow-up-circle" size={16} color="#34D399" />
                <Text style={styles.nextRankText}>
                  <Text style={{ fontWeight: '700', color: '#34D399' }}>
                    {levelsNeeded} {levelsNeeded === 1 ? 'level' : 'levels'}
                  </Text>{' '}
                  to promote to {nextRank.name} ({nextRank.crestEmoji})
                </Text>
              </View>
            ) : (
              <View style={styles.nextRankBar}>
                <Ionicons name="sparkles" size={16} color="#FBBF24" />
                <Text style={styles.nextRankText}>
                  You have reached the pinnacle of habit mastery!
                </Text>
              </View>
            )}
          </View>

          {/* All Leagues Scrollable List */}
          <Text style={styles.listHeading}>ALL LEAGUE TIERS</Text>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {LEAGUE_RANKS.map((rank) => {
              const isCurrent = rank.id === currentRank.id;
              const isUnlocked = currentLevel >= rank.minLevel;

              return (
                <View
                  key={rank.id}
                  style={[
                    styles.rankRowCard,
                    isCurrent && {
                      borderColor: rank.accentColor,
                      borderWidth: 2,
                      backgroundColor: rank.badgeBg,
                    },
                    !isUnlocked && styles.rankRowCardLocked,
                  ]}
                >
                  {/* Left Crest */}
                  <View
                    style={[
                      styles.rankCrestWrap,
                      { borderColor: isUnlocked ? rank.accentColor : Colors.border },
                    ]}
                  >
                    <Text style={styles.rankEmoji}>{rank.crestEmoji}</Text>
                  </View>

                  {/* Middle Info */}
                  <View style={styles.rankInfo}>
                    <View style={styles.nameHeaderRow}>
                      <Text
                        style={[
                          styles.rankName,
                          isUnlocked && { color: rank.accentColor },
                        ]}
                      >
                        {rank.name}
                      </Text>
                      {isCurrent ? (
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>YOU</Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.rankRole}>{rank.title}</Text>
                    <Text style={styles.rankDesc}>{rank.description}</Text>

                    {/* Perk Tag */}
                    <View style={styles.perkTag}>
                      <Ionicons
                        name="gift-outline"
                        size={12}
                        color={isUnlocked ? rank.accentColor : Colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.perkText,
                          isUnlocked && { color: rank.accentColor },
                        ]}
                      >
                        {rank.perk}
                      </Text>
                    </View>
                  </View>

                  {/* Right Level Requirement Badge */}
                  <View style={styles.levelBadgeCol}>
                    <View
                      style={[
                        styles.reqBadge,
                        isUnlocked
                          ? { borderColor: rank.accentColor, backgroundColor: 'rgba(255,255,255,0.04)' }
                          : styles.reqBadgeLocked,
                      ]}
                    >
                      {isUnlocked ? (
                        <Text
                          style={[
                            styles.reqBadgeText,
                            { color: rank.accentColor },
                          ]}
                        >
                          LVL {rank.minLevel}+
                        </Text>
                      ) : (
                        <View style={styles.lockedRow}>
                          <Ionicons name="lock-closed" size={12} color={Colors.textSecondary} />
                          <Text style={styles.lockedText}>LVL {rank.minLevel}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Bottom Close Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.dismissBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.dismissBtnText}>Got It!</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 11, 31, 0.82)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trophyBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 18,
  },
  headerSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentSpotlight: {
    borderRadius: Radii.md,
    borderWidth: 1.5,
    padding: 14,
    marginTop: 16,
    marginBottom: 14,
  },
  spotlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  spotlightCrest: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#100B1F',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlightEmoji: {
    fontSize: 28,
  },
  spotlightDetails: {
    flex: 1,
  },
  currentTagRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  currentTag: {
    backgroundColor: '#34D399',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentTagText: {
    color: '#064E3B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  spotlightName: {
    fontSize: 18,
    fontWeight: '800',
  },
  spotlightTitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  nextRankBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 10,
  },
  nextRankText: {
    color: Colors.textPrimary,
    fontSize: 12,
    flex: 1,
  },
  listHeading: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 4,
  },
  scrollView: {
    flexGrow: 0,
    maxHeight: 320,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 10,
  },
  rankRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#170E28',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#2D1E4A',
    padding: 12,
    gap: 12,
  },
  rankRowCardLocked: {
    opacity: 0.55,
  },
  rankCrestWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#100B1F',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankEmoji: {
    fontSize: 22,
  },
  rankInfo: {
    flex: 1,
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rankName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  activePill: {
    backgroundColor: '#34D399',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  activePillText: {
    color: '#064E3B',
    fontSize: 9,
    fontWeight: '900',
  },
  rankRole: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  rankDesc: {
    color: '#7E7399',
    fontSize: 11,
    marginTop: 3,
    lineHeight: 14,
  },
  perkTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  perkText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  levelBadgeCol: {
    alignItems: 'flex-end',
  },
  reqBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  reqBadgeLocked: {
    borderColor: '#342654',
    backgroundColor: '#130B22',
  },
  reqBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockedText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  dismissBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  dismissBtnText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
