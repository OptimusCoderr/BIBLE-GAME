import { useEffect, useMemo, useRef, useState } from 'react';
import type { Step } from '../game/types';
import { sfx } from '../game/audio';
import { TRANSLATION } from '../game/config';

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function Minigame({ step, done }: { step: Step; done: () => void }) {
  switch (step.type) {
    case 'timing': return <Timing step={step} done={done} />;
    case 'memory': return <Memory step={step} done={done} />;
    case 'match': return <Match step={step} done={done} />;
    case 'tapCount': return <TapCount step={step} done={done} />;
    default: return <button className="btn primary" onClick={done}>Continue</button>;
  }
}

const TIMING_LOOK: Record<string, [string, string]> = { sling: ['🪨', 'Release the sling!'], wrestle: ['✊', 'Hold on!'], arrow: ['🏹', 'Loose the arrow!'], stone: ['🪨', 'Heave!'] };

/** Timing challenge (sling, trumpet blast …): stop the marker inside the golden zone. */
function Timing({ step, done }: { step: Step; done: () => void }) {
  const rounds = step.rounds ?? 1;
  const [hits, setHits] = useState(0);
  const [msg, setMsg] = useState(step.prompt ?? 'Tap when the marker is in the golden zone!');
  const pos = useRef(0);
  const [, force] = useState(0);
  const zone = Math.max(0.1, 0.24 - hits * 0.04);
  useEffect(() => {
    let raf = 0, t0 = performance.now();
    const loop = (t: number) => {
      const s = (step.speed ?? 1) * (1 + hits * 0.25);
      pos.current = (Math.sin(((t - t0) / 1000) * 2.4 * s) + 1) / 2;
      force((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [hits, step.speed]);
  const release = () => {
    if (hits >= rounds) return;
    if (Math.abs(pos.current - 0.5) < zone / 2) {
      sfx('correct');
      const h = hits + 1;
      setHits(h);
      setMsg(h >= rounds ? 'Perfect!' : `Great! ${rounds - h} more.`);
      if (h >= rounds) setTimeout(done, 700);
    } else { sfx('wrong'); setMsg('Not quite — breathe, trust, and try again.'); }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); release(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="mg">
      <h3>{step.text}</h3>
      <p>{msg}</p>
      <div className="timing-bar">
        <div className="zone" style={{ left: `${(0.5 - zone / 2) * 100}%`, width: `${zone * 100}%` }} />
        <div className="marker" style={{ left: `${pos.current * 100}%` }}>{TIMING_LOOK[step.theme ?? '']?.[0] ?? '◆'}</div>
      </div>
      <div className="muted small">{hits}/{rounds}</div>
      <button className="btn primary big" onClick={release}>{TIMING_LOOK[step.theme ?? '']?.[1] ?? 'Now!'}</button>
    </div>
  );
}

/** Scripture memory: tap the pieces of the verse in order. */
function Memory({ step, done }: { step: Step; done: () => void }) {
  const verse = step.verse!;
  const chunks = useMemo(() => {
    const words = verse.text.split(/\s+/);
    const size = words.length > 14 ? 3 : words.length > 7 ? 2 : 1;
    const out: string[] = [];
    for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(' '));
    return out;
  }, [verse.text]);
  const order = useMemo(() => shuffle(chunks.map((c, i) => ({ c, i }))), [chunks]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [shake, setShake] = useState(-1);
  const tap = (i: number) => {
    if (placed.includes(i)) return;
    if (chunks[i] === chunks[placed.length]) {
      sfx('pickup');
      const p = [...placed, i];
      setPlaced(p);
      if (p.length === chunks.length) { sfx('correct'); setTimeout(done, 900); }
    } else { sfx('wrong'); setShake(i); setTimeout(() => setShake(-1), 400); }
  };
  return (
    <div className="mg">
      <h3>📖 {step.text}</h3>
      <div className="verse-build">{placed.map((i) => chunks[i]).join(' ')}<span className="caret">▌</span></div>
      <div className="chips">
        {order.map(({ c, i }) => (
          <button key={i} className={`chip ${placed.includes(i) ? 'used' : ''} ${shake === i ? 'shake' : ''}`} onClick={() => tap(i)} disabled={placed.includes(i)}>{c}</button>
        ))}
      </div>
      <div className="muted small">{verse.ref} ({TRANSLATION})</div>
    </div>
  );
}

/** Match pairs: tap an item on the left, then its partner on the right. */
function Match({ step, done }: { step: Step; done: () => void }) {
  const pairs = step.pairs ?? [];
  const right = useMemo(() => shuffle(pairs.map((p, i) => ({ t: p[1], i }))), [pairs]);
  const [sel, setSel] = useState<number | null>(null);
  const [ok, setOk] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const pick = (ri: number) => {
    if (sel === null) return;
    if (ri === sel) {
      sfx('correct');
      const n = [...ok, ri];
      setOk(n); setSel(null);
      if (n.length === pairs.length) setTimeout(done, 800);
    } else { sfx('wrong'); setBad(ri); setTimeout(() => setBad(null), 400); }
  };
  return (
    <div className="mg">
      <h3>{step.text}</h3>
      {step.prompt && <p>{step.prompt}</p>}
      <div className="match">
        <div>{pairs.map((p, i) => <button key={i} className={`chip ${sel === i ? 'on' : ''} ${ok.includes(i) ? 'used ok' : ''}`} disabled={ok.includes(i)} onClick={() => { sfx('click'); setSel(i); }}>{p[0]}</button>)}</div>
        <div>{right.map(({ t, i }) => <button key={i} className={`chip ${ok.includes(i) ? 'used ok' : ''} ${bad === i ? 'shake' : ''}`} disabled={ok.includes(i)} onClick={() => pick(i)}>{t}</button>)}</div>
      </div>
    </div>
  );
}

/** Tap things to count them (stars in the sky, days of waiting …). */
const THEME_ICONS: Record<string, string> = { bricks: '🧱', stones: '🪨', grain: '🌾', water: '💧', sheep: '🐑', wells: '⛲', rain: '🌧️', sheaves: '🌾', cows: '🐄', sacks: '💰', sons: '👤', dust: '✨' };

function TapCount({ step, done }: { step: Step; done: () => void }) {
  const n = step.count ?? 10;
  const theme = step.theme ?? 'stars';
  const total = theme === 'stars' ? n + 40 : n;
  const perRow = n > 12 ? 10 : n;
  const rows = Math.ceil(n / perRow);
  const pts = useMemo(() => Array.from({ length: total }, (_, i) => theme === 'stars'
    ? { x: 4 + Math.random() * 92, y: 6 + Math.random() * 80, s: 0.7 + Math.random() * 0.8 }
    : { x: 6 + ((i % perRow) * 88) / Math.max(1, perRow - 1), y: rows === 1 ? 40 : 12 + (Math.floor(i / perRow) * 70) / Math.max(1, rows - 1), s: rows > 2 ? 0.75 : 0.7 + Math.random() * 0.8 }), [total, n, theme, perRow, rows]);
  const [lit, setLit] = useState<number[]>([]);
  const tap = (i: number) => {
    if (lit.includes(i) || lit.length >= n) return;
    if (theme !== 'stars' && i !== lit.length) return;
    sfx('pickup');
    const l = [...lit, i];
    setLit(l);
    if (l.length >= n) { sfx('correct'); setTimeout(done, 1200); }
  };
  return (
    <div className="mg">
      <h3>{step.text}</h3>
      {step.prompt && <p>{step.prompt}</p>}
      <div className={`sky-field ${theme}`}>
        {pts.map((p, i) => (
          <button key={i} className={`tapdot ${lit.includes(i) ? 'lit' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: `${p.s * (theme === 'stars' ? 18 : 30)}px` }} onClick={() => tap(i)}>
            {theme === 'stars' ? '✦' : theme === 'days' ? (lit.includes(i) ? '☀️' : '🌙') : (THEME_ICONS[theme] ?? '●')}
            {(theme === 'days' || n > 12) && <small>{i + 1}</small>}
          </button>
        ))}
      </div>
      <div className="muted">{lit.length} / {n}{theme === 'stars' && lit.length >= n ? ' … and still more than you can count!' : ''}</div>
    </div>
  );
}
