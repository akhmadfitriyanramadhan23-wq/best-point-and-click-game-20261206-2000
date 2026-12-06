// The Last Lighthouse Keeper — dialogue.
// One job: what Bram the old sailor says, chosen by what he remembers.
// Bram's lines change with the flags the player has earned: first meeting,
// after the rope is given, after the lamp is lit. Maren's own lines live
// here too, so the puzzle never has to reach into the renderer.

export const BRAM_NAME = 'Bram — old sailor of Gull Rock';

// Bram's memory: each line is picked by the flags on the state, newest
// deed first, so he always answers what you did last.
export function bramLine(flags) {
  if (flags.lampLit) {
    return {
      speaker: BRAM_NAME,
      text: 'There she burns! I can see her from the harbour, Maren. Sixty years, and she still knows your hand.',
    };
  }
  if (flags.ropeGiven) {
    return {
      speaker: BRAM_NAME,
      text: 'This rope held my boat through last winter\u2019s gale, and I owe you for it. Take my storm matches \u2014 the lamp drinks a full can, no less. Mind you fill her right.',
    };
  }
  if (flags.lanternFilled) {
    return {
      speaker: BRAM_NAME,
      text: 'Lantern\u2019s full, I can smell the oil from here. A coil of rope would set me right, if you\u2019ve one to spare \u2014 my boat\u2019s line frayed clean through.',
    };
  }
  if (flags.metBram) {
    return {
      speaker: BRAM_NAME,
      text: 'The key hangs by the door, same as always. Oil\u2019s down in the storeroom, and the lamp upstairs drinks a full can. Don\u2019t dawdle \u2014 dusk won\u2019t wait for either of us.',
    };
  }
  return {
    speaker: BRAM_NAME,
    text: 'Sixty years I\u2019ve watched that lamp, Maren. Light her before the dark swallows the rock \u2014 the fleet is out there tonight.',
  };
}

// Maren's one-liners when she speaks for herself (pickups, refusals, hints).
export const MAREN_LINES = {
  takeKey: 'The brass key, warm from the hook. The storeroom has waited long enough.',
  takeLantern: 'My oil lantern. Empty as a winter well \u2014 she needs a full can before she burns.',
  takeOil: 'A can of lamp oil, heavy and honest. The lantern will drink this gladly.',
  takeRope: 'A good coil of rope. Bram\u2019s boat could use it \u2014 his line frayed last winter.',
  unlockStoreroom: 'The old lock gives with a groan. Down below: oil, rope, and the smell of the sea.',
  openChest: 'Bram\u2019s logbook, under a spare wick. “The lamp drinks a full can, no less.” So it is written.',
  fillLantern: 'Oil glugs into the lantern until she is full to the brim. Now she is ready to burn.',
  giveRope: 'I press the rope into Bram\u2019s hands. He turns it over like a man greeting an old friend.',
  lightLamp: 'The match catches. The great lamp wakes \u2014 and Gull Rock throws its light across the storm sea.',
  duskGone:
    'The storm takes the rock in darkness. But a keeper does not give up \u2014 back to the chapter I left, and try again.',
  wrongUse: 'That won\u2019t work here. Think, Maren \u2014 what does this truly need?',
  needKey: 'Locked fast. The brass key hangs by the cottage door.',
  needOil: 'The lantern is empty. She needs oil from the storeroom barrel first.',
  needMatches: 'No flame in my hands. Bram keeps the storm matches \u2014 and he owes me a rope.',
  needRope: 'Bram eyes the rope the way a sailor eyes a fair wind. Perhaps he would trade for it.',
  lockedLampRoom: 'The lamp room waits above. First the storeroom \u2014 oil and rope before flame.',
  chestLocked: 'The rusted chest is shut tight. A brass key might coax it open.',
  alreadyHave: 'I already carry that.',
  noSelection: 'Choose something from my satchel first, then tell me where it belongs.',
};

// Journal lines Bram and the world leave behind, in the order they are found.
export function journalFor(flags) {
  const lines = [];
  if (flags.metBram) lines.push('Bram: “Light her before the dark swallows the rock.”');
  if (flags.storeroomUnlocked) lines.push('Storeroom open \u2014 oil below, rope below.');
  if (flags.chestOpened) lines.push('Logbook: “The lamp drinks a full can, no less.”');
  if (flags.lanternFilled) lines.push('Lantern filled. Bram wants rope for his boat.');
  if (flags.ropeGiven) lines.push('Bram gave me his storm matches.');
  if (flags.lampLit) lines.push('The lamp is lit. Gull Rock shines again.');
  return lines;
}
