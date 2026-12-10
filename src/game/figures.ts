// Key figures whose lives you follow across many stories. Each figure has a
// "life path" of chapters (catalog story ids). In playable chapters you can
// sit with them for a personal heart-to-heart; they remember what you said.
import data from '../content/figures.json';
import type { Look } from './types';

export interface Topic { q: string; a: string[] }
export interface RespondOption { id: string; text: string; reply: string; pray?: boolean }
export interface Chapter {
  story: number;
  stage: string;
  npc?: string;        // NPC id in that story's JSON
  as?: boolean;        // you play as this figure in that story
  age?: string;
  mood?: string;
  open?: string[];
  recall?: { if: string; text: string }[];
  topics?: Topic[];
  respond?: { prompt: string; options: RespondOption[] };
  keepsake?: { icon: string; title: string; text: string };
  ref?: string;
}
export interface Figure { id: string; name: string; icon: string; title: string; testament: string; tagline: string; look: Look; chapters: Chapter[] }
export interface Bond { points: number; met: number[]; said: Record<number, string>; keepsakes: number[] }

export const FIGURES = data as unknown as Figure[];
export const figureById = new Map(FIGURES.map((f) => [f.id, f]));

/** The figure (and chapter) an NPC in a given story represents, if any. */
export function figureForNpc(storyId: number, npcId: string): { figure: Figure; chapter: Chapter } | null {
  for (const f of FIGURES) for (const c of f.chapters) if (c.story === storyId && c.npc === npcId && c.open) return { figure: f, chapter: c };
  return null;
}
export function figuresInStory(storyId: number) {
  const out: { figure: Figure; chapter: Chapter }[] = [];
  for (const f of FIGURES) for (const c of f.chapters) if (c.story === storyId) out.push({ figure: f, chapter: c });
  return out;
}

export const BOND_LEVELS = [
  { at: 0, name: 'Stranger' },
  { at: 2, name: 'Acquaintance' },
  { at: 4, name: 'Friend' },
  { at: 7, name: 'Close friend' },
  { at: 10, name: 'Trusted companion' },
  { at: 14, name: 'Beloved friend' },
];
export function bondLevel(points: number) {
  let i = 0;
  BOND_LEVELS.forEach((l, k) => { if (points >= l.at) i = k; });
  return { level: i, name: BOND_LEVELS[i].name, next: BOND_LEVELS[i + 1]?.at ?? null };
}

export const emptyBond = (): Bond => ({ points: 0, met: [], said: {}, keepsakes: [] });

/** Evaluates a recall condition: "met:<story>" or "said:<story>:<option>". */
export function recallTest(cond: string, bond: Bond | undefined) {
  if (!bond) return false;
  const [kind, a, b] = cond.split(':');
  if (kind === 'met') return bond.met.includes(Number(a));
  if (kind === 'said') return bond.said[Number(a)] === b;
  return false;
}

/** The first matching memory line: how the figure greets you when you've met before. */
export function recallLine(ch: Chapter, bond: Bond | undefined) {
  return ch.recall?.find((r) => recallTest(r.if, bond))?.text ?? null;
}

export const fillName = (s: string, name: string) => s.replace(/\{name\}/g, name || 'friend');

/** True if you met this figure in any earlier chapter of their life. */
export function metBefore(f: Figure, storyId: number, bond: Bond | undefined) {
  if (!bond) return false;
  const idx = f.chapters.findIndex((c) => c.story === storyId);
  return f.chapters.slice(0, idx).some((c) => bond.met.includes(c.story) || bond.keepsakes.includes(c.story));
}
