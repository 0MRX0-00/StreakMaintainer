import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

async function getStoredItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function setStoredItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export type GearSlot = 'head' | 'upper' | 'lower' | 'back' | 'left' | 'right';
export type ItemType = 'consumable' | 'gear' | 'egg' | 'potion' | 'food';
export type ItemRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export interface InventoryItem {
  id: string;
  name: string;
  type: ItemType;
  slot?: GearSlot;
  rarity: ItemRarity;
  quantity: number;
  description: string;
  statBoost?: {
    str?: number;
    int?: number;
    agi?: number;
    hp?: number;
    mp?: number;
  };
}

export interface Pet {
  id: string;
  name: string;
  species: 'Wolf' | 'Tiger' | 'Dragon' | 'Fox' | 'Panda' | 'Lion' | 'Cactus';
  color: 'Golden' | 'Shadow' | 'Rainbow' | 'Base' | 'Ruby Red';
  emoji: string;
  hunger: number; // 0 to 100
  isMount: boolean;
  equipped: boolean;
}

export interface EquippedGear {
  head: InventoryItem | null;
  upper: InventoryItem | null;
  lower: InventoryItem | null;
  back: InventoryItem | null;
  left: InventoryItem | null;
  right: InventoryItem | null;
}

export interface BossQuest {
  name: string;
  title: string;
  currentHp: number;
  maxHp: number;
  emoji: string;
  rewardGold: number;
  rewardGems: number;
}

export interface PlayerInventoryState {
  gems: number;
  gold: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  isVipUnlocked: boolean;
  equipped: EquippedGear;
  equippedPet: Pet | null;
  items: InventoryItem[];
  pets: Pet[];
  activeBoss: BossQuest;
}

const STORAGE_KEY = 'STREAKUP_INVENTORY_VIP_V2';

const INITIAL_ITEMS: InventoryItem[] = [
  {
    id: 'item_resurrection',
    name: 'Resurrection Card',
    type: 'consumable',
    rarity: 'Epic',
    quantity: 3,
    description: 'Protects your streak from breaking on a missed daily habit.',
  },
  {
    id: 'item_hp_potion',
    name: 'Primary Health Potion',
    type: 'consumable',
    rarity: 'Common',
    quantity: 5,
    description: 'Instantly restores 20 Health Points.',
    statBoost: { hp: 20 },
  },
  {
    id: 'item_mp_potion',
    name: 'Ethereal Mana Potion',
    type: 'consumable',
    rarity: 'Rare',
    quantity: 5,
    description: 'Restores 40 Mana Points for casting class spells.',
    statBoost: { mp: 40 },
  },
  {
    id: 'egg_dragon',
    name: 'Golden Dragon Egg',
    type: 'egg',
    rarity: 'Legendary',
    quantity: 2,
    description: 'A warm dragon egg with glistening golden scales.',
  },
  {
    id: 'potion_golden',
    name: 'Golden Hatching Potion',
    type: 'potion',
    rarity: 'Epic',
    quantity: 2,
    description: 'Combines with any egg to hatch a radiant Golden Pet.',
  },
  {
    id: 'food_honey',
    name: 'Royal Honey Treat',
    type: 'food',
    rarity: 'Uncommon',
    quantity: 10,
    description: 'Feed your pets to raise their strength and evolve into Mounts.',
  },
  {
    id: 'gear_upper_tunic',
    name: 'Adventurer Linen Tunic',
    type: 'gear',
    slot: 'upper',
    rarity: 'Common',
    quantity: 1,
    description: 'Basic lightweight tunic favored by fledgling explorers.',
    statBoost: { hp: 10, str: 2 },
  },
  {
    id: 'gear_lower_pants',
    name: 'Leather Breeches',
    type: 'gear',
    slot: 'lower',
    rarity: 'Common',
    quantity: 1,
    description: 'Sturdy travel trousers with reinforced knees.',
    statBoost: { agi: 2 },
  },
  {
    id: 'gear_head_beret',
    name: 'Top Hat of the Interstellar Hero',
    type: 'gear',
    slot: 'head',
    rarity: 'Epic',
    quantity: 1,
    description: 'An elegant magician top hat adorned with a frosty feather.',
    statBoost: { int: 12, agi: 5 },
  },
  {
    id: 'gear_right_sword',
    name: 'Radiant Crystal Blade',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    quantity: 1,
    description: 'Forged from fallen starlight, glowing with violet arcane aura.',
    statBoost: { str: 18, int: 8 },
  },
  {
    id: 'gear_back_wings',
    name: 'Shadow Dragon Wings',
    type: 'gear',
    slot: 'back',
    rarity: 'Legendary',
    quantity: 1,
    description: 'Obsidian dragon wings that flutter with cosmic energy.',
    statBoost: { str: 15, agi: 20 },
  },
];

