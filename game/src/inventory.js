// The Last Lighthouse Keeper — inventory.
// One job: the satchel model (what Maren carries, what is selected) and the
// table of use/combine rules the story allows. Puzzle logic lives in
// puzzle.js; this file only says which pairings are real and which are not.

import { ITEM_KEY, ITEM_LANTERN, ITEM_OILCAN, ITEM_ROPE, ITEM_MATCHES } from './config.js';

// Every item Maren can carry, with the name and hint the HUD shows.
export const ITEM_DEFS = {
  [ITEM_KEY]: {
    id: ITEM_KEY,
    name: 'Brass Key',
    short: 'Key',
    hint: 'Opens the storeroom door and the rusted chest.',
  },
  [ITEM_LANTERN]: {
    id: ITEM_LANTERN,
    name: 'Oil Lantern',
    short: 'Lantern',
    hint: 'Empty until filled with a full can of oil.',
  },
  [ITEM_OILCAN]: {
    id: ITEM_OILCAN,
    name: 'Oil Can',
    short: 'Oil Can',
    hint: 'A full can of lamp oil, for the lantern.',
  },
  [ITEM_ROPE]: {
    id: ITEM_ROPE,
    name: 'Coil of Rope',
    short: 'Rope',
    hint: 'Bram\u2019s boat line frayed last winter. He would trade for this.',
  },
  [ITEM_MATCHES]: {
    id: ITEM_MATCHES,
    name: 'Storm Matches',
    short: 'Matches',
    hint: 'Bram\u2019s matches, dry even in a gale. For the great lamp.',
  },
};

// The name the strip shows: the lantern renames itself once it is filled.
export function displayName(itemId, flags) {
  if (itemId === ITEM_LANTERN && flags.lanternFilled) return 'Filled Lantern';
  return ITEM_DEFS[itemId].name;
}

// --- The satchel ----------------------------------------------------------

export function createInventory() {
  return { items: [], selected: null };
}

export function hasItem(inv, itemId) {
  return inv.items.includes(itemId);
}

export function addItem(inv, itemId) {
  if (!hasItem(inv, itemId)) inv.items.push(itemId);
  return inv;
}

export function removeItem(inv, itemId) {
  inv.items = inv.items.filter((i) => i !== itemId);
  if (inv.selected === itemId) inv.selected = null;
  return inv;
}

export function selectItem(inv, itemId) {
  if (itemId === null || hasItem(inv, itemId)) inv.selected = itemId;
  return inv;
}

// --- Use / combine rules --------------------------------------------------
// Each rule names the item, the target hotspot it belongs on, and the
// effect id puzzle.js will carry out. A pairing with no rule is a wrong use:
// the game answers with a story hint, never a crash.

export const USE_RULES = [
  { item: ITEM_KEY, target: 'storeroomDoor', effect: 'unlockStoreroom' },
  { item: ITEM_KEY, target: 'chest', effect: 'openChest' },
  { item: ITEM_OILCAN, target: 'lantern', effect: 'fillLantern' },
  { item: ITEM_ROPE, target: 'bram', effect: 'giveRope' },
  { item: ITEM_MATCHES, target: 'lamp', effect: 'lightLamp' },
];

export function findUseRule(itemId, targetId) {
  return USE_RULES.find((r) => r.item === itemId && r.target === targetId) ?? null;
}

// A hint for a wrong pairing: point the player at the true home of the item.
export function wrongUseHint(itemId) {
  switch (itemId) {
    case ITEM_KEY:
      return 'The key belongs to a lock \u2014 the storeroom door, or the rusted chest.';
    case ITEM_OILCAN:
      return 'The oil belongs in the lantern, not here.';
    case ITEM_ROPE:
      return 'The rope is for Bram \u2014 his boat line frayed last winter.';
    case ITEM_MATCHES:
      return 'The matches are for the great lamp, upstairs in the lamp room.';
    case ITEM_LANTERN:
      return 'The lantern needs oil first \u2014 and a flame, once she is full.';
    default:
      return 'That won\u2019t work here.';
  }
}
