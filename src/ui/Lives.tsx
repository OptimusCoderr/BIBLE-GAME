// "Lives": follow key figures through their whole story, from youth to old age,
// with the memories you've made together along the way.
import { lazy, Suspense, useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { FIGURES, bondLevel, type Figure } from '../game/figures';
import { useGame } from '../game/store';
import { byId, isPlayable } from '../game/content';
import { storyStatus } from '../game/progression';
import { Hearts } from './HeartTalk';
import { sfx } from '../game/audio';

const Preview = lazy(() => import('../three/CharacterPreview'));

export function Lives({ go, play }: { go: (s: Screen) => void; play: (id: number) => void }) {
  const bonds = useGame((s) => s.bonds);
  const [sel, setSel] = useState<Figure | null>(null);
  const [testament, setTestament] = useState<'OT' | 'NT'>('OT');
  const walked = (f: Figure) => f.chapters.filter((c) => bonds[f.id]?.met.includes(c.story) || bonds[f.id]?.keepsakes.includes(c.story)).length;
  return (
    <div className="screen">
      <TopBar go={go} active="lives" />
      <div className="scroll-area">
        {!sel ? (
          <>
            <div className="lib-head">
              <h1>💛 Lives</h1>
              <div className="muted">Walk with the people of the Bible through their whole lives. Sit with them, listen, and they’ll remember you.</div>
              <div className="row">
                <button className={`chip ${testament === 'OT' ? 'on' : ''}`} onClick={() => setTestament('OT')}>Old Testament</button>
                <button className={`chip ${testament === 'NT' ? 'on' : ''}`} onClick={() => setTestament('NT')}>New Testament</button>
              </div>
            </div>
            <div className="lives-grid">
              {FIGURES.filter((f) => f.testament === testament).map((f) => {
                const b = bonds[f.id];
                const n = walked(f);
                const open = f.chapters.some((c) => isPlayable(c.story));
                return (
                  <button key={f.id} className={`life-card ${n ? 'known' : ''} ${open ? '' : 'later'}`} onClick={() => { sfx('click'); setSel(f); }}>
                    <div className="life-icon">{f.icon}</div>
                    <div className="life-name">{f.name}</div>
                    <div className="muted small">{f.title}</div>
                    <Hearts points={b?.points ?? 0} />
                    <div className="small">{n ? `${bondLevel(b!.points).name} · ` : ''}{n}/{f.chapters.length} chapters</div>
                    <div className="life-bar"><div style={{ width: `${(n / f.chapters.length) * 100}%` }} /></div>
                    {!open && <div className="tag">Coming later</div>}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <LifeDetail f={sel} back={() => setSel(null)} play={play} />
        )}
      </div>
    </div>
  );
}

function LifeDetail({ f, back, play }: { f: Figure; back: () => void; play: (id: number) => void }) {
  const bond = useGame((s) => s.bonds[f.id]);
  const { completed, discovered } = useGame();
  const lv = bondLevel(bond?.points ?? 0);
  return (
    <div className="life-detail">
      <button className="btn ghost" onClick={back}>← All lives</button>
      <div className="life-top">
        <div className="life-preview"><Suspense fallback={<div className="life-icon big">{f.icon}</div>}><Preview look={f.look} /></Suspense></div>
        <div>
          <h1>{f.icon} {f.name}</h1>
          <div className="muted">{f.title}</div>
          <p>{f.tagline}</p>
          <div className="bond-box"><Hearts points={bond?.points ?? 0} /> <b>{bond ? lv.name : 'You haven’t met yet'}</b>{bond && lv.next !== null && <span className="muted small"> · {lv.next - bond.points} more to grow closer</span>}</div>
        </div>
      </div>
      <h2>Their life</h2>
      <ol className="timeline">
        {f.chapters.map((c, i) => {
          const s = byId.get(c.story)!;
          const status = storyStatus(s, completed, discovered);
          const met = bond?.met.includes(c.story) || bond?.keepsakes.includes(c.story);
          const said = bond?.said[c.story] ? c.respond?.options.find((o) => o.id === bond.said[c.story]) : undefined;
          const canPlay = status === 'unlocked' || status === 'completed';
          return (
            <li key={c.story} className={`tl-item ${met ? 'met' : canPlay ? 'open' : status === 'coming' ? 'coming' : 'locked'}`}>
              <div className="tl-dot">{met ? c.keepsake?.icon ?? '💛' : i + 1}</div>
              <div className="tl-body">
                <div className="tl-stage">{c.stage}{c.age ? <span className="muted small"> · {c.age}</span> : null}</div>
                <div className="muted small">{s.title} · {s.ref}{c.as ? ' · you walk in their sandals' : ''}</div>
                {met && c.keepsake && (
                  <div className="keepsake small-k"><div><b>{c.keepsake.title}</b><p>{c.keepsake.text}</p>{said && <div className="said-line">You told {f.name}: “{said.text}”</div>}</div></div>
                )}
                {!met && canPlay && c.open && status === 'completed' && <div className="note small">You walked this chapter but didn’t sit with {f.name}. Go back and look for 💛.</div>}
                {canPlay && <button className={`btn ${met ? 'ghost' : 'primary'} small`} onClick={() => play(c.story)}>{met ? '↻ Walk it again' : status === 'completed' ? `💛 Sit with ${f.name}` : '▶ Walk this chapter'}</button>}
                {status === 'locked' && <div className="muted small">🔒 Unlocks as you journey on through the Bible</div>}
                {status === 'coming' && <div className="muted small">⏳ This chapter of {f.name}’s life comes in a future update</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