const INITIAL_PETS: Pet[] = [
  {
    id: 'pet_wolf_shadow',
    name: 'Shadow Wolf Pup',
    species: 'Wolf',
    color: 'Shadow',
    emoji: '🐺',
    hunger: 60,
    isMount: false,
    equipped: true,
  },
  {
    id: 'pet_dragon_gold',
    name: 'Golden Drake Mount',
    species: 'Dragon',
    color: 'Golden',
    emoji: '🐉',
    hunger: 100,
    isMount: true,
    equipped: false,
  },
  {
    id: 'pet_fox_pink',
    name: 'Cotton Candy Fox',
    species: 'Fox',
    color: 'Rainbow',
    emoji: '🦊',
    hunger: 40,
    isMount: false,
    equipped: false,
  },
];

const DEFAULT_STATE: PlayerInventoryState = {
  gems: 9999, // VIP UNLIMITED GEMS
  gold: 9999, // VIP UNLIMITED GOLD
  hp: 50,
  maxHp: 50,
  mp: 100,
  maxMp: 100,
  isVipUnlocked: true, // Permanent Lifetime VIP free
  equipped: {
    head: null,
    upper: INITIAL_ITEMS[6],
    lower: INITIAL_ITEMS[7],
    back: null,
    left: null,
    right: null,
  },
  equippedPet: INITIAL_PETS[0],
  items: INITIAL_ITEMS,
  pets: INITIAL_PETS,
  activeBoss: {
    name: "The Dread Drag'on",
    title: 'Procrastination Fiend of Mount Sloth',
    currentHp: 280,
    maxHp: 500,
    emoji: '🐲',
    rewardGold: 500,
    rewardGems: 100,
  },
};

