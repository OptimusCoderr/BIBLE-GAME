import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { OUTFITS, SKIN_TONES, HAIR_COLORS } from './outfits';
import { levelFromXp } from './progression';
import { ACHIEVEMENTS } from './achievements';
import { byId } from './content';
import { bondLevel, emptyBond, figureById, type Bond } from './figures';

export interface Completion { at: number; quiz: number; quizMax: number; plays: number }

export interface Profile {
  name: string;
  skin: string;
  hair: string;
  outfit: string;
  created: boolean;
}

export interface Settings {
  music: boolean;
  sfx: boolean;
  narration: boolean;
  quality: 'auto' | 'low' | 'high';
  breakEveryMin: number;   // 0 = off
  dailyLimitMin: number;   // 0 = no limit
  pin: string;             // parental PIN ('' = none)
}

export interface Toast { id: number; icon: string; title: string; text?: string }

interface State {
  profile: Profile;
  xp: number;
  completed: Record<number, Completion>;
  discovered: number[];
  outfits: string[];
  achievements: string[];
  badges: string[];
  perfectQuizzes: number;
  streak: { last: string; count: number };
  play: { date: string; seconds: number };
  settings: Settings;
  toasts: Toast[];
  bonds: Record<string, Bond>;

  /** Records a heart-to-heart with a figure; returns true if it was the first time in that chapter. */
  recordTalk: (figure: string, story: number, said: string, prayed: boolean) => boolean;
  grantKeepsake: (figure: string, story: number) => void;

  setProfile: (p: Partial<Profile>) => void;
  setSettings: (s: Partial<Settings>) => void;
  completeStory: (id: number, xp: number, quiz: number, quizMax: number) => string[];
  discover: (id: number) => boolean;
  addXp: (n: number) => void;
  tickPlay: (sec: number) => void;
  checkIn: () => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  resetAll: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

const initial = {
  profile: { name: '', skin: SKIN_TONES[1], hair: HAIR_COLORS[1], outfit: 'linen', created: false },
  xp: 0,
  completed: {} as Record<number, Completion>,
  discovered: [] as number[],
  outfits: OUTFITS.filter((o) => o.unlock === 'start').map((o) => o.id),
  achievements: [] as string[],
  badges: [] as string[],
  perfectQuizzes: 0,
  streak: { last: '', count: 0 },
  play: { date: today(), seconds: 0 },
  settings: { music: true, sfx: true, narration: false, quality: 'auto', breakEveryMin: 30, dailyLimitMin: 0, pin: '' } as Settings,
  toasts: [] as Toast[],
  bonds: {} as Record<string, Bond>,
};

let toastId = 1;

export const useGame = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      toast: (t) => {
        const id = toastId++;
        set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
        setTimeout(() => get().dismissToast(id), 4200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      addXp: (n) => {
        const before = levelFromXp(get().xp);
        set((s) => ({ xp: s.xp + n }));
        const after = levelFromXp(get().xp);
        if (after > before) get().toast({ icon: '⬆️', title: `Level ${after}!`, text: 'Your journey grows deeper.' });
        evaluateUnlocks();
      },
      completeStory: (id, xp, quiz, quizMax) => {
        const prev = get().completed[id];
        const firstTime = !prev;
        const perfect = quizMax > 0 && quiz === quizMax;
        set((s) => ({
          completed: { ...s.completed, [id]: { at: Date.now(), quiz: Math.max(quiz, prev?.quiz ?? 0), quizMax, plays: (prev?.plays ?? 0) + 1 } },
          perfectQuizzes: s.perfectQuizzes + (perfect ? 1 : 0),
        }));
        get().addXp(firstTime ? xp : Math.round(xp * 0.25));
        return evaluateUnlocks();
      },
      discover: (id) => {
        if (get().discovered.includes(id)) return false;
        set((s) => ({ discovered: [...s.discovered, id] }));
        const st = byId.get(id);
        get().toast({ icon: '✨', title: 'Hidden story discovered!', text: st ? `${st.title} (${st.ref})` : '' });
        get().addXp(40);
        return true;
      },
      tickPlay: (sec) => set((s) => (s.play.date === today() ? { play: { date: s.play.date, seconds: s.play.seconds + sec } } : { play: { date: today(), seconds: sec } })),
      checkIn: () => {
        const t = today();
        const { last, count } = get().streak;
        if (last === t) return;
        const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
        const n = last === y ? count + 1 : 1;
        set({ streak: { last: t, count: n } });
        if (n > 1) get().toast({ icon: '🔥', title: `${n}-day streak!`, text: 'Welcome back, friend.' });
      },
      recordTalk: (fid, story, said, prayed) => {
        const b = get().bonds[fid] ?? emptyBond();
        const first = !b.met.includes(story);
        const before = bondLevel(b.points).level;
        const nb: Bond = {
          points: b.points + (first ? 2 : 0) + (first && prayed ? 1 : 0),
          met: first ? [...b.met, story] : b.met,
          said: { ...b.said, [story]: said },
          keepsakes: b.keepsakes.includes(story) ? b.keepsakes : [...b.keepsakes, story],
        };
        set((s) => ({ bonds: { ...s.bonds, [fid]: nb } }));
        const f = figureById.get(fid);
        if (first && f) {
          const ch = f.chapters.find((c) => c.story === story);
          get().toast({ icon: ch?.keepsake?.icon ?? '💛', title: `A memory with ${f.name}`, text: ch?.keepsake?.title });
          const after = bondLevel(nb.points);
          if (after.level > before) setTimeout(() => get().toast({ icon: '💛', title: `${f.name}: ${after.name}`, text: 'Your friendship has grown.' }), 1400);
          get().addXp(20);
        }
        return first;
      },
      grantKeepsake: (fid, story) => {
        const b = get().bonds[fid] ?? emptyBond();
        if (b.keepsakes.includes(story)) return;
        set((s) => ({ bonds: { ...s.bonds, [fid]: { ...b, points: b.points + 2, keepsakes: [...b.keepsakes, story] } } }));
        const f = figureById.get(fid);
        const ch = f?.chapters.find((c) => c.story === story);
        if (f && ch?.keepsake) get().toast({ icon: ch.keepsake.icon, title: `A memory of ${f.name}`, text: ch.keepsake.title });
      },
      resetAll: () => set({ ...initial, toasts: [] }),
    }),
    {
      name: 'scrolls-of-light-save-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ toasts, ...rest }) => rest,
    },
  ),
);

/** Grants outfits, badges and achievements that are newly earned. Returns new unlock labels. */
export function evaluateUnlocks(): string[] {
  const s = useGame.getState();
  const level = levelFromXp(s.xp);
  const gained: string[] = [];
  const outfits = [...s.outfits];
  for (const o of OUTFITS) {
    if (outfits.includes(o.id)) continue;
    const ok = typeof o.unlock === 'number' ? !!s.completed[o.unlock] : typeof o.unlock === 'string' && o.unlock.startsWith('level:') ? level >= Number(o.unlock.slice(6)) : false;
    if (ok) { outfits.push(o.id); gained.push(`Outfit: ${o.name}`); s.toast({ icon: '👘', title: 'New outfit!', text: o.name }); }
  }
  const achievements = [...s.achievements];
  for (const a of ACHIEVEMENTS) {
    if (achievements.includes(a.id)) continue;
    if (a.check(s, level)) { achievements.push(a.id); gained.push(`Achievement: ${a.name}`); s.toast({ icon: a.icon, title: a.name, text: a.desc }); }
  }
  if (outfits.length !== s.outfits.length || achievements.length !== s.achievements.length) useGame.setState({ outfits, achievements });
  return gained;
}
