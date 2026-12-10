// A personal, unhurried conversation with a key figure at this moment in their life.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useScene } from '../game/scene';
import { useGame } from '../game/store';
import { bondLevel, figureById, fillName, recallLine, type RespondOption } from '../game/figures';
import { narrate, sfx, stopNarration } from '../game/audio';
import { byId } from '../game/content';
import { cueNpc, doEmote } from '../game/input';

type Msg = { who: 'them' | 'you' | 'note'; text: string };

export function Hearts({ points }: { points: number }) {
  const { level } = bondLevel(points);
  return <span className="hearts" aria-label={`${level} of 5 hearts`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= level ? 'on' : ''}>♥</span>)}</span>;
}

export function HeartTalk({ figure: fid, story }: { figure: string; story: number }) {
  const f = figureById.get(fid)!;
  const ch = f.chapters.find((c) => c.story === story)!;
  const name = useGame((s) => s.profile.name);
  const bond = useGame((s) => s.bonds[fid]);
  const npcId = ch.npc!;
  const npcName = useScene((s) => s.content?.npcs?.find((n) => n.id === npcId)?.name ?? f.name);
  const [already] = useState(() => !!bond?.met.includes(story)); // as it was when the talk began
  const [log, setLog] = useState<Msg[]>([]);
  const [queue, setQueue] = useState<Msg[]>(() => {
    const first: Msg[] = [];
    const memory = recallLine(ch, bond);
    if (already) first.push({ who: 'them', text: fillName('Back again, {name}? Sit. There’s always time for a friend.', name) });
    else if (memory) first.push({ who: 'them', text: fillName(memory, name) });
    for (const l of ch.open ?? []) first.push({ who: 'them', text: fillName(l, name) });
    return first;
  });
  const [asked, setAsked] = useState<number[]>([]);
  const [phase, setPhase] = useState<'talk' | 'respond' | 'done'>('talk');
  const [chose, setChose] = useState<RespondOption | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const typing = queue.length > 0;

  // reveal queued lines one at a time, like a real conversation
  useEffect(() => {
    if (!queue.length) return;
    const next = queue[0];
    const t = setTimeout(() => {
      setLog((l) => [...l, next]);
      setQueue((q) => q.slice(1));
      if (next.who === 'them') narrate(next.text);
    }, next.who === 'you' ? 150 : 650 + Math.min(900, next.text.length * 8));
    return () => clearTimeout(t);
  }, [queue]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [log, typing]);
  useEffect(() => { cueNpc(npcId, 'wave'); return () => stopNarration(); }, [npcId]);

  const ask = (i: number) => {
    sfx('click');
    const t = ch.topics![i];
    setAsked((a) => [...a, i]);
    setQueue((q) => [...q, { who: 'you', text: t.q }, ...t.a.map((a) => ({ who: 'them' as const, text: fillName(a, name) }))]);
  };
  const respond = (o: RespondOption) => {
    sfx(o.pray ? 'secret' : 'click');
    setChose(o);
    setPhase('done');
    setQueue((q) => [...q, { who: 'you', text: o.text }, { who: 'them', text: fillName(o.reply, name) }]);
    cueNpc(npcId, o.pray ? 'pray' : o.id === 'celebrate' ? 'cheer' : 'wave');
    useGame.getState().recordTalk(fid, story, o.id, !!o.pray);
  };
  const close = () => {
    stopNarration();
    useScene.getState().setOverlay(null);
    if (chose?.pray) setTimeout(() => doEmote('pray'), 50);
  };
  const remaining = (ch.topics ?? []).map((t, i) => ({ t, i })).filter(({ i }) => !asked.includes(i));
  const lv = bondLevel(bond?.points ?? 0);
  const entry = byId.get(story);
  const showKeepsake = phase === 'done' && !typing && ch.keepsake;
  const said = useMemo(() => (already && bond ? ch.respond?.options.find((o) => o.id === bond.said[story]) : undefined), [already, bond, ch, story]);

  return (
    <div className="overlay heart-wrap" onClick={(e) => e.stopPropagation()}>
      <div className="heart-panel">
        <div className="heart-head">
          <div className="heart-icon">{f.icon}</div>
          <div>
            <div className="heart-name">{npcName} <Hearts points={bond?.points ?? 0} /></div>
            <div className="muted small">{ch.stage}{ch.age ? ` · ${ch.age}` : ''}</div>
            {ch.mood && <div className="heart-mood">Feeling: {ch.mood}</div>}
          </div>
          <button className="round-btn small" aria-label="Close" onClick={close}>✕</button>
        </div>
        <div className="heart-log">
          {log.map((m, i) => <div key={i} className={`bubble ${m.who}`}>{m.text}</div>)}
          {typing && queue[0].who === 'them' && <div className="bubble them typing"><span /><span /><span /></div>}
          {showKeepsake && (
            <div className="keepsake">
              <div className="k-icon">{ch.keepsake!.icon}</div>
              <div><b>{already ? 'In your journal' : 'Added to your journal'}: {ch.keepsake!.title}</b><p>{ch.keepsake!.text}</p></div>
            </div>
          )}
          <div ref={end} />
        </div>
        {!typing && (
          <div className="heart-actions">
            {phase === 'talk' && (
              <>
                {remaining.map(({ t, i }) => <button key={i} className="btn choice" onClick={() => ask(i)}>💬 {t.q}</button>)}
                {said && <div className="note small">Last time you told {f.name}: “{said.text}”</div>}
                <button className="btn primary" onClick={() => { sfx('click'); setPhase('respond'); }}>{remaining.length ? 'Say something from your heart…' : 'Respond…'}</button>
              </>
            )}
            {phase === 'respond' && ch.respond && (
              <>
                <p className="heart-prompt">{fillName(ch.respond.prompt, name)}</p>
                {ch.respond.options.map((o) => <button key={o.id} className="btn choice" onClick={() => respond(o)}>{o.pray ? '🙏 ' : ''}{o.text}</button>)}
              </>
            )}
            {phase === 'done' && (
              <>
                {!already && <div className="bond-line">💛 {f.name} · {lv.name}{lv.next !== null ? '' : ' (the deepest friendship)'}</div>}
                <button className="btn primary" onClick={close}>Until next time 👋</button>
              </>
            )}
          </div>
        )}
        <div className="heart-foot muted small">An imagined conversation inspired by {ch.ref ?? entry?.ref}. Words in quotation marks are from the KJV.</div>
      </div>
    </div>
  );
}
