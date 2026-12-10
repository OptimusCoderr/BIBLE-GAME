import { lazy, Suspense, useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { useGame } from '../game/store';
import { OUTFITS, SKIN_TONES, HAIR_COLORS } from '../game/outfits';
import { byId } from '../game/content';
import { sfx } from '../game/audio';

const Preview = lazy(() => import('../three/CharacterPreview'));

// Names are kept simple and safe for kids: letters, spaces, max 16 characters.
const cleanName = (n: string) => n.replace(/[^A-Za-z \-]/g, '').slice(0, 16);

export function Wardrobe({ go }: { go: (s: Screen) => void }) {
  const { profile, outfits, setProfile } = useGame();
  const [name, setName] = useState(profile.name);
  const outfit = OUTFITS.find((o) => o.id === profile.outfit) ?? OUTFITS[0];
  const look = { ...outfit.look, skin: profile.skin, hair: profile.hair };
  const first = !profile.created;
  const save = () => { setProfile({ name: cleanName(name).trim() || 'Pilgrim', created: true }); sfx('correct'); go('map'); };
  return (
    <div className="screen">
      {!first && <TopBar go={go} active="wardrobe" />}
      <div className="scroll-area">
        <div className="wardrobe">
          <div className="preview">
            <Suspense fallback={<div className="loading-inline">…</div>}><Preview look={look} /></Suspense>
          </div>
          <div className="wardrobe-panel">
            <h1>{first ? 'Who are you, traveler?' : 'Your Pilgrim'}</h1>
            <label className="lbl">Name</label>
            <input className="input" value={name} maxLength={16} placeholder="Pilgrim" onChange={(e) => setName(cleanName(e.target.value))} />
            <label className="lbl">Skin tone</label>
            <div className="swatches">{SKIN_TONES.map((c) => <button key={c} className={`sw ${profile.skin === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setProfile({ skin: c })} aria-label="skin tone" />)}</div>
            <label className="lbl">Hair</label>
            <div className="swatches">{HAIR_COLORS.map((c) => <button key={c} className={`sw ${profile.hair === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setProfile({ hair: c })} aria-label="hair color" />)}</div>
            <label className="lbl">Outfit <span className="muted small">— earn more by completing stories</span></label>
            <div className="outfits">
              {OUTFITS.map((o) => {
                const owned = outfits.includes(o.id);
                const req = typeof o.unlock === 'number' ? `Complete “${byId.get(o.unlock)?.title}”` : typeof o.unlock === 'string' && o.unlock.startsWith('level') ? `Reach level ${o.unlock.slice(6)}` : '';
                return (
                  <button key={o.id} className={`outfit ${profile.outfit === o.id ? 'on' : ''} ${owned ? '' : 'locked'}`} disabled={!owned} onClick={() => { sfx('click'); setProfile({ outfit: o.id }); }} title={owned ? o.desc : req}>
                    <span className="dot" style={{ background: o.look.robe }} /><span className="dot sm" style={{ background: o.look.sash }} />
                    <b>{owned ? o.name : '🔒 ' + o.name}</b>
                    <small>{owned ? o.desc : req}</small>
                  </button>
                );
              })}
            </div>
            <button className="btn primary big" onClick={save}>{first ? 'Start my journey →' : 'Save'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
