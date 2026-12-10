import catalogJson from '../content/catalog.json';
import erasJson from '../content/eras.json';
import type { CatalogEntry, Era, StoryContent } from './types';

export const catalog = catalogJson as CatalogEntry[];
export const eras = erasJson as Era[];
export const byId = new Map(catalog.map((s) => [s.id, s]));
export const eraIndex = new Map(eras.map((e, i) => [e.id, i]));

// Each playable story is its own JSON file, loaded on demand (lazy) when the
// player enters it. Adding a file here makes the story playable — no code changes.
const loaders = import.meta.glob<{ default: StoryContent }>('../content/stories/*.json');
const loaderById = new Map<number, () => Promise<{ default: StoryContent }>>();
for (const [path, load] of Object.entries(loaders)) {
  const id = Number(path.match(/(\d+)\.json$/)?.[1]);
  if (id) loaderById.set(id, load);
}

export const playableIds = new Set(loaderById.keys());
export const isPlayable = (id: number) => playableIds.has(id);

const cache = new Map<number, StoryContent>();
export async function loadStory(id: number): Promise<StoryContent> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = loaderById.get(id);
  if (!load) throw new Error(`Story ${id} is not playable yet`);
  const mod = await load();
  cache.set(id, mod.default);
  return mod.default;
}

/** Stories in timeline (Bible) order: by era, then catalog number. */
export const timeline = [...catalog].sort(
  (a, b) => (eraIndex.get(a.era)! - eraIndex.get(b.era)!) || a.id - b.id,
);

// Small metadata that the map needs before content is loaded (unlock overrides).
// Kept in sync by scripts/validate-content.mjs.
export const unlockOverrides: Record<number, number[]> = { 162: [9] };
