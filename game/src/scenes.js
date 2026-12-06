// The Last Lighthouse Keeper — scene data.
// One job: what each named chapter holds — its hotspots, where they sit in
// the 960x628 painted scene, what they are called, and when they show.
// Rendering reads this; puzzle.js decides what each hotspot does.

import { SCENE_COTTAGE, SCENE_STOREROOM, SCENE_LAMP } from './config.js';

// A hotspot: id, centre in scene coordinates, radius, label, verb shown on
// hover, kind (take | use | talk | exit | look), and a visibility rule that
// reads the flags. `target` is the id puzzle.js uses for use/take actions.
export const SCENE_DATA = {
  [SCENE_COTTAGE]: {
    id: SCENE_COTTAGE,
    chapter: 'Chapter One',
    title: 'The Cottage',
    subtitle: 'Gull Rock at dusk \u2014 the storm is coming',
    marenAt: { x: 390, y: 470 },
    bramAt: { x: 800, y: 440 },
    hotspots: [
      {
        id: 'key', target: 'key', kind: 'take',
        x: 648, y: 378, r: 34,
        label: 'Brass Key', verb: 'Take brass key',
        visible: (f) => !f.keyTaken,
      },
      {
        id: 'lantern', target: 'lantern', kind: 'take',
        x: 300, y: 418, r: 36,
        label: 'Oil Lantern', verb: 'Take oil lantern',
        visible: (f) => !f.lanternTaken,
      },
      {
        id: 'fleet', target: 'fleet', kind: 'look',
        x: 180, y: 368, r: 44,
        label: 'The Fleet', verb: 'Look at the fleet',
        visible: () => true,
      },
      {
        id: 'bram', target: 'bram', kind: 'talk',
        x: 800, y: 420, r: 62,
        label: 'Bram', verb: 'Talk to Bram',
        visible: () => true,
      },
      {
        id: 'storeroomDoor', target: 'storeroomDoor', kind: 'exit',
        x: 585, y: 400, r: 58,
        label: 'Storeroom Door', verb: 'Unlock storeroom door',
        visible: (f) => !f.storeroomUnlocked,
      },
      {
        id: 'doorOpen', target: 'storeroom', kind: 'exit',
        x: 585, y: 400, r: 58,
        label: 'Storeroom', verb: 'Go down to the storeroom',
        visible: (f) => f.storeroomUnlocked,
      },
    ],
  },

  [SCENE_STOREROOM]: {
    id: SCENE_STOREROOM,
    chapter: 'Chapter Two',
    title: 'The Storeroom',
    subtitle: 'Under the tower \u2014 oil, rope, and the smell of the sea',
    marenAt: { x: 330, y: 470 },
    bramAt: null,
    hotspots: [
      {
        id: 'oilcan', target: 'oilcan', kind: 'take',
        x: 300, y: 400, r: 44,
        label: 'Oil Barrel', verb: 'Fill the oil can',
        visible: (f) => !f.oilTaken,
      },
      {
        id: 'rope', target: 'rope', kind: 'take',
        x: 640, y: 470, r: 40,
        label: 'Coil of Rope', verb: 'Take the rope',
        visible: (f) => !f.ropeTaken,
      },
      {
        id: 'chest', target: 'chest', kind: 'use',
        x: 800, y: 450, r: 46,
        label: 'Rusted Chest', verb: 'Open the rusted chest',
        visible: () => true,
      },
      {
        id: 'stairsUp', target: 'lamp', kind: 'exit',
        x: 130, y: 330, r: 52,
        label: 'Lamp Room Stairs', verb: 'Climb to the lamp room',
        visible: () => true,
      },
      {
        id: 'doorBack', target: 'cottage', kind: 'exit',
        x: 890, y: 330, r: 44,
        label: 'Cottage Door', verb: 'Go back to the cottage',
        visible: () => true,
      },
    ],
  },

  [SCENE_LAMP]: {
    id: SCENE_LAMP,
    chapter: 'Chapter Three',
    title: 'The Lamp Room',
    subtitle: 'Top of the tower \u2014 the great lamp waits',
    marenAt: { x: 380, y: 480 },
    bramAt: null,
    hotspots: [
      {
        id: 'lamp', target: 'lamp', kind: 'use',
        x: 480, y: 345, r: 60,
        label: 'The Great Lamp', verb: 'Light the great lamp',
        visible: (f) => !f.lampLit,
      },
      {
        id: 'lampLit', target: 'lamp', kind: 'look',
        x: 480, y: 345, r: 60,
        label: 'The Great Lamp', verb: 'The lamp burns bright',
        visible: (f) => f.lampLit,
      },
      {
        id: 'lens', target: 'lens', kind: 'look',
        x: 480, y: 198, r: 34,
        label: 'Brass Lens', verb: 'Look at the brass lens',
        visible: () => true,
      },
      {
        id: 'stormWindow', target: 'stormWindow', kind: 'look',
        x: 780, y: 270, r: 56,
        label: 'Storm Window', verb: 'Look out at the storm sea',
        visible: () => true,
      },
      {
        id: 'stairsDown', target: 'storeroom', kind: 'exit',
        x: 130, y: 470, r: 48,
        label: 'Stairs Down', verb: 'Go down to the storeroom',
        visible: () => true,
      },
    ],
  },
};

export function sceneData(sceneId) {
  return SCENE_DATA[sceneId];
}

// Hotspots the player can see right now in this scene.
export function visibleHotspots(sceneId, flags) {
  const scene = SCENE_DATA[sceneId];
  if (!scene) return [];
  return scene.hotspots.filter((h) => h.visible(flags));
}

// Hotspot whose circle holds the point (scene coordinates).
export function hotspotAt(sceneId, flags, x, y) {
  const list = visibleHotspots(sceneId, flags);
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    const dx = x - h.x;
    const dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}
