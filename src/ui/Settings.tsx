import { useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { useGame } from '../game/store';
import { startMusic, stopMusic } from '../game/audio';
import { GAME_NAME } from '../game/config';

export function SettingsScreen({ go }: { go: (s: Screen) => void }) {
  const { settings, setSettings, profile, resetAll, play } = useGame();
  const [pinEntry, setPinEntry] = useState('');
  const locked = !!settings.pin && pinEntry !== settings.pin;
  const toggle = (k: 'music' | 'sfx' | 'narration') => {
    setSettings({ [k]: !settings[k] });
    if (k === 'music') (settings.music ? stopMusic() : startMusic());
  };
  return (
    <div className="screen">
      {profile.created ? <TopBar go={go} active="settings" /> : <div className="topbar"><button className="tab" onClick={() => go('title')}>← Back</button></div>}
      <div className="scroll-area narrow">
        <h1>⚙️ Settings</h1>
        <div className="panel">
          <h3>Sound</h3>
          <label className="switch"><input type="checkbox" checked={settings.music} onChange={() => toggle('music')} /> Peaceful music</label>
          <label className="switch"><input type="checkbox" checked={settings.sfx} onChange={() => toggle('sfx')} /> Sound effects</label>
          <label className="switch"><input type="checkbox" checked={settings.narration} onChange={() => toggle('narration')} /> Read stories aloud (uses your device’s voice)</label>
        </div>
        <div className="panel">
          <h3>Graphics</h3>
          <select className="input" value={settings.quality} onChange={(e) => setSettings({ quality: e.target.value as 'auto' })}>
            <option value="auto">Auto (lighter on phones)</option><option value="low">Low — smoothest</option><option value="high">High — sharpest</option>
          </select>
        </div>
        <div className="panel">
          <h3>👪 Parents</h3>
          <p className="muted small">Played today: {Math.round(play.seconds / 60)} min. No ads, no purchases, no loot boxes. Progress is saved on this device.</p>
          {settings.pin && <input className="input" inputMode="numeric" placeholder="Enter parent PIN to change" value={pinEntry} onChange={(e) => setPinEntry(e.target.value)} />}
          <fieldset disabled={locked}>
            <label className="lbl">Gentle break reminder</label>
            <select className="input" value={settings.breakEveryMin} onChange={(e) => setSettings({ breakEveryMin: Number(e.target.value) })}>
              {[0, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m ? `Every ${m} minutes` : 'Off'}</option>)}
            </select>
            <label className="lbl">Daily play limit</label>
            <select className="input" value={settings.dailyLimitMin} onChange={(e) => setSettings({ dailyLimitMin: Number(e.target.value) })}>
              {[0, 15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m ? `${m} minutes per day` : 'No limit'}</option>)}
            </select>
            <label className="lbl">Parent PIN (protects these settings)</label>
            <input className="input" inputMode="numeric" maxLength={6} placeholder="e.g. 1234 (leave empty for none)" value={settings.pin} onChange={(e) => setSettings({ pin: e.target.value.replace(/\D/g, '') })} />
            <button className="btn danger" onClick={() => { if (confirm(`Erase all ${GAME_NAME} progress on this device?`)) { resetAll(); go('title'); } }}>Reset all progress</button>
          </fieldset>
        </div>
        <div className="panel muted small">
          Scripture quotations are from the King James Version (public domain). Story narrations are paraphrased for young readers. All art and music are original and generated in the game.
        </div>
      </div>
    </div>
  );
}
