import { useEffect, useRef, useState } from 'react';
import { loadIssue, assetUrl, audioUrl, markRead, spokenText, shelf, type ComicIssue, type ComicText } from '../comic/comics';
import { sfx, stopMusic, startMusic } from '../game/audio';
import { isPlayable } from '../game/content';

type Line = { panel: number; t: ComicText };

/** Plays one line: the recorded file if the issue has audio, otherwise the device's speech voice. */
function playLine(issue: ComicIssue, t: ComicText, audioEl: HTMLAudioElement): Promise<void> {
  return new Promise((done) => {
    // never get stuck: some devices never report the end of speech
    const guard = setTimeout(() => done(), 4000 + t.text.split(/\s+/).length * 650);
    const resolve = () => { clearTimeout(guard); done(); };
    if (issue.audio) {
      audioEl.src = audioUrl(issue.id, t.id);
      audioEl.onended = () => resolve();
      audioEl.onerror = () => resolve();
      audioEl.play().catch(() => resolve());
      return;
    }
    if (!('speechSynthesis' in window)) { setTimeout(resolve, 2500); return; }
    const u = new SpeechSynthesisUtterance(spokenText(t));
    u.rate = t.kind === 'scripture' || t.kind === 'voice' ? 0.86 : 0.93;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => /en[-_](GB|US)/i.test(x.lang) && /female|samantha|daniel|google/i.test(x.name)) || voices.find((x) => x.lang.startsWith('en'));
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function Reader({ id, onExit, onOpen, onPlay }: { id: number; onExit: () => void; onOpen: (id: number) => void; onPlay: (story: number) => void }) {
  const [issue, setIssue] = useState<ComicIssue | null>(null);
  const [reading, setReading] = useState<string | null>(null); // id of the line being read aloud
  const playing = useRef(false);
  const audioEl = useRef<HTMLAudioElement>(new Audio());
  const scroller = useRef<HTMLDivElement>(null);
  const panelEls = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let alive = true;
    setIssue(null);
    loadIssue(id).then((x) => { if (alive) { setIssue(x); scroller.current?.scrollTo(0, 0); } });
    stopMusic();
    return () => { alive = false; stop(); startMusic('peace'); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // fade panels in as they scroll into view; mark read at the end
  useEffect(() => {
    if (!issue) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('seen'); if ((e.target as HTMLElement).dataset.end) markRead(issue.id); }
    }), { root: scroller.current, threshold: 0.15 });
    scroller.current?.querySelectorAll('.comic-panel, .comic-end').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [issue]);

  function stop() {
    playing.current = false;
    setReading(null);
    audioEl.current.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  async function readAloud(from = 0) {
    if (!issue) return;
    if (playing.current) { stop(); return; }
    sfx('click');
    playing.current = true;
    const lines: Line[] = issue.panels.flatMap((p, i) => p.text.map((t) => ({ panel: i, t })));
    for (let k = from; k < lines.length && playing.current; k++) {
      const { panel, t } = lines[k];
      panelEls.current[panel]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setReading(t.id);
      await playLine(issue, t, audioEl.current);
      if (playing.current) await new Promise((r) => setTimeout(r, 350));
    }
    if (playing.current) scroller.current?.querySelector('.comic-end')?.scrollIntoView({ behavior: 'smooth' });
    stop();
  }

  if (!issue) return <div className="loading">Opening the comic…</div>;
  const n = shelf.findIndex((s) => s.id === issue.id);
  const next = shelf[n + 1];
  return (
    <div className="reader">
      <div className="reader-bar">
        <button className="btn ghost small" onClick={() => { stop(); onExit(); }}>← Shelf</button>
        <div className="reader-title">{issue.title}</div>
        <button className={`btn small ${reading ? '' : 'primary'}`} onClick={() => readAloud()}>{reading ? '■ Stop' : '🔊 Read to me'}</button>
      </div>
      <div className="reader-scroll" ref={scroller}>
        <div className="comic-strip">
          <section className="comic-cover">
            <img src={assetUrl(issue.id, issue.cover.img)} alt={issue.cover.alt} width={issue.cover.w} height={issue.cover.h} />
            <div className="cover-type">
              <div className="cover-series">Scrolls of Light · {issue.book} · Issue {issue.issue}</div>
              <h1>{issue.title}</h1>
              <div className="cover-sub">{issue.subtitle}</div>
            </div>
            <div className="cover-ref">{issue.ref}</div>
          </section>

          {issue.panels.map((p, i) => (
            <section key={p.img} className="comic-panel" ref={(el) => { panelEls.current[i] = el; }}>
              {p.text.filter((t) => t.pos[0] === 't').map((t) => <Box key={t.id} t={t} on={reading === t.id} />)}
              <img src={assetUrl(issue.id, p.img)} alt={p.alt} width={p.w} height={p.h} loading={i < 2 ? 'eager' : 'lazy'} />
              {p.text.filter((t) => t.pos[0] === 'b').map((t) => <Box key={t.id} t={t} on={reading === t.id} />)}
            </section>
          ))}

          <section className="comic-end" data-end="1">
            <div className="end-stamp">The End of Issue {issue.issue}</div>
            <div className="key-verse">
              <div className="kv-label">Remember this verse</div>
              <p>“{issue.keyVerse.text}”</p>
              <div className="kv-ref">{issue.keyVerse.ref}</div>
            </div>
            <p className="lesson">{issue.lesson}</p>
            <div className="end-actions">
              {next && <button className="btn primary" disabled={!next.published} onClick={() => onOpen(next.id)}>{next.published ? `Next: ${next.title} →` : `Next: ${next.title} (coming soon)`}</button>}
              {isPlayable(issue.story) && <button className="btn" onClick={() => { stop(); onPlay(issue.story); }}>🎮 Walk this story in 3D</button>}
              <button className="btn ghost" onClick={() => { stop(); onExit(); }}>Back to the shelf</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Box({ t, on }: { t: ComicText; on: boolean }) {
  return (
    <div className={`cbox ${t.kind} pos-${t.pos} ${on ? 'reading' : ''}`}>
      {t.kind === 'speech' && t.who && <div className="cbox-who">{t.who}</div>}
      <div className="cbox-text">{t.kind === 'voice' ? `“${t.text}”` : t.text}</div>
      {t.ref && <div className="cbox-ref">{t.ref}</div>}
    </div>
  );
}
