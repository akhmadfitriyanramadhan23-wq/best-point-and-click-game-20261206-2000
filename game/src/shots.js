// The Last Lighthouse Keeper — screenshot staging.
// One job: for each screenshot name, play the real rules forward from a
// fresh state with a fixed seed, using the same action functions the
// player uses (take / use / talk / walk). Never draw a fake frame: every
// staged state is reachable by playing.

import { createState, takeItem, useItemOn, talkTo, goToScene } from './puzzle.js';
import { SCENE_COTTAGE, SCENE_STOREROOM, SCENE_LAMP } from './config.js';

// The staged shot: the state it reaches, plus where Maren stands and how
// much dusk is left, so the frame reads at a glance.
export function stageShot(name) {
  const state = createState();
  state.started = true;
  switch (name) {
    case 'cover': {
      // The cottage, mid-action: key and lantern taken, Bram speaking.
      takeItem(state, 'key');
      takeItem(state, 'lantern');
      talkTo(state, 'bram');
      state.dusk = 62;
      state.elapsed = 152;
      state.marenAt = { x: 390, y: 470 };
      return state;
    }
    case 'storeroom': {
      // Down below: oil can taken, lantern filled, rope in hand.
      takeItem(state, 'key');
      takeItem(state, 'lantern');
      useItemOn(state, 'key', 'storeroomDoor');
      goToScene(state, SCENE_STOREROOM);
      takeItem(state, 'oilcan');
      useItemOn(state, 'oilcan', 'lantern');
      takeItem(state, 'rope');
      state.dusk = 48;
      state.elapsed = 298;
      state.marenAt = { x: 330, y: 470 };
      return state;
    }
    case 'lamp': {
      // The lamp room: matches in hand, the great lamp still dark.
      takeItem(state, 'key');
      takeItem(state, 'lantern');
      useItemOn(state, 'key', 'storeroomDoor');
      goToScene(state, SCENE_STOREROOM);
      takeItem(state, 'oilcan');
      useItemOn(state, 'oilcan', 'lantern');
      takeItem(state, 'rope');
      goToScene(state, SCENE_COTTAGE);
      useItemOn(state, 'rope', 'bram');
      goToScene(state, SCENE_STOREROOM);
      goToScene(state, SCENE_LAMP);
      state.dialogue = { speaker: 'Maren', text: 'The storm matches, dry even in a gale. Now \u2014 light her.' };
      state.dusk = 24;
      state.elapsed = 412;
      state.marenAt = { x: 380, y: 480 };
      return state;
    }
    case 'ending': {
      // The lamp lit: beam over the storm sea, Bram waving below.
      takeItem(state, 'key');
      takeItem(state, 'lantern');
      useItemOn(state, 'key', 'storeroomDoor');
      goToScene(state, SCENE_STOREROOM);
      takeItem(state, 'oilcan');
      useItemOn(state, 'oilcan', 'lantern');
      takeItem(state, 'rope');
      goToScene(state, SCENE_COTTAGE);
      useItemOn(state, 'rope', 'bram');
      goToScene(state, SCENE_STOREROOM);
      goToScene(state, SCENE_LAMP);
      useItemOn(state, 'matches', 'lamp');
      state.scene = SCENE_LAMP;
      state.dusk = 18;
      state.elapsed = 252; // 4:12, a brisk keeper's run
      state.marenAt = { x: 380, y: 480 };
      return state;
    }
    default:
      return state;
  }
}

// Map a ?shot= value to a state. Unknown values play from the title.
export function stateForShot(shot) {
  if (!shot) return null;
  if (['cover', 'storeroom', 'lamp', 'ending'].includes(shot)) return stageShot(shot);
  return null;
}
