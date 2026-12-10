// Shared input state written by keyboard / virtual joystick / touch-drag and
// read every frame by the player controller.
export const input = {
  moveX: 0, // -1..1 (strafe)
  moveY: 0, // -1..1 (forward)
  run: false,
  camYaw: 0,
  camPitch: 0.42,
  camDist: 9,
  interact: 0, // incremented on each interact press
  jump: 0,     // incremented on each jump press
  emote: { name: '' as '' | 'wave' | 'pray' | 'cheer', at: 0 },
  keys: new Set<string>(),
};

export function keyAxis() {
  const k = input.keys;
  let x = 0, y = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
  if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
  return { x, y };
}

export const isTouch = () => typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

export function doEmote(name: 'wave' | 'pray' | 'cheer') { input.emote = { name, at: performance.now() }; }

/** Asks an NPC to play an emote (used by heart-to-heart talks). */
export const npcCue = { id: '', name: '' as '' | 'wave' | 'pray' | 'cheer', at: 0 };
export function cueNpc(id: string, name: 'wave' | 'pray' | 'cheer') { npcCue.id = id; npcCue.name = name; npcCue.at = performance.now(); }
