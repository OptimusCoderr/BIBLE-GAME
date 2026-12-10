import { useEffect, useRef, useState } from 'react';
import GameCanvas from '../three/GameCanvas';
import {currentStep, flagTest, useScene} from '../game/scene';
import { figuresInStory } from '../game/figures';
import { player } from '../three/player';
import { objectivePos } from '../three/Actors';
import { doEmote, input, isTouch } from '../game/input';
import { Joystick } from './Joystick';
import { Minigame } from './Minigames';
import { HeartTalk } from './HeartTalk';
import { narrate, sfx, startMusic, stopMusic, stopNarration, type Mood } from '../game/audio';
import { eras, timeline } from '../game/content';
import { useGame } from '../game/store';
import { storyStatus } from '../game/progression';
import { TRANSLATION } from '../game/config';
import { StoryCard, TIER_LABEL } from './common';

export default function Play({ onExit, onPlay }: { onExit: () => void; onPlay: (id: number) => void }) {
  const content = useScene((s) => s.content);
  const overlay = useScene((s) => s.overlay);
  useEffect(() => {
    if (!content) return;
    const mood: Mood = content.mood ?? (content.timeOfDay === 'night' ? 'night' : 'peace');
    startMusic(mood);
    return () => { stopMusic(); stopNarration(); };
  }, [content]);
  if (!content) return null;
  return (
    <div className="play">
      <GameCanvas />
      {!overlay && <Hud onPause={() => useScene.getState().setOverlay({ kind: 'pause' })} />}
      <Overlays onExit={onExit} onPlay={onPlay} />
    </div>
  );
}

