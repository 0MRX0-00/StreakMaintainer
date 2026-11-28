import * as SecureStore from 'expo-secure-store';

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
    name: 'Baby Tiger Egg',
    type: 'egg',
    rarity: 'Epic',
    description: 'A striped egg with a fiery spirit.',
  },
  {
    name: 'Rainbow Hatching Potion',
    type: 'potion',
    rarity: 'Legendary',
    description: 'Hatched pet sparkles with prismatic aura.',
  },
  {
    name: 'Crown of Celestial Honor',
    type: 'gear',
    slot: 'head',
    rarity: 'Legendary',
    description: 'Gleaming golden crown worn by the realm champion.',
    statBoost: { str: 20, int: 25, agi: 15 },
  },
  {
    name: 'Cybernetic Aegis Shield',
    type: 'gear',
    slot: 'left',
    rarity: 'Epic',
    description: 'A forcefield shield pulsing with electric violet barriers.',
    statBoost: { hp: 40, str: 10 },
  },
  {
    name: 'Archmage Staff of Whispers',
    type: 'gear',
    slot: 'right',
    rarity: 'Epic',
    description: 'Staff embedded with a sapphire soul-stone.',
    statBoost: { int: 35 },
  },
  {
    name: 'Phantom Assassin Cloak',
    type: 'gear',
    slot: 'back',
    rarity: 'Rare',
    description: 'Weaved from midnight silk, granting immense agility.',
    statBoost: { agi: 18 },
  },
];

let cachedState: PlayerInventoryState = DEFAULT_STATE;
let isLoaded = false;

export async function loadInventoryState(): Promise<PlayerInventoryState> {
  if (isLoaded) return cachedState;
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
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
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(state));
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

  const existingIdx = current.items.findIndex(
    (it) => it.name === newItem.name && it.type === newItem.type
  );

  let updatedItems: InventoryItem[];
  if (existingIdx >= 0) {
    updatedItems = current.items.map((it, idx) =>
      idx === existingIdx ? { ...it, quantity: it.quantity + 1 } : it
    );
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