const CHEST_LOOT_POOL: Omit<InventoryItem, 'id' | 'quantity'>[] = [
  // --- WEAPONS (Right Slot) ---
  {
    name: 'Radiant Crystal Blade',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    description: 'Forged from fallen starlight, glowing with violet arcane aura.',
    statBoost: { str: 18, int: 8 },
  },
  {
    name: 'Flame Dragon Greatsword',
    type: 'gear',
    slot: 'right',
    rarity: 'Legendary',
    description: 'Forged in magma, radiating scorch trails with every swing.',
    statBoost: { str: 28, hp: 15 },
  },
  {
    name: "Thunder God's Warhammer",
    type: 'gear',
    slot: 'right',
    rarity: 'Legendary',
    description: 'Crackle of cosmic lightning arcs between its heavy golden spurs.',
    statBoost: { str: 32, agi: 5 },
  },
  {
    name: 'Archmage Staff of Whispers',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    description: 'Staff embedded with a sapphire soul-stone pulsing with mana.',
    statBoost: { int: 35, mp: 30 },
  },
  {
    name: 'Celestial Artemis Longbow',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    description: 'Fires spectral arrows woven from moonlight.',
    statBoost: { agi: 24, int: 10 },
  },
  {
    name: 'Shadow Assassin Dagger',
    type: 'gear',
    slot: 'right',
    rarity: 'Rare',
    description: 'Coated in nightshade, silent and razor-sharp.',
    statBoost: { agi: 20, str: 8 },
  },
  {
    name: 'Sunforged Holy Claymore',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    description: 'Infused with dawnlight that blinds procrastinating demons.',
    statBoost: { str: 22, int: 14 },
  },
  {
    name: 'Frostbite Wand of Cinders',
    type: 'gear',
    slot: 'right',
    rarity: 'Uncommon',
    description: 'Dual-element crystal wand carved from glacial volcanic stone.',
    statBoost: { int: 15 },
  },
  {
    name: 'Ancient Obsidian Scythe',
    type: 'gear',
    slot: 'right',
    rarity: 'Legendary',
    description: 'Harvests negative habits with brutal swiftness.',
    statBoost: { str: 26, agi: 18 },
  },

  // --- HEAD GEAR (Head Slot) ---
  {
    name: 'Crown of Celestial Honor',
    type: 'gear',
    slot: 'head',
    rarity: 'Legendary',
    description: 'Gleaming golden crown worn by the realm champion.',
    statBoost: { str: 20, int: 25, agi: 15 },
  },
  {
    name: 'Top Hat of the Interstellar Hero',
    type: 'gear',
    slot: 'head',
    rarity: 'Epic',
    description: 'An elegant magician top hat adorned with a frosty feather.',
    statBoost: { int: 18, agi: 8 },
  },
  {
    name: 'Dark Knight Full Visor Helm',
    type: 'gear',
    slot: 'head',
    rarity: 'Epic',
    description: 'Heavy blackened steel with glowing violet eye slit.',
    statBoost: { hp: 35, str: 14 },
  },
  {
    name: 'Phantom Assassin Hood',
    type: 'gear',
    slot: 'head',
    rarity: 'Rare',
    description: 'Veils the wearer in dark shadows, masking all movements.',
    statBoost: { agi: 22 },
  },
  {
    name: 'Wizard Pointed Hat of Stars',
    type: 'gear',
    slot: 'head',
    rarity: 'Rare',
    description: 'Embroidered with constellations that channel arcane focus.',
    statBoost: { int: 20, mp: 25 },
  },
  {
    name: 'Golden Halo of Enlightenment',
    type: 'gear',
    slot: 'head',
    rarity: 'Legendary',
    description: 'Floating sacred ring granting unbreakable focus and clarity.',
    statBoost: { int: 30, hp: 25, str: 15 },
  },
  {
    name: 'Goggles of the Steampunk Tinkerer',
    type: 'gear',
    slot: 'head',
    rarity: 'Uncommon',
    description: 'Brass magnifying lenses that analyze daily habit patterns.',
    statBoost: { int: 12, agi: 8 },
  },

  // --- UPPER BODY (Upper Slot) ---
  {
    name: 'Dragon Scale Cuirass',
    type: 'gear',
    slot: 'upper',
    rarity: 'Legendary',
    description: 'Impenetrable molten scales that nullify negative habit damage.',
    statBoost: { hp: 50, str: 20 },
  },
  {
    name: 'Royal Velvet Paladin Coat',
    type: 'gear',
    slot: 'upper',
    rarity: 'Epic',
    description: 'Regal violet overcoat with gilded epaulets and silver trim.',
    statBoost: { hp: 35, int: 15, str: 12 },
  },
  {
    name: 'Cybernetic Nano-Armor Vest',
    type: 'gear',
    slot: 'upper',
    rarity: 'Epic',
    description: 'Weave of carbon nanotubes with self-repairing kinetic energy.',
    statBoost: { hp: 40, agi: 16 },
  },
  {
    name: 'Mage Arcane Silk Robe',
    type: 'gear',
    slot: 'upper',
    rarity: 'Rare',
    description: 'Spun from astral silkworms, vastly multiplying spellpower.',
    statBoost: { int: 28, mp: 35 },
  },
  {
    name: 'Chainmail of the Dawn Guard',
    type: 'gear',
    slot: 'upper',
    rarity: 'Rare',
    description: 'Interlocked steel rings blessed by cathedral wardens.',
    statBoost: { hp: 28, str: 10 },
  },
  {
    name: 'Shadow Ninja Shinobi Tunic',
    type: 'gear',
    slot: 'upper',
    rarity: 'Rare',
    description: 'Silent midnight cotton built for swift acrobatic leaps.',
    statBoost: { agi: 25, str: 8 },
  },
  {
    name: 'Phoenix Feather Astral Garb',
    type: 'gear',
    slot: 'upper',
    rarity: 'Legendary',
    description: 'Warm glowing feathers that resurrect fallen habit flames.',
    statBoost: { hp: 45, int: 25, mp: 30 },
  },

  // --- LOWER BODY (Lower Slot) ---
  {
    name: 'Valorous Paladin Greaves',
    type: 'gear',
    slot: 'lower',
    rarity: 'Epic',
    description: 'Heavy plate armor greaves blessed by the dawn order.',
    statBoost: { hp: 30, str: 12 },
  },
  {
    name: 'Boots of the Swift Falcon',
    type: 'gear',
    slot: 'lower',
    rarity: 'Rare',
    description: 'Enchanted winged boots that grant lightning check-in speed.',
    statBoost: { agi: 26 },
  },
  {
    name: 'Shadow Silk Hakama Trousers',
    type: 'gear',
    slot: 'lower',
    rarity: 'Rare',
    description: 'Pleated midnight silk allowing silent fluid combat movements.',
    statBoost: { agi: 22, int: 8 },
  },
  {
    name: 'Dragonhide Reinforced Leggings',
    type: 'gear',
    slot: 'lower',
    rarity: 'Legendary',
    description: 'Sturdy beast hide impervious to exhaustion and laziness.',
    statBoost: { hp: 35, str: 18, agi: 14 },
  },
  {
    name: 'Heavy Steel Fortress Sollerets',
    type: 'gear',
    slot: 'lower',
    rarity: 'Uncommon',
    description: 'Ironclad footwear anchored for steady ground balance.',
    statBoost: { hp: 20, str: 10 },
  },

  // --- BACK GEAR (Back Slot) ---
  {
    name: 'Shadow Dragon Wings',
    type: 'gear',
    slot: 'back',
    rarity: 'Legendary',
    description: 'Obsidian dragon wings that flutter with cosmic energy.',
    statBoost: { str: 15, agi: 22 },
  },
  {
    name: 'Archangel Golden Wings',
    type: 'gear',
    slot: 'back',
    rarity: 'Legendary',
    description: 'Magnificent six-winged seraph plumes radiating divine grace.',
    statBoost: { int: 25, agi: 25, hp: 30 },
  },
  {
    name: 'Cloak of the Midnight Raven',
    type: 'gear',
    slot: 'back',
    rarity: 'Epic',
    description: 'Feathered midnight cloak that billows with starry mist.',
    statBoost: { agi: 20, int: 15 },
  },
  {
    name: 'Crimson Royal Warlord Cape',
    type: 'gear',
    slot: 'back',
    rarity: 'Rare',
    description: 'Heavy scarlet velvet emblazoned with a golden lion sigil.',
    statBoost: { str: 18, hp: 15 },
  },
  {
    name: 'Cybernetic Thruster Jetpack',
    type: 'gear',
    slot: 'back',
    rarity: 'Epic',
    description: 'Dual violet plasma thrusters for rapid task completion.',
    statBoost: { agi: 28 },
  },
  {
    name: 'Glacial Aurora Frost Cape',
    type: 'gear',
    slot: 'back',
    rarity: 'Rare',
    description: 'Woven with northern light aurora ribbons that cool burnout.',
    statBoost: { int: 18, mp: 20 },
  },

  // --- SHIELDS & OFF-HAND (Left Slot) ---
  {
    name: 'Cybernetic Aegis Shield',
    type: 'gear',
    slot: 'left',
    rarity: 'Epic',
    description: 'A forcefield shield pulsing with electric violet barriers.',
    statBoost: { hp: 40, str: 10 },
  },
  {
    name: 'Tower Shield of the Mountain King',
    type: 'gear',
    slot: 'left',
    rarity: 'Legendary',
    description: 'Granite-infused shield that blocks all procrastination attacks.',
    statBoost: { hp: 55, str: 15 },
  },
  {
    name: 'Spellbook of Ancient Runes',
    type: 'gear',
    slot: 'left',
    rarity: 'Epic',
    description: 'Tome containing lost cantrips to auto-restore daily streaks.',
    statBoost: { int: 32, mp: 40 },
  },
  {
    name: 'Mirror Shield of Truth',
    type: 'gear',
    slot: 'left',
    rarity: 'Rare',
    description: 'Polished silver reflects fatigue and boosts mental focus.',
    statBoost: { hp: 25, int: 12 },
  },
  {
    name: 'Emerald Serpent Soul-Orb',
    type: 'gear',
    slot: 'left',
    rarity: 'Epic',
    description: 'Hovering green orb channeling vitality to the hero.',
    statBoost: { hp: 30, int: 20, mp: 25 },
  },

  // --- PET EGGS & POTIONS ---
  {
    name: 'Golden Dragon Egg',
    type: 'egg',
    rarity: 'Legendary',
    description: 'A warm dragon egg with glistening golden scales.',
  },
  {
    name: 'Baby Tiger Egg',
    type: 'egg',
    rarity: 'Epic',
    description: 'A striped egg with a fiery spirit.',
  },
  {
    name: 'Shadow Wolf Egg',
    type: 'egg',
    rarity: 'Epic',
    description: 'A dark obsidian egg that hums with pack loyalty.',
  },
  {
    name: 'Cosmic Star Fox Egg',
    type: 'egg',
    rarity: 'Legendary',
    description: 'An egg reflecting distant nebulas and starlight.',
  },
  {
    name: 'Bamboo Panda Egg',
    type: 'egg',
    rarity: 'Rare',
    description: 'A peaceful egg nestled in sweet bamboo shoots.',
  },
  {
    name: 'Rainbow Hatching Potion',
    type: 'potion',
    rarity: 'Legendary',
    description: 'Hatched pet sparkles with prismatic rainbow aura.',
  },
  {
    name: 'Golden Hatching Potion',
    type: 'potion',
    rarity: 'Epic',
    description: 'Combines with any egg to hatch a radiant Golden Pet.',
  },
  {
    name: 'Obsidian Shadow Potion',
    type: 'potion',
    rarity: 'Epic',
    description: 'Infuses pet with stealthy shadow armor.',
  },

  // --- CONSUMABLES & FOOD ---
  {
    name: 'Resurrection Card',
    type: 'consumable',
    rarity: 'Epic',
    description: 'Protects your habit streak from reset on missed days.',
  },
  {
    name: 'Primary Health Potion',
    type: 'consumable',
    rarity: 'Common',
    description: 'Restores 20 Health Points.',
    statBoost: { hp: 20 },
  },
  {
    name: 'Ethereal Mana Potion',
    type: 'consumable',
    rarity: 'Rare',
    description: 'Restores 40 Mana Points.',
    statBoost: { mp: 40 },
  },
  {
    name: 'Grand Elixir of Immortality',
    type: 'consumable',
    rarity: 'Legendary',
    description: 'Instantly restores full 50 HP and 100 MP!',
    statBoost: { hp: 50, mp: 100 },
  },
  {
    name: 'Golden Clover of Fortune',
    type: 'consumable',
    rarity: 'Uncommon',
    description: 'Doubles all Gold and XP earned for the next 24 hours.',
  },
  {
    name: 'Royal Honey Treat',
    type: 'food',
    rarity: 'Uncommon',
    description: 'Delicious treat that raises companion pet affection by +25%!',
  },
];

