import { useMemo, useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { catalog, eras } from '../game/content';
import { storyStatus } from '../game/progression';
import { useGame } from '../game/store';
import { StoryCard } from './common';
import { StoryDetail } from './StoryDetail';
import type { CatalogEntry } from '../game/types';
import { ACHIEVEMENTS } from '../game/achievements';

export function Library({ go, play }: { go: (s: Screen) => void; play: (id: number) => void }) {
  const { completed, discovered, achievements } = useGame();
  const [testament, setTestament] = useState<'all' | 'OT' | 'NT'>('all');
  const [tier, setTier] = useState<'all' | 'epic' | 'scene' | 'hidden'>('all');
  const [era, setEra] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<CatalogEntry | null>(null);
  const [tab, setTab] = useState<'cards' | 'achievements'>('cards');
  const list = useMemo(() => catalog.filter((s) =>
    (testament === 'all' || s.testament === testament) && (tier === 'all' || s.tier === tier) && (era === 'all' || s.era === era) &&
    (!q || ((s.tier !== 'hidden' || discovered.includes(s.id)) && `${s.title} ${s.ref} ${s.book}`.toLowerCase().includes(q.toLowerCase())))), [testament, tier, era, q, discovered]);
  const collected = catalog.filter((s) => completed[s.id] || discovered.includes(s.id)).length;
  return (
    <div className="screen">
      <TopBar go={go} active="library" />
      <div className="scroll-area">
        <div className="lib-head">
          <h1>📚 The Scroll Library</h1>
          <div className="muted">{collected} / 500 scrolls collected · {Object.keys(completed).length} completed · ✨ {discovered.length} hidden found</div>
          <div className="row">
            <button className={`chip ${tab === 'cards' ? 'on' : ''}`} onClick={() => setTab('cards')}>Story cards</button>
            <button className={`chip ${tab === 'achievements' ? 'on' : ''}`} onClick={() => setTab('achievements')}>Achievements ({achievements.length}/{ACHIEVEMENTS.length})</button>
          </div>
        </div>
        {tab === 'cards' ? (
          <>
            <div className="filters">
              <input className="input" placeholder="Search stories…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="input" value={testament} onChange={(e) => setTestament(e.target.value as 'all')}><option value="all">Both Testaments</option><option value="OT">Old Testament</option><option value="NT">New Testament</option></select>
              <select className="input" value={tier} onChange={(e) => setTier(e.target.value as 'all')}><option value="all">All tiers</option><option value="epic">Epic Realms</option><option value="scene">Story Scenes</option><option value="hidden">Hidden Stories</option></select>
              <select className="input" value={era} onChange={(e) => setEra(e.target.value)}><option value="all">All eras</option>{eras.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            </div>
            <div className="cards">
              {list.map((s) => <StoryCard key={s.id} s={s} status={storyStatus(s, completed, discovered)} onClick={() => setSel(s)} />)}
            </div>
          </>
        ) : (
          <div className="achievements">
            {ACHIEVEMENTS.map((a) => (
              <div key={a.id} className={`ach ${achievements.includes(a.id) ? 'got' : ''}`}>
                <div className="ach-icon">{achievements.includes(a.id) ? a.icon : '🔒'}</div>
                <div><b>{a.name}</b><div className="muted small">{a.desc}</div></div>
              </div>
            ))}
          </div>
        )}
      </div>
      {sel && <StoryDetail s={sel} onClose={() => setSel(null)} play={play} />}
    </div>
  );
}
