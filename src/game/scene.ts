// Runtime state for the story currently being played: quests, steps, flags,
// collectibles and overlays. Content comes entirely from the story JSON.
import { create } from 'zustand';
import type { CatalogEntry, Line, QuizQuestion, Step, StoryContent, Vec2 } from './types';
import { sfx, narrate } from './audio';
import { useGame } from './store';
import { figuresInStory } from './figures';
import { levelFromXp } from './progression';

export interface Item { key: string; type: string; pos: Vec2; taken: boolean; follow: boolean }

export type Overlay =
  | { kind: 'intro' }
  | { kind: 'dialogue'; lines: Line[]; title?: string; then?: () => void }
  | { kind: 'choice'; step: Step }
  | { kind: 'minigame'; step: Step }
  | { kind: 'quiz'; questions: QuizQuestion[] }
  | { kind: 'results'; quiz: number; quizMax: number; xp: number; gained: string[] }
  | { kind: 'pause' }
  | { kind: 'heart'; figure: string; story: number }
  | null;

export interface Near { label: string; key: string; action: () => void }

interface SceneState {
  story: CatalogEntry | null;
  content: StoryContent | null;
  questIdx: number;
  stepIdx: number;
  flags: string[];
  progress: number;
  items: Item[];
  followers: string[];
  overlay: Overlay;
  sessionXp: number;
  near: Near | null;
  foundSecrets: number[];
  finished: boolean;
  stepStartedAt: number;

  start: (story: CatalogEntry, content: StoryContent) => void;
  exit: () => void;
  setOverlay: (o: Overlay) => void;
  setNear: (n: Near | null) => void;
  beginQuests: () => void;
  trigger: () => void;          // the current step's condition was met
  completeStep: () => void;
  pickup: (key: string) => void;
  finishQuiz: (score: number, max: number) => void;
}

export function currentStep(s: Pick<SceneState, 'content' | 'questIdx' | 'stepIdx'>): Step | null {
  return s.content?.quests[s.questIdx]?.steps[s.stepIdx] ?? null;
}