let cachedState: PlayerInventoryState = DEFAULT_STATE;
let isLoaded = false;

export async function loadInventoryState(): Promise<PlayerInventoryState> {
  if (isLoaded) return cachedState;
  try {
    const raw = await getStoredItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerInventoryState>;
      cachedState = {
        ...DEFAULT_STATE,
        ...parsed,
        gems: Math.max(9999, parsed.gems ?? 9999),
        gold: Math.max(9999, parsed.gold ?? 9999),
        isVipUnlocked: true,
        equipped: { ...DEFAULT_STATE.equipped, ...(parsed.equipped ?? {}) },
        items: parsed.items ?? DEFAULT_STATE.items,
        pets: parsed.pets ?? DEFAULT_STATE.pets,
        equippedPet: parsed.equippedPet ?? DEFAULT_STATE.equippedPet,
        activeBoss: parsed.activeBoss ?? DEFAULT_STATE.activeBoss,
      };
    }
  } catch {
    cachedState = DEFAULT_STATE;
  }
  isLoaded = true;
  return cachedState;
}

export async function saveInventoryState(state: PlayerInventoryState): Promise<void> {
  cachedState = state;
  try {
    await setStoredItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal fallback
  }
}

/** Attack the active Boss Quest when habits are completed! */
export async function attackBoss(damage = 35): Promise<{
  bossDefeated: boolean;
  newState: PlayerInventoryState;
}> {
  const current = await loadInventoryState();
  const nextHp = Math.max(0, current.activeBoss.currentHp - damage);
  const bossDefeated = nextHp === 0;

  let activeBoss = {
    ...current.activeBoss,
    currentHp: nextHp,
  };

  let gold = current.gold + 25;
  let gems = current.gems;

  if (bossDefeated) {
    gold += current.activeBoss.rewardGold;
    gems += current.activeBoss.rewardGems;
    // Spawn next boss
    activeBoss = {
      name: 'The Procrastination Behemoth',
      title: 'Colossus of the Eternal Later',
      currentHp: 650,
      maxHp: 650,
      emoji: '👹',
      rewardGold: 750,
      rewardGems: 150,
    };
  }

  const newState: PlayerInventoryState = {
    ...current,
    gold,
    gems,
    activeBoss,
  };

  await saveInventoryState(newState);
  return { bossDefeated, newState };
}

