// The Last Lighthouse Keeper — puzzle and state logic.
// One job: the whole game as pure data and functions, no DOM, no canvas.
// Every rule the player meets lives here, so Node can test the full chain
// and shots.js can stage screenshots by playing the real actions forward.

import {
  DUSK_START,
  DUSK_SECONDS,
  DUSK_CHECKPOINT,
  SCENE_COTTAGE,
  SCENE_STOREROOM,
  SCENE_LAMP,
  ITEM_KEY,
  ITEM_LANTERN,
  ITEM_OILCAN,
  ITEM_ROPE,
  ITEM_MATCHES,
} from './config.js';
import { bramLine, MAREN_LINES, journalFor } from './dialogue.js';
import {
  addItem,
  createInventory,
  findUseRule,
  hasItem,
  removeItem,
  selectItem,
  wrongUseHint,
} from './inventory.js';

export const SCENES = [SCENE_COTTAGE, SCENE_STOREROOM, SCENE_LAMP];

export function createState() {
  return {
    scene: SCENE_COTTAGE,
    checkpoint: SCENE_COTTAGE,
    inventory: createInventory(),
    flags: {
      metBram: false,
      keyTaken: false,
      lanternTaken: false,
      oilTaken: false,
      lanternFilled: false,
      storeroomUnlocked: false,
      chestOpened: false,
      ropeTaken: false,
      ropeGiven: false,
      matchesGot: false,
      lampLit: false,
      won: false,
    },
    dusk: DUSK_START,
    elapsed: 0,
    moves: 0,
    storms: 0, // how many times dusk ran out
    dialogue: null, // { speaker, text } shown in the speech bubble
    toast: '', // one-line status under the scene
    started: false,
    marenAt: null, // { x, y } override for staging; null = scene default
  };
}

// --- Reading the state ----------------------------------------------------

export function cluesFound(state) {
  return journalFor(state.flags).length;
}

export function objectives(state) {
  const f = state.flags;
  return [
    { text: 'Take the brass key from its hook', done: f.keyTaken },
    { text: 'Take the oil lantern from the table', done: f.lanternTaken },
    { text: 'Unlock the storeroom, take oil and rope', done: f.oilTaken && f.ropeTaken },
    { text: 'Fill the lantern with a full can of oil', done: f.lanternFilled },
    { text: 'Trade the rope to Bram for storm matches', done: f.ropeGiven },
    { text: 'Light the great lamp before dusk dies', done: f.lampLit },
  ];
}

export function journalLines(state) {
  return journalFor(state.flags);
}

export function isWon(state) {
  return state.flags.won;
}

// --- Taking things --------------------------------------------------------

const TAKEABLE = {
  key: { scene: SCENE_COTTAGE, flag: 'keyTaken', item: ITEM_KEY, line: 'takeKey' },
  lantern: { scene: SCENE_COTTAGE, flag: 'lanternTaken', item: ITEM_LANTERN, line: 'takeLantern' },
  oilcan: { scene: SCENE_STOREROOM, flag: 'oilTaken', item: ITEM_OILCAN, line: 'takeOil' },
  rope: { scene: SCENE_STOREROOM, flag: 'ropeTaken', item: ITEM_ROPE, line: 'takeRope' },
};

export function takeItem(state, targetId) {
  const def = TAKEABLE[targetId];
  if (!def) return fail(state, MAREN_LINES.wrongUse);
  if (state.scene !== def.scene) return fail(state, MAREN_LINES.wrongUse);
  if (state.flags[def.flag]) return fail(state, MAREN_LINES.alreadyHave);
  if (def.item === ITEM_OILCAN && !state.flags.storeroomUnlocked) {
    return fail(state, MAREN_LINES.needKey);
  }
  state.flags[def.flag] = true;
  addItem(state.inventory, def.item);
  state.moves += 1;
  say(state, 'Maren', MAREN_LINES[def.line]);
  return ok(state, MAREN_LINES[def.line]);
}

// --- Using things ----------------------------------------------------------

export function useItemOn(state, itemId, targetId) {
  if (!hasItem(state.inventory, itemId)) return fail(state, MAREN_LINES.noSelection);
  const rule = findUseRule(itemId, targetId);
  if (!rule) return fail(state, wrongUseHint(itemId));
  return applyEffect(state, rule.effect);
}

