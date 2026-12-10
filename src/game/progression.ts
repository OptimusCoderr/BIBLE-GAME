import { byId, isPlayable, timeline, unlockOverrides } from './content';
import type { CatalogEntry } from './types';

export const levelThreshold = (n: number) => 50 * n * (n - 1); // L1=0, L2=100, L3=300, L4=600 ...
export function levelFromXp(xp: number) {
  let n = 1;
  while (xp >= levelThreshold(n + 1)) n++;
  return n;
}
export function levelProgress(xp: number) {
  const n = levelFromXp(xp);
  const lo = levelThreshold(n), hi = levelThreshold(n + 1);
  return { level: n, into: xp - lo, need: hi - lo, pct: (xp - lo) / (hi - lo) };
}

export type StoryStatus = 'completed' | 'unlocked' | 'locked' | 'coming' | 'hidden' | 'discovered';

/**
 * Bible-order unlocking. A main-path story unlocks when the previous *playable*
 * main-path story in the timeline is complete (stories not built yet are skipped).
 * Hidden stories stay "???" until discovered in the world.
 */
export function storyStatus(s: CatalogEntry, completed: Record<number, unknown>, discovered: number[]): StoryStatus {
  if (completed[s.id]) return 'completed';
  if (s.tier === 'hidden') {
    if (!discovered.includes(s.id)) return 'hidden';
    return isPlayable(s.id) ? 'unlocked' : 'discovered';
  }
  if (!isPlayable(s.id)) return 'coming';
  const override = unlockOverrides[s.id];
  if (override) return override.every((id) => completed[id]) ? 'unlocked' : 'locked';
  const idx = timeline.findIndex((t) => t.id === s.id);
  for (let i = idx - 1; i >= 0; i--) {
    const prev = timeline[i];
    if (prev.tier === 'hidden' || !isPlayable(prev.id) || unlockOverrides[prev.id]) continue;
    return completed[prev.id] ? 'unlocked' : 'locked';
  }
  return 'unlocked';
}

export const requirementText = (id: number) => {
  const o = unlockOverrides[id];
  if (o) return `Complete ${o.map((x) => byId.get(x)?.title).join(', ')}`;
  const idx = timeline.findIndex((t) => t.id === id);
  for (let i = idx - 1; i >= 0; i--) {
    const p = timeline[i];
    if (p.tier !== 'hidden' && isPlayable(p.id) && !unlockOverrides[p.id]) return `Complete “${p.title}”`;
  }
  return '';
};
