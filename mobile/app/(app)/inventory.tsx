// Inventory, Equipment & Pets/Mounts Screen — Full Habitica RPG Systems
// Top HUD (Lv, HP, MP, GP Gold, Gems) -> Paperdoll & Gear Slots -> Filter Tabs (incl. Pets & Mounts) -> Free Unbox FAB
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PixelHeroSprite } from '../../components/PixelHeroSprite';
import {
  PixelFeatherIcon,
  PixelGemIcon,
  PixelHeartIcon,
  PixelPotionIcon,
  PixelResurrectionCardIcon,
  PixelSwordIcon,
  PixelUnboxChestIcon,
} from '../../components/PixelIcons';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { useAuth } from '../../services/authContext';
import {
  EquippedGear,
  GearSlot,
  InventoryItem,
  ItemRarity,
  Pet,
  PlayerInventoryState,
  equipGear,
  equipPet,
  feedPet,
  hatchPet,
  loadInventoryState,
  unboxFreeChest,
  useConsumable,
} from '../../services/inventoryService';

type TabCategory =
  | 'Consumable'
  | 'Head'
  | 'Upper'
  | 'Lower'
  | 'Back'
  | 'Left'
  | 'Right'
  | 'Pets & Mounts';

const TABS: TabCategory[] = [
  'Consumable',
  'Head',
  'Upper',
  'Lower',
  'Back',
  'Left',
  'Right',
  'Pets & Mounts',
];

function getRarityColor(rarity: ItemRarity): string {
  switch (rarity) {
    case 'Legendary':
      return '#F59E0B';
    case 'Epic':
      return '#818CF8';
    case 'Rare':
      return '#38BDF8';
    case 'Uncommon':
      return '#34D399';
    default:
      return '#E2E8F0';
  }
}

