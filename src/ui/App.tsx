import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useGame } from '../game/store';
import { Toasts, Modal } from './common';
import { Title } from './Title';
import { MapScreen } from './MapScreen';
import { Library } from './Library';
import { Lives } from './Lives';
import { Comics } from './Comics';
import { Reader } from './Reader';
import { Wardrobe } from './Wardrobe';
import { SettingsScreen } from './Settings';
import { byId, loadStory } from '../game/content';
import { useScene } from '../game/scene';
import { startMusic, stopMusic, stopNarration } from '../game/audio';

const Play = lazy(() => import('./Play'));

export type Screen = 'title' | 'comics' | 'reader' | 'map' | 'library' | 'lives' | 'wardrobe' | 'settings' | 'play';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [loading, setLoading] = useState<string | null>(null);
  const [issueId, setIssueId] = useState(1);
  const created = useGame((s) => s.profile.created);
  const music = useGame((s) => s.settings.music);
  const settings = useGame((s) => s.settings);
  const play = useGame((s) => s.play);
  const [breakShown, setBreakShown] = useState(false);
  const lastBreak = useRef(0);
  const sessionSec = useRef(0);

  useEffect(() => { useGame.getState().checkIn(); }, []);
  useEffect(() => { if (screen !== 'play' && screen !== 'title' && screen !== 'reader') startMusic('peace'); }, [screen, music]);

  // play-time tracking: gentle break reminders and parental daily limit
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      useGame.getState().tickPlay(1);
      sessionSec.current++;
      const every = useGame.getState().settings.breakEveryMin;
      if (every > 0 && sessionSec.current - lastBreak.current >= every * 60) { lastBreak.current = sessionSec.current; setBreakShown(true); }
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const limitHit = settings.dailyLimitMin > 0 && play.seconds >= settings.dailyLimitMin * 60;

  const go = (s: Screen) => {
    if (s !== 'play') { useScene.getState().exit(); stopNarration(); }
    setScreen(s);
  };

  const startStory = async (id: number) => {
    const story = byId.get(id)!;
    setLoading(story.title);
    try {
      const content = await loadStory(id);
      await import('./Play'); // warm the 3D chunk
      useScene.getState().start(story, content);
      stopMusic();
      setScreen('play');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="app">
      {screen === 'title' && <Title onStart={() => go('comics')} go={go} />}
      {screen === 'comics' && <Comics go={go} open={(id) => { setIssueId(id); go('reader'); }} />}
      {screen === 'reader' && <Reader id={issueId} onExit={() => go('comics')} onOpen={setIssueId} onPlay={(sid) => (created ? startStory(sid) : go('wardrobe'))} />}
      {screen === 'map' && <MapScreen go={go} play={startStory} />}
      {screen === 'library' && <Library go={go} play={startStory} />}
      {screen === 'lives' && <Lives go={go} play={startStory} />}
      {screen === 'wardrobe' && <Wardrobe go={go} />}
      {screen === 'settings' && <SettingsScreen go={go} />}
      {screen === 'play' && (
        <Suspense fallback={<div className="loading">Unrolling the scroll…</div>}>
          <Play onExit={() => go('map')} onPlay={startStory} />
        </Suspense>
      )}
      {loading && <div className="loading">Unrolling the scroll…<small>{loading}</small></div>}
      <Toasts />
      {breakShown && !limitHit && (
        <Modal onClose={() => setBreakShown(false)}>
          <h2>🌿 Time for a stretch?</h2>
          <p>You’ve been journeying for a while. Rest your eyes, get a drink of water, or tell someone about the story you just played.</p>
          <p className="verse">“Come ye yourselves apart… and rest a while.” <i>— Mark 6:31</i></p>
          <button className="btn primary" onClick={() => setBreakShown(false)}>I’m refreshed!</button>
        </Modal>
      )}
      {limitHit && <LimitLock />}
    </div>
  );
}

function LimitLock() {
  const pin = useGame((s) => s.settings.pin);
  const [entry, setEntry] = useState('');
  return (
    <Modal>
      <h2>🌙 That’s all for today</h2>
      <p>You’ve reached today’s play time. Your progress is saved — come back tomorrow for a new verse and story!</p>
      {pin && (
        <div className="row">
          <input className="input" inputMode="numeric" placeholder="Parent PIN" value={entry} onChange={(e) => setEntry(e.target.value)} />
          <button className="btn" onClick={() => { if (entry === pin) useGame.getState().setSettings({ dailyLimitMin: 0 }); }}>Unlock</button>
        </div>
      )}
    </Modal>
  );
}
