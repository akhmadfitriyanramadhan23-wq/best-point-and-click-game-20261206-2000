// The Last Lighthouse Keeper — input.
// One job: mouse and keyboard. Click a hotspot to act on it (take, talk,
// walk, or use the selected satchel item on it); Tab / arrow keys cycle
// hotspots, Enter activates, 1-9 select satchel items, U uses the selected
// item on the focused hotspot, Esc closes dialogue, M mutes, R restarts.

import { SCENE_W, SCENE_H } from './config.js';
import { hotspotAt, visibleHotspots } from './scenes.js';
import { takeItem, useItemOn, talkTo, goToScene, selectInventory } from './puzzle.js';
import { playClick, playPickup, playUnlock, playChime, toggleMute, ensureAudio, noteGesture } from './audio.js';

export function createInput(state, canvas, onChange) {
  const input = {
    hoveredId: null,
    focusedIndex: 0,
    mouse: { x: 0, y: 0 },
  };

  function scenePoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SCENE_W;
    const y = ((event.clientY - rect.top) / rect.height) * SCENE_H;
    return { x, y };
  }

  function focusedHotspot() {
    const list = visibleHotspots(state.scene, state.flags);
    if (list.length === 0) return null;
    input.focusedIndex = Math.max(0, Math.min(input.focusedIndex, list.length - 1));
    return list[input.focusedIndex];
  }

  function activate(hotspot) {
    if (!hotspot) return;
    ensureAudio();
    if (state.flags.won) return;
    if (!state.started) {
      state.started = true;
      onChange();
      return;
    }
    const selected = state.inventory.selected;
    let result;
    if (selected && hotspot.kind !== 'take' && hotspot.kind !== 'talk') {
      result = useItemOn(state, selected, hotspot.target);
      if (result.ok) {
        if (hotspot.target === 'lamp') playChime();
        else playUnlock();
      } else {
        playClick();
      }
    } else if (hotspot.kind === 'take') {
      result = takeItem(state, hotspot.target);
      if (result.ok) playPickup();
      else playClick();
    } else if (hotspot.kind === 'talk') {
      result = talkTo(state, hotspot.target);
      playClick();
    } else if (hotspot.kind === 'exit') {
      result = goToScene(state, hotspot.target);
      playClick();
    } else {
      // look: a small story line in the toast
      state.toast = lookLine(hotspot.id);
      state.dialogue = { speaker: 'Maren', text: state.toast };
      result = { ok: true, message: state.toast };
      playClick();
    }
    input.focusedIndex = 0;
    onChange();
  }

  function lookLine(id) {
    switch (id) {
      case 'lens':
        return 'The brass lens, polished bright. It will throw the light twenty miles out to sea.';
      case 'fleet':
        return 'Fishing boats out on the grey water, waiting for our light. They cannot find the harbour without it.';
      case 'stormWindow':
        return 'Rain lashes the glass. Below, the fleet rides out the storm, waiting for our light.';
      default:
        return 'The great lamp, cold and dark. She needs oil, and a flame.';
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = scenePoint(event);
    input.mouse = p;
    if (p.x > SCENE_W || p.y > SCENE_H) {
      input.hoveredId = null;
      canvas.style.cursor = 'default';
      return;
    }
    const h = hotspotAt(state.scene, state.flags, p.x, p.y);
    input.hoveredId = h ? h.id : null;
    canvas.style.cursor = h ? 'pointer' : 'default';
    onChange();
  });

  canvas.addEventListener('click', (event) => {
    noteGesture();
    const p = scenePoint(event);
    if (p.x > SCENE_W || p.y > SCENE_H) {
      // inventory strip: click a satchel slot to select it
      if (p.y > 628) selectSlotAt(p.x);
      return;
    }
    const h = hotspotAt(state.scene, state.flags, p.x, p.y);
    if (h) {
      const list = visibleHotspots(state.scene, state.flags);
      input.focusedIndex = list.indexOf(h);
      activate(h);
    } else if (!state.started) {
      state.started = true;
      ensureAudio();
      onChange();
    }
  });

  function selectSlotAt(x) {
    const items = state.inventory.items;
    let sx = 24;
    for (const itemId of items) {
      if (x >= sx && x <= sx + 66) {
        const next = state.inventory.selected === itemId ? null : itemId;
        selectInventory(state, next);
        playClick();
        onChange();
        return;
      }
      sx += 78;
    }
  }

  window.addEventListener('keydown', (event) => {
    noteGesture();
    if (event.key === 'm' || event.key === 'M') {
      toggleMute();
      onChange();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (state.flags.won) {
        window.dispatchEvent(new CustomEvent('keeper-restart'));
      }
      return;
    }
    if (state.flags.won) return;
    if (event.key === 'Escape') {
      state.dialogue = null;
      onChange();
      return;
    }
    if (!state.started) {
      if (event.key === 'Enter' || event.key === ' ') {
        state.started = true;
        ensureAudio();
        onChange();
      }
      return;
    }
    const list = visibleHotspots(state.scene, state.flags);
    if (event.key === 'Tab' || event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (list.length > 0) {
        input.focusedIndex = (input.focusedIndex + 1) % list.length;
        input.hoveredId = list[input.focusedIndex].id;
        onChange();
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.length > 0) {
        input.focusedIndex = (input.focusedIndex - 1 + list.length) % list.length;
        input.hoveredId = list[input.focusedIndex].id;
        onChange();
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate(focusedHotspot());
    } else if (event.key >= '1' && event.key <= '9') {
      const idx = Number(event.key) - 1;
      const itemId = state.inventory.items[idx];
      if (itemId) {
        const next = state.inventory.selected === itemId ? null : itemId;
        selectInventory(state, next);
        playClick();
        onChange();
      }
    } else if (event.key === 'u' || event.key === 'U') {
      const selected = state.inventory.selected;
      const target = focusedHotspot();
      if (selected && target) {
        const result = useItemOn(state, selected, target.target);
        if (result.ok && target.target === 'lamp') playChime();
        else playClick();
        onChange();
      }
    }
  });

  return input;
}
