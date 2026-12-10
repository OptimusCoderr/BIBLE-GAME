import { useMemo, useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { eras, timeline } from '../game/content';
import { storyStatus } from '../game/progression';
import { useGame } from '../game/store';
import { StoryDetail } from './StoryDetail';
import { ENV_ICON } from './common';
import type { CatalogEntry } from '../game/types';

export function MapScreen({ go, play }: { go: (s: Screen) => void; play: (id: number) => void }) {
  const { completed, discovered } = useGame();
  const [sel, setSel] = useState<CatalogEntry | null>(null);
  const byEra = useMemo(() => eras.map((e) => ({ era: e, stories: timeline.filter((s) => s.era === e.id) })), []);
  const next = timeline.find((s) => storyStatus(s, completed, discovered) === 'unlocked');
  return (
    <div className="screen">
      <TopBar go={go} active="map" />
      <div className="scroll-area">
        {next && (
          <button className="continue" onClick={() => setSel(next)}>
            <span>▶ Continue your journey:</span> <b>{next.title}</b> <span className="muted">{next.ref}</span>
          </button>
        )}
        <div className="map">
          {byEra.map(({ era, stories }, ei) => {
            const main = stories.filter((s) => s.tier !== 'hidden');
            const hidden = stories.filter((s) => s.tier === 'hidden');
            const done = stories.filter((s) => completed[s.id]).length;
            const found = hidden.filter((s) => discovered.includes(s.id)).length;
            return (
              <section key={era.id} className="era" style={{ ['--era' as string]: era.color }}>
                <div className="era-head">
                  <div className="era-icon">{era.icon}</div>
                  <div>
                    <div className="era-step">Era {ei + 1}</div>
                    <h2>{era.name}</h2>
                    <div className="muted small">{era.range} · Hub town: {era.hub} <span className="soon">(opens with multiplayer)</span></div>
                  </div>
                  <div className="era-stats"><b>{done}</b>/{stories.length} stories<br />✨ {found}/{hidden.length} hidden</div>
                </div>
                <div className="path">
                  {main.map((s) => {
                    const st = storyStatus(s, completed, discovered);
                    const big = st !== 'coming';
                    return (
                      <button key={s.id} className={`node ${st} ${s.tier} ${big ? 'big' : ''}`} title={`${s.id}. ${s.title}`} onClick={() => setSel(s)}>
                        {big ? <><span className="node-icon">{st === 'locked' ? '🔒' : st === 'completed' ? '✓' : ENV_ICON[s.environment] ?? '📜'}</span><span className="node-label">{s.title}</span></> : null}
                      </button>
                    );
                  })}
                </div>
                {hidden.length > 0 && (
                  <div className="side-path">
                    <span className="muted small">Hidden side paths:</span>
                    {hidden.map((s) => (
                      <button key={s.id} className={`spark ${discovered.includes(s.id) ? 'found' : ''}`} title={discovered.includes(s.id) ? s.title : '???'} onClick={() => setSel(s)}>
                        {discovered.includes(s.id) ? '✨' : '·'}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
      {sel && <StoryDetail s={sel} onClose={() => setSel(null)} play={play} />}
    </div>
  );
}