/** Evaluates a flag expression such as "day3", "!rain" or "ark1&!ark2". */
export function flagTest(expr: string | undefined, flags: string[]) {
  if (!expr) return true;
  return expr.split('&').every((part) => {
    const p = part.trim();
    return p.startsWith('!') ? !flags.includes(p.slice(1)) : flags.includes(p);
  });
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function spawnItems(step: Step, key: string): Item[] {
  const n = step.count ?? 1;
  const type = step.item ?? 'stone';
  let pts: Vec2[] = step.spawns ?? [];
  if (!pts.length && step.scatter) {
    const r = rng(step.scatter.seed ?? key.length * 977);
    const [cx, cz] = step.scatter.center;
    pts = Array.from({ length: n }, () => {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * step.scatter!.radius;
      return [cx + Math.cos(a) * d, cz + Math.sin(a) * d] as Vec2;
    });
  }
  return pts.slice(0, n).map((pos, i) => ({ key: `${key}-${i}`, type, pos, taken: false, follow: !!step.follow }));
}

const UI_STEPS = new Set(['choice', 'timing', 'memory', 'match', 'tapCount']);

function pickQuiz(all: QuizQuestion[]): QuizQuestion[] {
  const level = levelFromXp(useGame.getState().xp);
  const target = level <= 2 ? 1 : level <= 5 ? 2 : 3; // quizzes grow harder as you advance
  return [...all]
    .map((q) => ({ q, k: Math.abs(q.d - target) + Math.random() * 0.9 }))
    .sort((a, b) => a.k - b.k)
    .slice(0, Math.min(4, all.length))
    .map((x) => x.q);
}

export const useScene = create<SceneState>()((set, get) => ({
  story: null,
  content: null,
  questIdx: 0,
  stepIdx: 0,
  flags: [],
  progress: 0,
  items: [],
  followers: [],
  overlay: null,
  sessionXp: 0,
  near: null,
  foundSecrets: [],
  finished: false,
  stepStartedAt: 0,

  start: (story, content) => {
    set({
      story, content, questIdx: 0, stepIdx: 0, flags: [...(content.initialFlags ?? [])], progress: 0,
      items: [], followers: [], overlay: { kind: 'intro' }, sessionXp: 0, near: null, foundSecrets: [], finished: false,
    });
  },
  exit: () => set({ story: null, content: null, overlay: null, items: [], followers: [], near: null }),
  setOverlay: (overlay) => set({ overlay }),
  setNear: (near) => {
    const cur = get().near;
    if (cur?.key === near?.key) return;
    set({ near });
  },
  beginQuests: () => {
    set({ overlay: null });
    enterStep();
  },
  trigger: () => {
    const step = currentStep(get());
    if (!step) return;
    if (step.lines?.length) {
      set({ overlay: { kind: 'dialogue', lines: step.lines, then: () => get().completeStep() } });
      narrate(step.lines.map((l) => l.text).join(' '));
    } else get().completeStep();
  },
  completeStep: () => {
    const s = get();
    const step = currentStep(s);
    if (!step) return;
    let flags = s.flags.filter((f) => !(step.clearFlags ?? []).includes(f));
    for (const f of step.setFlags ?? []) if (!flags.includes(f)) flags = [...flags, f];
    const followers = step.type === 'deliver' ? [] : s.followers;
    const items = step.type === 'deliver' ? s.items.filter((i) => !i.taken) : s.items;
    let { questIdx, stepIdx } = s;
    let sessionXp = s.sessionXp + 10;
    const quest = s.content!.quests[questIdx];
    stepIdx++;
    if (stepIdx >= quest.steps.length) {
      sessionXp += 25;
      sfx('quest');
      useGame.getState().toast({ icon: '✅', title: 'Quest complete', text: quest.title });
      questIdx++;
      stepIdx = 0;
    } else sfx('step');
    set({ flags, followers, items, questIdx, stepIdx, sessionXp, progress: 0, overlay: null, near: null });
    if (questIdx >= s.content!.quests.length) {
      setTimeout(() => set({ overlay: { kind: 'quiz', questions: pickQuiz(s.content!.quiz) } }), 900);
      return;
    }
    if (stepIdx === 0) {
      const next = s.content!.quests[questIdx];
      setTimeout(() => useGame.getState().toast({ icon: '📜', title: 'New quest', text: next.title }), 1200);
    }
    enterStep();
  },
  pickup: (key) => {
    const s = get();
    const step = currentStep(s);
    const it = s.items.find((i) => i.key === key);
    if (!it || it.taken || !step) return;
    sfx('pickup');
    const items = s.items.map((i) => (i.key === key ? { ...i, taken: true } : i));
    const followers = it.follow ? [...s.followers, it.type] : s.followers;
    const progress = s.progress + 1;
    set({ items, followers, progress });
    if (progress >= (step.count ?? 1)) setTimeout(() => get().trigger(), 250);
  },
  finishQuiz: (score, max) => {
    const s = get();
    const c = s.content!;
    const quizXp = score * 15 + (score === max ? 25 : 0);
    const xp = s.sessionXp + quizXp + c.reward.xp;
    const gained = useGame.getState().completeStory(c.id, xp, score, max);
    for (const { figure, chapter } of figuresInStory(c.id)) if (chapter.as) useGame.getState().grantKeepsake(figure.id, c.id);
    sfx('level');
    set({ finished: true, overlay: { kind: 'results', quiz: score, quizMax: max, xp, gained } });
  },
}));

function enterStep() {
  const s = useScene.getState();
  const step = currentStep(s);
  if (!step) return;
  const key = `q${s.questIdx}s${s.stepIdx}`;
  if (step.type === 'collect') {
    useScene.setState({ items: [...s.items.filter((i) => i.taken), ...spawnItems(step, key)], progress: 0 });
  }
  useScene.setState({ stepStartedAt: performance.now() });
  if (UI_STEPS.has(step.type) && !step.pos) {
    setTimeout(() => openUiStep(step), 700);
  }
}

export function openUiStep(step: Step) {
  useScene.setState({ overlay: step.type === 'choice' ? { kind: 'choice', step } : { kind: 'minigame', step } });
}