export default function InventoryScreen() {
  const { selectedAvatar } = useAuth();
  const [invState, setInvState] = useState<PlayerInventoryState | null>(null);
  const [selectedTab, setSelectedTab] = useState<TabCategory>('Consumable');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Unboxing Modal State
  const [isUnboxModalOpen, setIsUnboxModalOpen] = useState(false);
  const [isOpeningChest, setIsOpeningChest] = useState(false);
  const [awardedLoot, setAwardedLoot] = useState<{
    item: InventoryItem;
    bonusGems: number;
  } | null>(null);

  // Pet Hatching Modal State
  const [isHatchModalOpen, setIsHatchModalOpen] = useState(false);

  const refreshState = useCallback(async () => {
    const s = await loadInventoryState();
    setInvState(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshState();
    }, [refreshState])
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleEquipGear = async (itemId: string) => {
    const updated = await equipGear(itemId);
    setInvState(updated);
    showToast('Equipment updated!');
  };

  const handleUseItem = async (itemId: string) => {
    const res = await useConsumable(itemId);
    setInvState(res.newState);
    showToast(res.message);
  };

  const handleEquipPet = async (petId: string) => {
    const updated = await equipPet(petId);
    setInvState(updated);
    showToast('Companion pet updated!');
  };

  const handleFeedPet = async (petId: string) => {
    const res = await feedPet(petId);
    setInvState(res.newState);
    showToast(res.message);
  };

  const handleHatchPet = async (
    species: Pet['species'],
    color: Pet['color'],
    emoji: string
  ) => {
    const res = await hatchPet(species, color, emoji);
    setInvState(res.newState);
    setIsHatchModalOpen(false);
    showToast(`✨ Hatched a new ${res.pet.name}!`);
  };

  const handleTriggerUnbox = async () => {
    setIsOpeningChest(true);
    try {
      await new Promise((r) => setTimeout(r, 650));
      const res = await unboxFreeChest();
      setInvState(res.newState);
      setAwardedLoot({ item: res.awardedItem, bonusGems: res.bonusGems });
    } finally {
      setIsOpeningChest(false);
    }
  };

  const filteredItems = (invState?.items ?? []).filter((it) => {
    if (selectedTab === 'Consumable') {
      return it.type === 'consumable' || it.type === 'egg' || it.type === 'potion' || it.type === 'food';
    }
    const slotKey = selectedTab.toLowerCase() as GearSlot;
    return it.type === 'gear' && it.slot === slotKey;
  });

  const equipped = invState?.equipped;
  const equippedPet = invState?.equippedPet;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Top 4-Item RPG HUD: Lv, HP, MP, Gold GP, Gems */}
      <View style={styles.topHud}>
        <View style={styles.hudItem}>
          <Ionicons name="ribbon" size={17} color="#F5C542" />
          <Text style={styles.hudText}>Lv.1</Text>
        </View>
        <View style={styles.hudItem}>
          <PixelHeartIcon size={17} />
          <Text style={styles.hudText}>
            {invState?.hp ?? 50}/{invState?.maxHp ?? 50}
          </Text>
        </View>
        <View style={styles.hudItem}>
          <Ionicons name="sparkles" size={16} color="#38BDF8" />
          <Text style={[styles.hudText, { color: '#38BDF8' }]}>
            {invState?.mp ?? 100} MP
          </Text>
        </View>
        <View style={styles.hudItem}>
          <Ionicons name="cash-outline" size={16} color="#FBBF24" />
          <Text style={[styles.hudText, { color: '#FBBF24' }]}>
            {invState?.gold ?? 9999} GP
          </Text>
        </View>
        <View style={styles.hudItem}>
          <PixelGemIcon size={16} />
          <Text style={styles.hudText}>{invState?.gems ?? 9999}</Text>
        </View>
      </View>

      {/* Free Lifetime VIP Banner */}
      <View style={styles.freeVipTag}>
        <Ionicons name="sparkles" size={13} color="#FBBF24" />
        <Text style={styles.freeVipTagText}>
          HABITICA REA VIP UNLOCKED · ALL PETS, GEAR & UNBOXING 100% FREE
        </Text>
      </View>

      {toastMessage ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={async () => {
              setIsRefreshing(true);
              await refreshState();
              setIsRefreshing(false);
            }}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Character Paperdoll & 6 Gear Slots Card */}
        <View style={styles.paperdollCard}>
          {/* Left: Pixel Hero Sprite & Equipped Companion Pet */}
          <View style={styles.heroBox}>
            <PixelHeroSprite
              gender={selectedAvatar ?? 'male'}
              stage="Warrior"
              size={105}
              equipped={invState?.equipped}
            />
            {equippedPet ? (
              <View style={styles.petCompanionBadge}>
                <Text style={styles.petCompanionEmoji}>{equippedPet.emoji}</Text>
                <Text style={styles.petCompanionName} numberOfLines={1}>
                  {equippedPet.name}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Right: 6 Gear Slots Grid */}
          <View style={styles.slotsGrid}>
            <View style={styles.slotsRow}>
              {/* Head */}
              <Pressable
                onPress={() => setSelectedTab('Head')}
                style={[styles.gearSlot, equipped?.head && styles.gearSlotEquipped]}
              >
                {equipped?.head ? (
                  <Ionicons name="shield-outline" size={20} color="#F5C542" />
                ) : (
                  <Text style={styles.gearSlotLabel}>Head</Text>
                )}
              </Pressable>

              {/* Upper */}
              <Pressable
                onPress={() => setSelectedTab('Upper')}
                style={[styles.gearSlot, equipped?.upper && styles.gearSlotEquipped]}
              >
                {equipped?.upper ? (
                  <Ionicons name="shirt-outline" size={20} color="#34D399" />
                ) : (
                  <Text style={styles.gearSlotLabel}>Upper</Text>
                )}
              </Pressable>

              {/* Lower */}
              <Pressable
                onPress={() => setSelectedTab('Lower')}
                style={[styles.gearSlot, equipped?.lower && styles.gearSlotEquipped]}
              >
                {equipped?.lower ? (
                  <Ionicons name="walk-outline" size={20} color="#38BDF8" />
                ) : (
                  <Text style={styles.gearSlotLabel}>Lower</Text>
                )}
              </Pressable>
            </View>

            <View style={styles.slotsRow}>
              {/* Back */}
              <Pressable
                onPress={() => setSelectedTab('Back')}
                style={[styles.gearSlot, equipped?.back && styles.gearSlotEquipped]}
              >
                {equipped?.back ? (
                  <Ionicons name="planet-outline" size={20} color="#C084FC" />
                ) : (
                  <Text style={styles.gearSlotLabel}>Back</Text>
                )}
              </Pressable>

              {/* Left */}
              <Pressable
                onPress={() => setSelectedTab('Left')}
                style={[styles.gearSlot, equipped?.left && styles.gearSlotEquipped]}
              >
                {equipped?.left ? (
                  <Ionicons name="shield" size={20} color="#38BDF8" />
                ) : (
                  <Text style={styles.gearSlotLabel}>Left</Text>
                )}
              </Pressable>

              {/* Right */}
              <Pressable
                onPress={() => setSelectedTab('Right')}
                style={[styles.gearSlot, equipped?.right && styles.gearSlotEquipped]}
              >
                {equipped?.right ? (
                  <PixelSwordIcon size={20} />
                ) : (
                  <Text style={styles.gearSlotLabel}>Right</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>

        {/* Filter Tabs Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsStrip}
        >
          {TABS.map((tab) => {
            const isActive = selectedTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setSelectedTab(tab)}
                style={[styles.tabChip, isActive && styles.tabChipActive]}
              >
                <Text style={[styles.tabChipText, isActive && styles.tabChipTextActive]}>
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tab Content: Pets & Mounts */}
        {selectedTab === 'Pets & Mounts' ? (
          <View style={styles.petsContainer}>
            <View style={styles.petsHeaderRow}>
              <Text style={styles.petsSectionTitle}>Habitica Pets & Mounts</Text>
              <Pressable
                onPress={() => setIsHatchModalOpen(true)}
                style={styles.hatchPetBtn}
              >
                <Ionicons name="sparkles" size={14} color="#FFF" />
                <Text style={styles.hatchPetBtnText}>Hatch New Pet (Free)</Text>
              </Pressable>
            </View>

            <View style={styles.petsGrid}>
              {(invState?.pets ?? []).map((pet) => {
                const isEquipped = invState?.equippedPet?.id === pet.id;
                return (
                  <View key={pet.id} style={styles.petCard}>
                    <View style={styles.petEmojiWrap}>
                      <Text style={styles.petEmojiText}>{pet.emoji}</Text>
                    </View>
                    <Text style={styles.petCardName} numberOfLines={1}>
                      {pet.name}
                    </Text>
                    <View style={styles.petBadgeRow}>
                      <View
                        style={[
                          styles.petRoleBadge,
                          pet.isMount && styles.petMountBadge,
                        ]}
                      >
                        <Text style={styles.petRoleBadgeText}>
                          {pet.isMount ? 'Mount 🦄' : 'Pet 🐾'}
                        </Text>
                      </View>
                      <Text style={styles.petAffectionText}>
                        Affection: {pet.hunger}%
                      </Text>
                    </View>

                    {/* Affection Progress Bar */}
                    <View style={styles.affectionTrack}>
                      <View
                        style={[
                          styles.affectionFill,
                          { width: `${pet.hunger}%` },
                        ]}
                      />
                    </View>

                    <View style={styles.petActionsRow}>
                      <Pressable
                        onPress={() => handleFeedPet(pet.id)}
                        style={styles.feedBtn}
                      >
                        <Text style={styles.feedBtnText}>🍖 Feed</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleEquipPet(pet.id)}
                        style={[
                          styles.companionBtn,
                          isEquipped && styles.companionBtnActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.companionBtnText,
                            isEquipped && styles.companionBtnTextActive,
                          ]}
                        >
                          {isEquipped ? 'Active' : 'Equip'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          /* Gear & Consumables Items List */
          <View style={styles.itemsList}>
            {filteredItems.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  No {selectedTab.toLowerCase()} items yet.
                </Text>
                <Pressable
                  onPress={() => setIsUnboxModalOpen(true)}
                  style={styles.emptyUnboxBtn}
                >
                  <Text style={styles.emptyUnboxBtnText}>Unbox Free Chest</Text>
                </Pressable>
              </View>
            ) : (
              filteredItems.map((item) => {
                const isEquipped =
                  item.type === 'gear' &&
                  item.slot &&
                  equipped?.[item.slot]?.id === item.id;

                return (
                  <View key={item.id} style={styles.itemRow}>
                    <View style={styles.itemIconWrap}>
                      {item.name.includes('Resurrection') ? (
                        <PixelResurrectionCardIcon size={30} />
                      ) : item.name.includes('Potion') ? (
                        <PixelPotionIcon size={30} />
                      ) : item.type === 'egg' ? (
                        <Ionicons name="egg-outline" size={26} color="#FBBF24" />
                      ) : item.slot === 'right' ? (
                        <PixelSwordIcon size={26} />
                      ) : item.slot === 'left' ? (
                        <Ionicons name="shield-outline" size={24} color="#38BDF8" />
                      ) : (
                        <Ionicons name="shirt-outline" size={24} color="#C4B5FD" />
                      )}
                    </View>

                    <View style={styles.itemInfo}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        {item.quantity > 1 ? (
                          <Text style={styles.itemQuantity}> x {item.quantity}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.itemDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>

                    <View style={styles.itemActionCol}>
                      <Text
                        style={[
                          styles.rarityText,
                          { color: getRarityColor(item.rarity) },
                        ]}
                      >
                        {item.rarity}
                      </Text>

                      {item.type === 'consumable' || item.type === 'food' ? (
                        <Pressable
                          onPress={() => handleUseItem(item.id)}
                          style={styles.useBtn}
                        >
                          <Text style={styles.useBtnText}>Use</Text>
                        </Pressable>
                      ) : item.type === 'gear' ? (
                        <Pressable
                          onPress={() => handleEquipGear(item.id)}
                          style={[
                            styles.equipBtn,
                            isEquipped && styles.equipBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.equipBtnText,
                              isEquipped && styles.equipBtnTextActive,
                            ]}
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Bottom-Right Purple Unbox Button */}
      <Pressable
        onPress={() => {
          setAwardedLoot(null);
          setIsUnboxModalOpen(true);
        }}
        style={({ pressed }) => [
          styles.unboxFab,
          pressed && { transform: [{ translateY: 2 }], opacity: 0.9 },
        ]}
      >
        <PixelUnboxChestIcon size={28} />
        <Text style={styles.unboxFabText}>Unbox</Text>
      </Pressable>

      {/* Free VIP Chest Unboxing Modal */}
      <Modal
        visible={isUnboxModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsUnboxModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.unboxModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Habitica Mystery Loot Chest</Text>
              <Pressable
                onPress={() => setIsUnboxModalOpen(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.freeNoticeBanner}>
              <Ionicons name="gift-outline" size={16} color="#34D399" />
              <Text style={styles.freeNoticeText}>
                100% Free VIP Perk · Unlimited Unboxing Active!
              </Text>
            </View>

            {awardedLoot ? (
              <View style={styles.lootResultBox}>
                <Text style={styles.congratsText}>✨ YOU ACQUIRED ✨</Text>
                <View style={styles.lootIconLarge}>
                  {awardedLoot.item.name.includes('Resurrection') ? (
                    <PixelResurrectionCardIcon size={52} />
                  ) : awardedLoot.item.name.includes('Potion') ? (
                    <PixelPotionIcon size={52} />
                  ) : (
                    <PixelSwordIcon size={48} />
                  )}
                </View>
                <Text style={styles.lootName}>{awardedLoot.item.name}</Text>
                <Text
                  style={[
                    styles.lootRarity,
                    { color: getRarityColor(awardedLoot.item.rarity) },
                  ]}
                >
                  [{awardedLoot.item.rarity}]
                </Text>
                <Text style={styles.lootDesc}>{awardedLoot.item.description}</Text>

                <View style={styles.gemRewardRow}>
                  <PixelGemIcon size={18} />
                  <Text style={styles.gemRewardText}>
                    +{awardedLoot.bonusGems} Free Gems Awarded!
                  </Text>
                </View>

                <Pressable
                  onPress={handleTriggerUnbox}
                  style={styles.openAgainBtn}
                >
                  <Text style={styles.openAgainBtnText}>Unbox Another Chest (Free)</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.chestIdleBox}>
                <PixelUnboxChestIcon size={64} />
                <Text style={styles.idlePrompt}>
                  Open this chest to receive random Rare, Epic, or Legendary equipment, pet eggs, and free gems!
                </Text>

                <Pressable
                  onPress={handleTriggerUnbox}
                  disabled={isOpeningChest}
                  style={[
                    styles.primaryOpenBtn,
                    isOpeningChest && { opacity: 0.6 },
                  ]}
                >
                  {isOpeningChest ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryOpenBtnText}>Open Chest Now</Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Free Pet Hatching Modal */}
      <Modal
        visible={isHatchModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsHatchModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.unboxModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Hatch a Companion Pet</Text>
              <Pressable onPress={() => setIsHatchModalOpen(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={styles.hatchPromptText}>
              Select an egg to hatch immediately using your unlimited VIP potions:
            </Text>

            <View style={styles.hatchOptionList}>
              {[
                { species: 'Dragon' as const, color: 'Golden' as const, emoji: '🐉', name: 'Golden Dragon' },
                { species: 'Wolf' as const, color: 'Shadow' as const, emoji: '🐺', name: 'Shadow Wolf' },
                { species: 'Tiger' as const, color: 'Ruby Red' as const, emoji: '🐯', name: 'Ruby Tiger' },
                { species: 'Fox' as const, color: 'Rainbow' as const, emoji: '🦊', name: 'Rainbow Fox' },
                { species: 'Panda' as const, color: 'Base' as const, emoji: '🐼', name: 'Bamboo Panda' },
              ].map((opt) => (
                <Pressable
                  key={opt.name}
                  onPress={() => handleHatchPet(opt.species, opt.color, opt.emoji)}
                  style={styles.hatchOptionRow}
                >
                  <Text style={styles.hatchOptionEmoji}>{opt.emoji}</Text>
                  <Text style={styles.hatchOptionName}>{opt.name}</Text>
                  <Text style={styles.hatchFreePill}>Hatch Free</Text>
                </Pressable>
              ))}
            </View>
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
    paddingBottom: 100,
  },
  topHud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  hudItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  hudText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 12,
  },
  freeVipTag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.3)',
  },
  freeVipTagText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  toast: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    zIndex: 99,
  },
  toastText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  // Paperdoll Card
  paperdollCard: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.md,
    marginHorizontal: Spacing.md,
    marginTop: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  heroBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petCompanionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E1B2B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: '#8B5CF6',
    marginTop: 6,
  },
  petCompanionEmoji: {
    fontSize: 14,
  },
  petCompanionName: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 10,
    maxWidth: 80,
  },
  slotsGrid: {
    flex: 1.2,
    gap: 10,
  },
  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  gearSlot: {
    width: 44,
    height: 44,
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearSlotEquipped: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  gearSlotLabel: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },

  // Tabs Strip
  tabsStrip: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    marginTop: 16,
    marginBottom: 12,
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: '#1E1B2B',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabChipActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#A78BFA',
  },
  tabChipText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  tabChipTextActive: {
    color: '#FFFFFF',
  },

  // Pets Section
  petsContainer: {
    paddingHorizontal: Spacing.md,
    gap: 12,
  },
  petsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  petsSectionTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  hatchPetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.xs,
  },
  hatchPetBtnText: {
    color: '#FFF',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  petsGrid: {
    gap: 10,
  },
  petCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  petEmojiWrap: {
    width: 44,
    height: 44,
    backgroundColor: '#2A243D',
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petEmojiText: {
    fontSize: 24,
  },
  petCardName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  petBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  petRoleBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  petMountBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.25)',
  },
  petRoleBadgeText: {
    color: '#38BDF8',
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },
  petAffectionText: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  affectionTrack: {
    height: 6,
    backgroundColor: '#12101A',
    borderRadius: 3,
    overflow: 'hidden',
  },
  affectionFill: {
    height: '100%',
    backgroundColor: '#EC4899',
    borderRadius: 3,
  },
  petActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  feedBtn: {
    flex: 1,
    backgroundColor: '#374151',
    paddingVertical: 7,
    borderRadius: Radii.xs,
    alignItems: 'center',
  },
  feedBtnText: {
    color: '#FFF',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  companionBtn: {
    flex: 1,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: '#8B5CF6',
    paddingVertical: 7,
    borderRadius: Radii.xs,
    alignItems: 'center',
  },
  companionBtnActive: {
    backgroundColor: '#8B5CF6',
  },
  companionBtnText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  companionBtnTextActive: {
    color: '#FFF',
  },

  // Items List
  itemsList: {
    paddingHorizontal: Spacing.md,
    gap: 10,
  },
  emptyState: {
    backgroundColor: Colors.cardBackground,
    padding: 24,
    borderRadius: Radii.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
    marginBottom: 12,
  },
  emptyUnboxBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  emptyUnboxBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  itemRow: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  itemIconWrap: {
    width: 44,
    height: 44,
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  itemQuantity: {
    color: '#A78BFA',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  itemDesc: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  itemActionCol: {
    alignItems: 'flex-end',
    gap: 6,
    marginLeft: 8,
  },
  rarityText: {
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  useBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.xs,
  },
  useBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  equipBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.xs,
  },
  equipBtnActive: {
    backgroundColor: Colors.primary,
  },
  equipBtnText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  equipBtnTextActive: {
    color: '#FFFFFF',
  },

  // Floating Bottom-Right Purple Unbox Button
  unboxFab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    backgroundColor: '#8B5CF6',
    borderWidth: 2,
    borderColor: '#C4B5FD',
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  unboxFabText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 10,
    marginTop: 2,
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  unboxModalCard: {
    width: '100%',
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
    padding: 18,
  },
  modalHeader: {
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
  freeNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    padding: 8,
    borderRadius: Radii.sm,
    marginBottom: 16,
  },
  freeNoticeText: {
    color: '#34D399',
    fontFamily: Fonts.pixel,
    fontSize: 11,
    flex: 1,
  },
  chestIdleBox: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 14,
  },
  idlePrompt: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  primaryOpenBtn: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  primaryOpenBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  lootResultBox: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  congratsText: {
    color: '#F5C542',
    fontFamily: Fonts.pixelHud,
    fontSize: 12,
    letterSpacing: 1,
  },
  lootIconLarge: {
    width: 72,
    height: 72,
    backgroundColor: '#2D2940',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  lootName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },
  lootRarity: {
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  lootDesc: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  gemRewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.xs,
    marginTop: 6,
  },
  gemRewardText: {
    color: '#22D3EE',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  openAgainBtn: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radii.sm,
    marginTop: 10,
  },
  openAgainBtnText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  // Hatching Modal
  hatchPromptText: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginBottom: 12,
  },
  hatchOptionList: {
    gap: 8,
  },
  hatchOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#242132',
    padding: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hatchOptionEmoji: {
    fontSize: 22,
    marginRight: 10,
  },
  hatchOptionName: {
    flex: 1,
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  hatchFreePill: {
    backgroundColor: '#059669',
    color: '#FFF',
    fontFamily: Fonts.pixel,
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.xs,
    overflow: 'hidden',
  },
});
