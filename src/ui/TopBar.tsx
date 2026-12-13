import type { Screen } from './App';
import { useGame } from '../game/store';
import { levelProgress } from '../game/progression';
import { sfx } from '../game/audio';

export function TopBar({ go, active }: { go: (s: Screen) => void; active: Screen }) {
  const xp = useGame((s) => s.xp);
  const name = useGame((s) => s.profile.name);
  const lp = levelProgress(xp);
  const tab = (s: Screen, label: string) => (
    <button className={`tab ${active === s ? 'on' : ''}`} onClick={() => { sfx('click'); go(s); }}>{label}</button>
  );
  return (
    <div className="topbar">
      <button className="tab home" onClick={() => go('title')}>📜</button>
      {tab('comics', '📖 Comics')}
      {tab('map', '🎮 Game')}
      {tab('library', '📚 Library')}
      {tab('lives', '💛 Lives')}
      {tab('wardrobe', '👘 Me')}
      {tab('settings', '⚙️')}
      <div className="xp">
        <div className="xp-label">{name || 'Pilgrim'} · Lv {lp.level}</div>
        <div className="xp-bar"><div style={{ width: `${lp.pct * 100}%` }} /></div>
        <div className="xp-small">{lp.into}/{lp.need} XP</div>
      </div>
    </div>
  );
}
