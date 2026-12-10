// Reusable environment kits. Many stories share one kit; story JSON adds props.
export interface ScatterDef { type: string; count: number; minR: number; maxR: number; scale?: [number, number]; showWhen?: string }

export interface EnvKit {
  ground: string;
  ground2: string;
  hills: number;          // hill amplitude
  flat: number;           // radius of the flat play area
  sky: [string, string];  // top, horizon
  fog: string;
  fogFar: number;
  sun: number;
  ambient: number;
  water?: { level: number; color: string };
  scatter: ScatterDef[];
  mountains?: string;     // distant ring of peaks
  base?: number;          // raises the central island above the water
  /** A walkable ship deck instead of terrain: [half-width x, half-length z, deck height]. */
  deck?: [number, number, number];
}

export const ENV: Record<string, EnvKit> = {
  creation: {
    ground: '#6fae5a', ground2: '#8cc46b', hills: 2.2, flat: 22, sky: ['#5ea3e0', '#ffe3b0'], fog: '#cfe4f0', fogFar: 140, sun: 1.6, ambient: 0.65,
    water: { level: 0.3, color: '#3d8fc4' }, base: 1.6,
    scatter: [
      { type: 'grass', count: 2600, minR: 2, maxR: 46, showWhen: 'day3' },
      { type: 'tree', count: 50, minR: 12, maxR: 60, showWhen: 'day3' },
      { type: 'bush', count: 50, minR: 6, maxR: 55, showWhen: 'day3' },
      { type: 'flower', count: 120, minR: 3, maxR: 45, showWhen: 'day3' },
      { type: 'rock', count: 25, minR: 10, maxR: 60, showWhen: 'day3' },
    ],
    mountains: '#7fa0a8',
  },
  garden: {
    ground: '#5fae4f', ground2: '#86c95e', hills: 1.6, flat: 20, sky: ['#69b4ea', '#fff0c6'], fog: '#d8f0d0', fogFar: 120, sun: 1.6, ambient: 0.7,
    water: { level: -0.7, color: '#4fa8d8' },
    scatter: [
      { type: 'grass', count: 2800, minR: 2, maxR: 48 },
      { type: 'fruitTree', count: 26, minR: 14, maxR: 55 },
      { type: 'tree', count: 40, minR: 16, maxR: 65 },
      { type: 'bush', count: 60, minR: 6, maxR: 55 },
      { type: 'flower', count: 220, minR: 2, maxR: 50 },
    ],
    mountains: '#8fb49a',
  },
  plains: {
    ground: '#8fb35a', ground2: '#a9c26a', hills: 2.4, flat: 20, sky: ['#7ab6e6', '#fde6bf'], fog: '#e4e9d6', fogFar: 130, sun: 1.5, ambient: 0.62,
    scatter: [
      { type: 'grass', count: 2600, minR: 2, maxR: 48 },
      { type: 'tree', count: 70, minR: 18, maxR: 70 },
      { type: 'bush', count: 40, minR: 8, maxR: 60 },
      { type: 'rock', count: 30, minR: 8, maxR: 65 },
      { type: 'flower', count: 80, minR: 4, maxR: 50 },
    ],
    mountains: '#93a7b3',
  },
  mountain: {
    ground: '#7d9a5c', ground2: '#a39a74', hills: 4.5, flat: 16, sky: ['#6aa6de', '#fbe0c4'], fog: '#dfe6ea', fogFar: 140, sun: 1.5, ambient: 0.62,
    water: { level: -2.2, color: '#4a8fc0' },
    scatter: [
      { type: 'grass', count: 1400, minR: 2, maxR: 44 },
      { type: 'rock', count: 60, minR: 8, maxR: 70 },
      { type: 'bush', count: 30, minR: 8, maxR: 60 },
      { type: 'tree', count: 18, minR: 20, maxR: 70 },
    ],
    mountains: '#8a9aa8',
  },
  desert: {
    ground: '#e2c38b', ground2: '#d4ac6e', hills: 2.0, flat: 22, sky: ['#7fb4e0', '#ffe2b2'], fog: '#f3dfbd', fogFar: 140, sun: 1.7, ambient: 0.68,
    scatter: [
      { type: 'palm', count: 14, minR: 14, maxR: 60 },
      { type: 'rock', count: 40, minR: 8, maxR: 70 },
      { type: 'bush', count: 20, minR: 8, maxR: 60 },
    ],
    mountains: '#c9a27a',
  },
  wildernessCamp: {
    ground: '#cfb27c', ground2: '#b99b66', hills: 1.8, flat: 22, sky: ['#7fb4e0', '#ffe2b2'], fog: '#eedcbc', fogFar: 130, sun: 1.6, ambient: 0.66,
    scatter: [
      { type: 'grass', count: 350, minR: 6, maxR: 44 },
      { type: 'oak', count: 10, minR: 12, maxR: 45 },
      { type: 'rock', count: 40, minR: 8, maxR: 70 },
      { type: 'bush', count: 30, minR: 8, maxR: 60 },
      { type: 'palm', count: 6, minR: 20, maxR: 60 },
    ],
    mountains: '#b8977a',
  },
  village: {
    ground: '#c9b07a', ground2: '#a9b46a', hills: 1.4, flat: 22, sky: ['#76b0e2', '#ffe8c2'], fog: '#efe2c4', fogFar: 130, sun: 1.6, ambient: 0.66,
    scatter: [
      { type: 'grass', count: 700, minR: 8, maxR: 46 },
      { type: 'palm', count: 18, minR: 12, maxR: 60 },
      { type: 'oak', count: 12, minR: 16, maxR: 60 },
      { type: 'rock', count: 25, minR: 10, maxR: 70 },
      { type: 'bush', count: 30, minR: 6, maxR: 60 },
    ],
    mountains: '#b9a084',
  },
  battlefield: {
    ground: '#a7a66a', ground2: '#c2b179', hills: 3.0, flat: 16, sky: ['#86b3d8', '#f6dfc0'], fog: '#e6dcc6', fogFar: 130, sun: 1.5, ambient: 0.6,
    scatter: [
      { type: 'grass', count: 1200, minR: 4, maxR: 46 },
      { type: 'rock', count: 50, minR: 10, maxR: 70 },
      { type: 'bush', count: 40, minR: 10, maxR: 65 },
      { type: 'oak', count: 14, minR: 22, maxR: 70 },
    ],
    mountains: '#a49a86',
  },
  egypt: {
    ground: '#e6cc92', ground2: '#9fb05e', hills: 1.0, flat: 26, sky: ['#6fb0e8', '#ffe6b4'], fog: '#f4e2c0', fogFar: 150, sun: 1.75, ambient: 0.7,
    scatter: [
      { type: 'palm', count: 34, minR: 12, maxR: 66 },
      { type: 'grass', count: 500, minR: 10, maxR: 46 },
      { type: 'bush', count: 18, minR: 10, maxR: 60 },
      { type: 'rock', count: 18, minR: 14, maxR: 70 },
    ],
    mountains: '#d6b386',
  },
  city: {
    ground: '#cdb486', ground2: '#b8a070', hills: 0.9, flat: 26, sky: ['#7cb2e0', '#ffdcb0'], fog: '#ecd9b8', fogFar: 140, sun: 1.65, ambient: 0.66,
    scatter: [
      { type: 'palm', count: 16, minR: 16, maxR: 64 },
      { type: 'grass', count: 400, minR: 12, maxR: 46 },
      { type: 'rock', count: 22, minR: 12, maxR: 70 },
      { type: 'bush', count: 16, minR: 12, maxR: 60 },
    ],
    mountains: '#b49a7e',
  },
  ark: {
    ground: '#8a6038', ground2: '#7a5230', hills: 0, flat: 40, sky: ['#6f8aa8', '#d8dde0'], fog: '#b8c4cc', fogFar: 170, sun: 1.3, ambient: 0.62,
    water: { level: 0.2, color: '#3f7298' }, deck: [7.2, 19, 3.2],
    scatter: [],
  },
  sea: {
    ground: '#d8c08c', ground2: '#a9b46a', hills: 3.5, flat: 10, sky: ['#6fa7d8', '#f7e3c8'], fog: '#dce6ea', fogFar: 160, sun: 1.5, ambient: 0.65,
    water: { level: 0.2, color: '#3f88b8' },
    scatter: [
      { type: 'grass', count: 300, minR: 2, maxR: 11 },
      { type: 'rock', count: 20, minR: 5, maxR: 20 },
      { type: 'bush', count: 20, minR: 4, maxR: 16 },
    ],
  },
};

export function kitFor(id: string): EnvKit {
  return ENV[id] ?? ENV.plains;
}

/** Deterministic smooth noise-ish height field shared by terrain mesh and player. */
export function heightAt(kit: EnvKit, x: number, z: number) {
  if (kit.deck) { const [hx, hz, y] = kit.deck; return (x / hx) ** 2 + (z / hz) ** 2 <= 1 ? y : -6; }
  const d = Math.hypot(x, z);
  const n =
    Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.6 +
    Math.sin(x * 0.17 + 1.3) * Math.sin(z * 0.13 + 0.7) * 0.3 +
    Math.cos((x + z) * 0.045) * 0.4;
  const t = Math.min(1, Math.max(0, (d - kit.flat) / 30));
  const edge = Math.max(0, (d - 70) * 0.35);
  let h = n * kit.hills * (0.25 + t * t * 1.4) + edge;
  if (kit.base) h += kit.base * (1 - Math.min(1, Math.max(0, (d - 34) / 18))) - kit.base * 0.9 * Math.min(1, Math.max(0, (d - 48) / 12));
  if (kit === ENV.sea) h = Math.min(h, 2.5) - Math.max(0, (d - 13) * 0.25) + 1.4; // island
  return h;
}