function Hud({ onPause }: { onPause: () => void }) {
  const s = useScene();
  const step = currentStep(s);
  const quest = s.content!.quests[s.questIdx];
  const touch = isTouch();
  const arrow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const p = objectivePos();
      if (arrow.current) {
        if (!p) arrow.current.style.opacity = '0';
        else {
          const dx = p[0] - player.pos.x, dz = p[1] - player.pos.z, d = Math.hypot(dx, dz);
          const y = input.camYaw;
          const fwd = dx * -Math.sin(y) + dz * -Math.cos(y), right = dx * Math.cos(y) + dz * -Math.sin(y);
          arrow.current.style.opacity = d < 3 ? '0.25' : '1';
          arrow.current.style.transform = `rotate(${Math.atan2(right, fwd)}rad)`;
          arrow.current.dataset.dist = `${Math.round(d)}m`;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <>
      <div className="hud-top">
        <div className="objective">
          <div className="q-title">{quest?.title} <span className="muted">· Quest {s.questIdx + 1}/{s.content!.quests.length}</span></div>
          <div className="q-step">{step?.text}{step?.type === 'collect' ? ` (${s.progress}/${step.count ?? 1})` : ''}</div>
          <div className="q-dots">{quest?.steps.map((_, i) => <span key={i} className={i < s.stepIdx ? 'done' : i === s.stepIdx ? 'cur' : ''} />)}</div>
        </div>
        <div className="compass"><div ref={arrow} className="arrow">➤</div></div>
        <button className="round-btn" onClick={onPause} aria-label="Menu">☰</button>
      </div>
      {s.followers.length > 0 && <div className="carry">🐾 {s.followers.length} following you</div>}
      {touch && <Joystick />}
      <div className="emotes">
        {([['wave', '👋', '1'], ['pray', '🙏', '2'], ['cheer', '🎉', '3']] as const).map(([name, icon, key]) => (
          <button key={name} className="emote-btn" aria-label={name} title={`${name} (${key})`} onClick={() => doEmote(name)}>{icon}</button>
        ))}
      </div>
      {touch && <button className="jump-btn" aria-label="Jump" onPointerDown={(e) => { e.preventDefault(); input.jump++; }}>⤒</button>}
      {s.near && (
        <button className={`interact${touch ? ' with-jump' : ''}`} onClick={() => { input.interact++; }}>
          {s.near.label}{!touch && <span className="key">E</span>}
        </button>
      )}
      {!touch && <div className="help">WASD to move · Shift run · Space jump · drag to look · E interact · 1-3 emotes · click trees, flowers &amp; animals!</div>}
    </>
  );
}

function Overlays({ onExit, onPlay }: { onExit: () => void; onPlay: (id: number) => void }) {
  const overlay = useScene((s) => s.overlay);
  const story = useScene((s) => s.story)!;
  const content = useScene((s) => s.content)!;
  if (!overlay) return null;
  switch (overlay.kind) {
    case 'intro': return <Intro />;
    case 'dialogue': return <Dialogue lines={overlay.lines} then={overlay.then} />;
    case 'choice': return <Choice />;
    case 'minigame':
      return (
        <div className="overlay center"><div className="sheet">
          <Minigame step={overlay.step} done={() => useScene.getState().trigger()} />
        </div></div>
      );
    case 'quiz': return <Quiz />;
    case 'heart': return <HeartTalk figure={overlay.figure} story={overlay.story} />;
    case 'results': return <Results onExit={onExit} onPlay={onPlay} />;
    case 'pause':
      return (
        <div className="overlay center"><div className="sheet">
          <h2>{story.title}</h2>
          <div className="muted">{story.ref}</div>
          <blockquote className="verse">“{content.keyVerse.text}”<br /><i>— {content.keyVerse.ref}</i></blockquote>
          <div className="col">
            <button className="btn primary" onClick={() => useScene.getState().setOverlay(null)}>▶ Resume</button>
            <button className="btn" onClick={() => useScene.getState().setOverlay({ kind: 'intro' })}>📖 Hear the story again</button>
            <button className="btn ghost" onClick={onExit}>🗺️ Leave to the map</button>
          </div>
          <p className="muted small">Leaving keeps your XP for completed stories only.</p>
        </div></div>
      );
  }
}

function Intro() {
  const story = useScene((s) => s.story)!;
  const content = useScene((s) => s.content)!;
  const started = useScene((s) => s.questIdx > 0 || s.stepIdx > 0);
  const [i, setI] = useState(0);
  const era = eras.find((e) => e.id === story.era)!;
  const lines = content.narration;
  useEffect(() => { narrate(lines[i]); }, [i, lines]);
  const last = i >= lines.length - 1;
  const go = () => { stopNarration(); if (started) useScene.getState().setOverlay(null); else useScene.getState().beginQuests(); };
  return (
    <div className="overlay intro">
      <div className="scroll-sheet">
        <div className="muted small">{era.icon} {era.name} · {TIER_LABEL[story.tier]}</div>
        <h1>{story.title}</h1>
        <div className="ref">{story.ref}</div>
        <p className="narration" key={i}>{lines[i]}</p>
        {last && <blockquote className="verse">“{content.keyVerse.text}”<br /><i>— {content.keyVerse.ref} ({TRANSLATION})</i></blockquote>}
        <div className="row center">
          {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>←</button>}
          {!last ? <button className="btn primary" onClick={() => { sfx('click'); setI(i + 1); }}>Continue →</button> : <button className="btn primary big" onClick={go}>{started ? 'Resume' : 'Enter the story'}</button>}
          {!last && <button className="btn ghost" onClick={() => setI(lines.length - 1)}>Skip</button>}
        </div>
        <div className="dots">{lines.map((_, k) => <span key={k} className={k === i ? 'cur' : ''} />)}</div>
      </div>
    </div>
  );
}

function Dialogue({ lines, then }: { lines: { who?: string; text: string }[]; then?: () => void }) {
  const [i, setI] = useState(0);
  const next = () => {
    sfx('click');
    if (i < lines.length - 1) setI(i + 1);
    else { stopNarration(); useScene.getState().setOverlay(null); then?.(); }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); next(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
  const l = lines[i];
  const isScripture = l.who === 'Scripture';
  return (
    <div className="overlay bottom" onClick={next}>
      <div className={`dialogue ${isScripture ? 'scripture' : ''}`}>
        {l.who && <div className="who">{isScripture ? '📖 ' : ''}{l.who}</div>}
        <div className="said">{l.text}</div>
        <div className="tap">{i < lines.length - 1 ? 'Tap to continue ▸' : 'Tap to close ▸'}</div>
      </div>
    </div>
  );
}

function Choice() {
  const overlay = useScene((s) => s.overlay);
  const [picked, setPicked] = useState<number | null>(null);
  if (overlay?.kind !== 'choice') return null;
  const step = overlay.step;
  const opt = picked !== null ? step.options![picked] : null;
  return (
    <div className="overlay center"><div className="sheet">
      <h3>{step.text}</h3>
      {step.prompt && <p className="prompt">{step.prompt}</p>}
      {!opt ? (
        <div className="col">
          {step.options!.map((o, i) => <button key={i} className="btn choice" onClick={() => { setPicked(i); sfx(o.correct ? 'correct' : 'wrong'); }}>{o.text}</button>)}
        </div>
      ) : (
        <>
          <div className={`reply ${opt.correct ? 'good' : 'soft'}`}>{opt.reply}</div>
          {opt.correct
            ? <button className="btn primary" onClick={() => useScene.getState().trigger()}>Continue</button>
            : <button className="btn" onClick={() => setPicked(null)}>Think again</button>}
        </>
      )}
    </div></div>
  );
}

function Quiz() {
  const overlay = useScene((s) => s.overlay);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  if (overlay?.kind !== 'quiz') return null;
  const qs = overlay.questions;
  const q = qs[i];
  const pick = (k: number) => { if (picked !== null) return; setPicked(k); if (k === q.answer) { setScore(score + 1); sfx('correct'); } else sfx('wrong'); };
  const next = () => {
    if (i < qs.length - 1) { setI(i + 1); setPicked(null); }
    else useScene.getState().finishQuiz(score, qs.length);
  };
  return (
    <div className="overlay center"><div className="sheet">
      <div className="muted small">📜 Scroll Quiz · Question {i + 1} of {qs.length} {'⭐'.repeat(q.d)}</div>
      <h3>{q.q}</h3>
      <div className="col">
        {q.options.map((o, k) => (
          <button key={k} className={`btn choice ${picked !== null ? (k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim') : ''}`} onClick={() => pick(k)}>{o}</button>
        ))}
      </div>
      {picked !== null && (
        <>
          {q.explain && <div className={`reply ${picked === q.answer ? 'good' : 'soft'}`}>{picked === q.answer ? '✓ ' : ''}{q.explain}</div>}
          <button className="btn primary" onClick={next}>{i < qs.length - 1 ? 'Next question →' : 'See my results'}</button>
        </>
      )}
    </div></div>
  );
}

function Results({ onExit, onPlay }: { onExit: () => void; onPlay: (id: number) => void }) {
  const overlay = useScene((s) => s.overlay);
  const story = useScene((s) => s.story)!;
  const content = useScene((s) => s.content)!;
  const found = useScene((s) => s.foundSecrets);
  const { completed, discovered, bonds } = useGame();
  if (overlay?.kind !== 'results') return null;
  const waiting = figuresInStory(story.id).filter(({ figure, chapter }) => chapter.open && !bonds[figure.id]?.met.includes(story.id) && content.npcs?.some((n) => n.id === chapter.npc && flagTest(n.showWhen, useScene.getState().flags)));
  const stars = overlay.quiz === overlay.quizMax ? 3 : overlay.quiz >= overlay.quizMax / 2 ? 2 : 1;
  const next = timeline.find((s) => s.id !== story.id && storyStatus(s, completed, discovered) === 'unlocked');
  return (
    <div className="overlay center"><div className="sheet results">
      <div className="stars">{'★'.repeat(stars)}<span className="dim">{'★'.repeat(3 - stars)}</span></div>
      <h2>Story complete!</h2>
      <div className="muted">Quiz {overlay.quiz}/{overlay.quizMax} · +{overlay.xp} XP{completed[story.id]?.plays > 1 ? ' (replay bonus)' : ''}</div>
      <div className="reward-card"><StoryCard s={story} status="completed" /><div><b>New scroll card:</b> {content.reward.card}<p className="lesson">💡 {content.lesson}</p></div></div>
      {overlay.gained.length > 0 && <ul className="gained">{overlay.gained.map((g) => <li key={g}>🎁 {g}</li>)}</ul>}
      {waiting.map(({ figure, chapter }) => (
        <button key={figure.id} className="btn choice heart-nudge" onClick={() => useScene.getState().setOverlay({ kind: 'heart', figure: figure.id, story: story.id })}>
          💛 {figure.name} would love to talk with you before you go — <b>sit with {figure.name}</b>{chapter.stage ? <span className="muted small"> ({chapter.stage})</span> : null}
        </button>
      ))}
      {found.length > 0 && <div className="note">✨ You discovered {found.length} hidden stor{found.length > 1 ? 'ies' : 'y'} here!</div>}
      <div className="row center">
        <button className="btn ghost" onClick={onExit}>🗺️ Map</button>
        <button className="btn" onClick={() => onPlay(story.id)}>↻ Replay</button>
        {next && <button className="btn primary" onClick={() => onPlay(next.id)}>Next: {next.title} →</button>}
      </div>
    </div></div>
  );
}
