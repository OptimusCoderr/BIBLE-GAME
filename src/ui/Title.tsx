import type { Screen } from './App';
import { GAME_NAME, TRANSLATION } from '../game/config';
import { dailyVerse, storyOfTheDay, StoryCard } from './common';
import { useGame } from '../game/store';
import { storyStatus, levelFromXp } from '../game/progression';
import { unlockAudio, startMusic, sfx } from '../game/audio';

export function Title({ onStart, go }: { onStart: () => void; go: (s: Screen) => void }) {
  const v = dailyVerse();
  const sod = storyOfTheDay();
  const { completed, discovered, streak, xp, profile } = useGame();
  const begin = () => { unlockAudio(); startMusic('peace'); sfx('whoosh'); onStart(); };
  return (
    <div className="title-screen">
      <div className="sunburst" />
      <div className="title-inner">
        <div className="logo">📜</div>
        <h1>{GAME_NAME}</h1>
        <p className="tagline">Walk through 500 stories of the Bible — from Creation to the New Jerusalem.</p>
        <button className="btn primary big" onClick={begin}>{profile.created ? `Continue, ${profile.name || 'Pilgrim'}` : 'Begin the Journey'}</button>
        {profile.created && <div className="muted small">Level {levelFromXp(xp)} · {Object.keys(completed).length} stories completed{streak.count > 1 ? ` · 🔥 ${streak.count}-day streak` : ''}</div>}
        <div className="title-panels">
          <div className="panel">
            <h3>✨ Verse of the Day</h3>
            <p className="verse">“{v.text}”</p>
            <div className="muted small">{v.ref} ({TRANSLATION})</div>
          </div>
          <div className="panel">
            <h3>📖 Story of the Day</h3>
            <StoryCard s={sod} status={storyStatus(sod, completed, discovered)} onClick={() => { unlockAudio(); go(profile.created ? 'library' : 'wardrobe'); }} />
            {sod.tier === 'hidden' && !discovered.includes(sod.id) && <div className="muted small">A hidden story waits somewhere in {sod.book}…</div>}
          </div>
        </div>
        <div className="row center">
          <button className="btn ghost" onClick={() => { unlockAudio(); go('settings'); }}>⚙️ Settings & Parents</button>
        </div>
      </div>
    </div>
  );
}