function applyEffect(state, effect) {
  const f = state.flags;
  switch (effect) {
    case 'unlockStoreroom': {
      if (f.storeroomUnlocked) return fail(state, 'The storeroom already stands open.');
      f.storeroomUnlocked = true;
      state.moves += 1;
      say(state, 'Maren', MAREN_LINES.unlockStoreroom);
      return ok(state, MAREN_LINES.unlockStoreroom);
    }
    case 'openChest': {
      if (f.chestOpened) return fail(state, 'The chest is already open, its logbook read.');
      f.chestOpened = true;
      state.moves += 1;
      say(state, 'Maren', MAREN_LINES.openChest);
      return ok(state, MAREN_LINES.openChest);
    }
    case 'fillLantern': {
      if (f.lanternFilled) return fail(state, 'The lantern is already full to the brim.');
      if (!hasItem(state.inventory, ITEM_LANTERN)) return fail(state, MAREN_LINES.needOil);
      f.lanternFilled = true;
      removeItem(state.inventory, ITEM_OILCAN);
      state.moves += 1;
      say(state, 'Maren', MAREN_LINES.fillLantern);
      return ok(state, MAREN_LINES.fillLantern);
    }
    case 'giveRope': {
      if (f.ropeGiven) return fail(state, 'Bram already has the rope \u2014 and I have his matches.');
      f.ropeGiven = true;
      f.matchesGot = true;
      removeItem(state.inventory, ITEM_ROPE);
      addItem(state.inventory, ITEM_MATCHES);
      state.moves += 1;
      say(state, 'Maren', MAREN_LINES.giveRope);
      state.dialogue = bramLine(f);
      return ok(state, MAREN_LINES.giveRope);
    }
    case 'lightLamp': {
      if (f.lampLit) return fail(state, 'The lamp already burns.');
      if (!f.lanternFilled) return fail(state, MAREN_LINES.needOil);
      f.lampLit = true;
      f.won = true;
      state.moves += 1;
      say(state, 'Maren', MAREN_LINES.lightLamp);
      state.dialogue = bramLine(f);
      return ok(state, MAREN_LINES.lightLamp);
    }
    default:
      return fail(state, MAREN_LINES.wrongUse);
  }
}

// --- Talking ----------------------------------------------------------------

export function talkTo(state, npcId) {
  if (npcId !== 'bram') return fail(state, MAREN_LINES.wrongUse);
  if (state.scene !== SCENE_COTTAGE) return fail(state, 'Bram is waiting by the cottage door.');
  // Pick the line BEFORE marking the meeting, so the first talk is the
  // first-meeting line and later talks remember what has happened since.
  state.dialogue = bramLine(state.flags);
  state.flags.metBram = true;
  state.moves += 1;
  state.toast = state.dialogue.text;
  return ok(state, state.dialogue.text);
}

// --- Walking ----------------------------------------------------------------

const EXITS = {
  [SCENE_COTTAGE]: { storeroom: SCENE_STOREROOM },
  [SCENE_STOREROOM]: { cottage: SCENE_COTTAGE, lamp: SCENE_LAMP },
  [SCENE_LAMP]: { storeroom: SCENE_STOREROOM },
};

export function goToScene(state, sceneId) {
  if (!SCENES.includes(sceneId)) return fail(state, MAREN_LINES.wrongUse);
  if (sceneId === state.scene) return ok(state, 'Already here.');
  const exits = EXITS[state.scene] ?? {};
  const allowed = Object.values(exits).includes(sceneId);
  if (!allowed) return fail(state, MAREN_LINES.wrongUse);
  if (sceneId === SCENE_STOREROOM && !state.flags.storeroomUnlocked) {
    return fail(state, MAREN_LINES.needKey);
  }
  if (sceneId === SCENE_LAMP && !state.flags.storeroomUnlocked) {
    return fail(state, MAREN_LINES.lockedLampRoom);
  }
  state.scene = sceneId;
  state.checkpoint = sceneId;
  state.marenAt = null;
  state.dialogue = null;
  state.moves += 1;
  state.toast = sceneToast(sceneId);
  return ok(state, state.toast);
}

function sceneToast(sceneId) {
  switch (sceneId) {
    case SCENE_COTTAGE:
      return 'The cottage at dusk. Bram waits by the door.';
    case SCENE_STOREROOM:
      return 'The storeroom under the tower \u2014 oil, rope, and the smell of the sea.';
    case SCENE_LAMP:
      return 'The lamp room. The great lamp waits, cold and dark.';
    default:
      return '';
  }
}

// --- The dusk meter ----------------------------------------------------------

export function tickDusk(state, seconds) {
  if (state.flags.won || !state.started) return;
  state.elapsed += seconds;
  state.dusk -= (seconds / DUSK_SECONDS) * 100;
  if (state.dusk <= 0) {
    state.storms += 1;
    state.dusk = DUSK_CHECKPOINT;
    state.scene = state.checkpoint;
    state.marenAt = null;
    state.dialogue = null;
    say(state, 'Maren', MAREN_LINES.duskGone);
  }
}

// --- Selection ---------------------------------------------------------------

export function selectInventory(state, itemId) {
  selectItem(state.inventory, itemId);
  return ok(state, itemId ? `Holding the ${itemId}.` : 'Satchel closed.');
}

// --- Result helpers ------------------------------------------------------------

function ok(state, message) {
  state.toast = message;
  return { ok: true, message };
}

function fail(state, message) {
  state.toast = message;
  return { ok: false, message };
}

function say(state, speaker, text) {
  state.dialogue = { speaker, text };
  state.toast = text;
}
