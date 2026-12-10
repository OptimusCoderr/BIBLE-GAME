import { catalog, isPlayable } from './content';

interface S { completed: Record<number, unknown>; discovered: number[]; perfectQuizzes: number; streak: { count: number } }
export interface Achievement { id: string; name: string; desc: string; icon: string; check: (s: S, level: number) => boolean }

const done = (s: S, ids: number[]) => ids.every((id) => s.completed[id]);
const genesisPlayable = () => catalog.filter((c) => c.book === 'Genesis' && c.tier !== 'hidden' && isPlayable(c.id)).map((c) => c.id);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-light', name: 'Let There Be Light', desc: 'Complete the Creation realm.', icon: '🌅', check: (s) => done(s, [1]) },
  { id: 'two-by-two', name: 'Two by Two', desc: 'Lead every animal pair into the Ark.', icon: '🐘', check: (s) => done(s, [9]) },
  { id: 'giant-faith', name: 'Faith Bigger Than Giants', desc: 'Stand with David against Goliath.', icon: '🪨', check: (s) => done(s, [162]) },
  { id: 'eden-walker', name: 'Walker in the Garden', desc: 'Complete stories 1–5 of Genesis.', icon: '🌳', check: (s) => done(s, [1, 2, 3, 4, 5]) },
  { id: 'promise-keeper', name: 'Promise Keeper', desc: 'See the dove return and the rainbow appear.', icon: '🌈', check: (s) => done(s, [11, 12]) },
  { id: 'genesis-pilgrim', name: 'Genesis Pilgrim', desc: 'Complete every playable Genesis story.', icon: '📜', check: (s) => done(s, genesisPlayable()) },
  { id: 'scholar', name: 'Perfect Scholar', desc: 'Get a perfect score on 3 quizzes.', icon: '🎓', check: (s) => s.perfectQuizzes >= 3 },
  { id: 'seeker', name: 'Seeker of Secrets', desc: 'Discover your first hidden story.', icon: '🔍', check: (s) => s.discovered.length >= 1 },
  { id: 'treasure-hunter', name: 'Treasure Hunter', desc: 'Discover 5 hidden stories.', icon: '💎', check: (s) => s.discovered.length >= 5 },
  { id: 'faithful', name: 'Faithful Friend', desc: 'Play 3 days in a row.', icon: '🔥', check: (s) => s.streak.count >= 3 },
  { id: 'level-5', name: 'Growing in Wisdom', desc: 'Reach level 5.', icon: '⭐', check: (_s, l) => l >= 5 },
];