/** Hatch a new pet combining an Egg and a Hatching Potion (100% Free VIP!) */
export async function hatchPet(
  species: Pet['species'],
  color: Pet['color'],
  emoji: string
): Promise<{
  pet: Pet;
  newState: PlayerInventoryState;
}> {
  const current = await loadInventoryState();
  const newPet: Pet = {
    id: `pet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${color} ${species} Cub`,
    species,
    color,
    emoji,
    hunger: 30,
    isMount: false,
    equipped: false,
  };

  const newState: PlayerInventoryState = {
    ...current,
    pets: [newPet, ...current.pets],
  };

  await saveInventoryState(newState);
  return { pet: newPet, newState };
}

/** Feed a pet treats to raise affection and evolve to Mount */
export async function feedPet(petId: string): Promise<{
  evolvedToMount: boolean;
  message: string;
  newState: PlayerInventoryState;
}> {
  const current = await loadInventoryState();
  let evolvedToMount = false;
  let message = 'Pet loved the treat! (+20 Affection)';

  const updatedPets = current.pets.map((p) => {
    if (p.id !== petId) return p;
    const nextHunger = Math.min(100, p.hunger + 25);
    const becameMount = !p.isMount && nextHunger >= 100;
    if (becameMount) {
      evolvedToMount = true;
      message = `🎉 Incredible! Your ${p.name} evolved into a Mount!`;
    }
    return {
      ...p,
      hunger: nextHunger,
      isMount: p.isMount || becameMount,
    };
  });

  const equippedPet =
    current.equippedPet?.id === petId
      ? updatedPets.find((p) => p.id === petId) ?? current.equippedPet
      : current.equippedPet;

  const newState: PlayerInventoryState = {
    ...current,
    pets: updatedPets,
    equippedPet,
  };

  await saveInventoryState(newState);
  return { evolvedToMount, message, newState };
}

