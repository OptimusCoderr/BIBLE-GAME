// Comic book issues: one JSON script per issue in src/content/comics/<id>.json,
// with its painted panels in public/comics/<id>/. Adding a script + images
// publishes a new issue; no code changes needed.
import { catalog } from '../game/content';

export type TextKind = 'scripture' | 'caption' | 'voice' | 'speech' | 'thought';
/** Box position: straddles the panel's top (t) or bottom (b) edge, on the left (l) or right (r). */
export type TextPos = 'tl' | 'tr' | 'bl' | 'br';

export interface ComicText {
  /** Stable id within the issue, e.g. "02a". Audio for it lives at public/comics/<issue>/audio/<id>.mp3 */
  id: string;
  kind: TextKind;
  pos: TextPos;
  text: string;
  ref?: string;
  who?: string;
}
export interface ComicImage { img: string; w: number; h: number; alt: string }
export interface ComicPanel extends ComicImage { text: ComicText[] }
export interface ComicIssue {
  id: number;
  /** Catalog story number this issue tells */
  story: number;
  issue: number;
  book: string;
  title: string;
  subtitle: string;
  ref: string;
  cover: ComicImage;
  panels: ComicPanel[];
  keyVerse: { text: string; ref: string };
  lesson: string;
  next?: string;
  /** Set to true once recorded audio (e.g. ElevenLabs) is added for every line */
  audio?: boolean;
  /** Optional: voice name per speaker, used by the audio script export */
  voices?: Record<string, string>;
}

const loaders = import.meta.glob<{ default: ComicIssue }>('../content/comics/*.json');
const byIssue = new Map<number, () => Promise<{ default: ComicIssue }>>();
for (const [path, load] of Object.entries(loaders)) {
  const id = Number(path.match(/(\d+)\.json$/)?.[1]);
  if (id) byIssue.set(id, load);
}
export const publishedIssues = new Set(byIssue.keys());

const cache = new Map<number, ComicIssue>();
export async function loadIssue(id: number): Promise<ComicIssue> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = byIssue.get(id);
  if (!load) throw new Error(`Issue ${id} is not drawn yet`);
  const mod = await load();
  cache.set(id, mod.default);
  return mod.default;
}

const pad = (n: number) => String(n).padStart(3, '0');
export const assetUrl = (issue: number, file: string) => `${import.meta.env.BASE_URL}comics/${pad(issue)}/${file}`;
export const audioUrl = (issue: number, lineId: string) => assetUrl(issue, `audio/${lineId}.mp3`);

/** The comic shelf follows Bible order: every catalog story is a future issue. */
export const shelf = catalog.filter((s) => s.book === 'Genesis').map((s) => ({ id: s.id, title: s.title, ref: s.ref, published: publishedIssues.has(s.id) }));

const READ_KEY = 'scrolls-comics-read';
export const readIssues = (): number[] => { try { return JSON.parse(localStorage.getItem(READ_KEY) || '[]'); } catch { return []; } };
export const markRead = (id: number) => { const r = new Set(readIssues()); r.add(id); localStorage.setItem(READ_KEY, JSON.stringify([...r])); };

/** The words spoken for a line (speaker label included for voice/speech so a single narrator still makes sense). */
export function spokenText(t: ComicText): string {
  if (t.kind === 'voice') return `God said: ${t.text}`;
  if (t.kind === 'speech' || t.kind === 'thought') return `${t.who ? t.who + ': ' : ''}${t.text}`;
  return t.text;
}
