import type { ReactNode } from 'react';
import type { CatalogEntry } from '../game/types';
import type { StoryStatus } from '../game/progression';
import { eras } from '../game/content';
import { useGame } from '../game/store';
import dailyVerses from '../content/dailyVerses.json';
import { catalog } from '../game/content';

export function Modal({ children, onClose, wide }: { children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        {onClose && <button className="close" onClick={onClose} aria-label="Close">✕</button>}
        {children}
      </div>
    </div>
  );
}

export const TIER_LABEL = { epic: 'Epic Realm', scene: 'Story Scene', hidden: 'Hidden Story' } as const;
export const ENV_ICON: Record<string, string> = {
  creation: '🌅', garden: '🌳', plains: '🌾', mountain: '⛰️', desert: '🏜️', wildernessCamp: '⛺', village: '🏘️', battlefield: '⚔️',
  sea: '🌊', river: '🏞️', palace: '🏰', temple: '🕍', prison: '⛓️', cityGate: '🏛️', heaven: '✨',
};

export function StoryCard({ s, status, onClick }: { s: CatalogEntry; status: StoryStatus; onClick?: () => void }) {
  const era = eras.find((e) => e.id === s.era)!;
  const secret = status === 'hidden';
  return (
    <button className={`card ${s.tier} ${status}`} onClick={onClick} style={{ ['--era' as string]: era.color }}>
      <div className="card-num">#{s.id}</div>
      <div className="card-icon">{secret ? '❔' : ENV_ICON[s.environment] ?? '📜'}</div>
      <div className="card-title">{secret ? '???' : s.title}</div>
      <div className="card-ref">{secret ? s.book : s.ref}</div>
      <div className="card-tier">{secret ? 'Hidden' : TIER_LABEL[s.tier]}</div>
      {status === 'completed' && <div className="card-badge">✓</div>}
    </button>
  );
}

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className="toast" onClick={() => useGame.getState().dismissToast(t.id)}>
          <span className="toast-icon">{t.icon}</span>
          <div><b>{t.title}</b>{t.text && <div className="toast-text">{t.text}</div>}</div>
        </div>
      ))}
    </div>
  );
}

const dayNumber = () => Math.floor(Date.now() / 864e5);
export const dailyVerse = () => dailyVerses[dayNumber() % dailyVerses.length];
/** Story of the Day — every other day it's a hidden story. */
export function storyOfTheDay(): CatalogEntry {
  const d = dayNumber();
  const pool = d % 2 === 0 ? catalog.filter((c) => c.tier === 'hidden') : catalog.filter((c) => c.tier !== 'hidden');
  return pool[(d * 7919) % pool.length];
}