/** Equip a Pet as companion */
export async function equipPet(petId: string): Promise<PlayerInventoryState> {
  const current = await loadInventoryState();
  const target = current.pets.find((p) => p.id === petId);
  const updatedPets = current.pets.map((p) => ({
    ...p,
    equipped: p.id === petId ? !p.equipped : false,
  }));

  const equippedPet = target && !target.equipped ? target : null;

  const newState: PlayerInventoryState = {
    ...current,
    pets: updatedPets,
    equippedPet,
  };

  await saveInventoryState(newState);
  return newState;
}

/** Free VIP Chest Unboxing */
export async function unboxFreeChest(): Promise<{
  awardedItem: InventoryItem;
  bonusGems: number;
  newState: PlayerInventoryState;
}> {
  const current = await loadInventoryState();
  const template = CHEST_LOOT_POOL[Math.floor(Math.random() * CHEST_LOOT_POOL.length)];
  const bonusGems = 100;

  const newItem: InventoryItem = {
    ...template,
    id: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    quantity: 1,
  };

  let updatedItems: InventoryItem[];
  if (newItem.type === 'consumable' || newItem.type === 'food') {
    const existingIdx = current.items.findIndex(
      (it) => it.name === newItem.name && it.type === newItem.type
    );
    if (existingIdx >= 0) {
      updatedItems = current.items.map((it, idx) =>
        idx === existingIdx ? { ...it, quantity: it.quantity + 1 } : it
      );
    } else {
      updatedItems = [newItem, ...current.items];
    }
  } else {
    updatedItems = [newItem, ...current.items];
  }

  const newState: PlayerInventoryState = {
    ...current,
    gems: current.gems + bonusGems,
    items: updatedItems,
  };

  await saveInventoryState(newState);
  return { awardedItem: newItem, bonusGems, newState };
}

/** Equip a gear item */
export async function equipGear(itemId: string): Promise<PlayerInventoryState> {
  const current = await loadInventoryState();
  const target = current.items.find((it) => it.id === itemId);
  if (!target || target.type !== 'gear' || !target.slot) return current;

  const slot = target.slot;
  const isAlreadyEquipped = current.equipped[slot]?.id === target.id;

  const newEquipped = {
    ...current.equipped,
    [slot]: isAlreadyEquipped ? null : target,
  };

  const newState: PlayerInventoryState = {
    ...current,
    equipped: newEquipped,
  };

  await saveInventoryState(newState);
  return newState;
}

/** Use consumable item */
export async function useConsumable(itemId: string): Promise<{
  success: boolean;
  message: string;
  newState: PlayerInventoryState;
}> {
  const current = await loadInventoryState();
  const target = current.items.find((it) => it.id === itemId);
  if (!target || target.quantity <= 0) {
    return { success: false, message: 'Item not available', newState: current };
  }

  let hp = current.hp;
  let mp = current.mp;
  if (target.statBoost?.hp) {
    hp = Math.min(current.maxHp, hp + target.statBoost.hp);
  }
  if (target.statBoost?.mp) {
    mp = Math.min(current.maxMp, mp + target.statBoost.mp);
  }

  const updatedItems = current.items
    .map((it) => (it.id === itemId ? { ...it, quantity: it.quantity - 1 } : it))
    .filter((it) => it.quantity > 0);

  const newState: PlayerInventoryState = {
    ...current,
    hp,
    mp,
    items: updatedItems,
  };

  await saveInventoryState(newState);
  return {
    success: true,
    message: `Used ${target.name}!`,
    newState,
  };
}
