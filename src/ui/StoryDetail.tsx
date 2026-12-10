import { useEffect, useState } from 'react';
import type { CatalogEntry, StoryContent } from '../game/types';
import { eras, isPlayable, loadStory } from '../game/content';
import { storyStatus, requirementText } from '../game/progression';
import { useGame } from '../game/store';
import { Modal, TIER_LABEL, ENV_ICON } from './common';
import { TRANSLATION } from '../game/config';

const PHASE_BY_ERA: Record<string, number> = { beginnings: 3, patriarchs: 3, exodus: 3, conquest: 4, kings: 4, prophets: 4, exile: 4, jesus: 5, church: 5, revelation: 5 };

export function StoryDetail({ s, onClose, play }: { s: CatalogEntry; onClose: () => void; play: (id: number) => void }) {
  const { completed, discovered } = useGame();
  const status = storyStatus(s, completed, discovered);
  const era = eras.find((e) => e.id === s.era)!;
  const [content, setContent] = useState<StoryContent | null>(null);
  useEffect(() => { if (isPlayable(s.id) && status !== 'hidden') loadStory(s.id).then(setContent); }, [s.id, status]);
  const share = async () => {
    const text = `I found “${s.title}” (${s.ref}) in my Scroll Library!${content ? ` “${content.keyVerse.text}” — ${content.keyVerse.ref}` : ''}`;
    try { if (navigator.share) await navigator.share({ title: s.title, text }); else { await navigator.clipboard.writeText(text); useGame.getState().toast({ icon: '📋', title: 'Copied to share!' }); } } catch { /* cancelled */ }
  };
  if (status === 'hidden') {
    return (
      <Modal onClose={onClose}>
        <div className="detail-head hidden-glow"><div className="big-icon">❔</div><h2>A Hidden Story</h2><div className="muted">Somewhere in {s.book} · {era.name}</div></div>
        <p>This scroll is still sealed. Hidden stories are found as secret discoveries — look for glowing scrolls tucked away in the stories you play, and keep exploring!</p>
      </Modal>
    );
  }
  const c = completed[s.id];
  return (
    <Modal onClose={onClose}>
      <div className="detail-head" style={{ ['--era' as string]: era.color }}>
        <div className="big-icon">{ENV_ICON[content?.environment ?? s.environment] ?? '📜'}</div>
        <h2>{s.title}</h2>
        <div className="muted">{s.ref} · {era.name} · {TIER_LABEL[s.tier]}</div>
      </div>
      {content ? (
        <>
          <p>{content.summary}</p>
          <blockquote className="verse">“{content.keyVerse.text}”<br /><i>— {content.keyVerse.ref} ({TRANSLATION})</i></blockquote>
          <div className="muted small">Characters: {content.characters.join(', ')} · {content.quests.length} quest{content.quests.length > 1 ? 's' : ''}</div>
          {content.previewNote && <div className="note">{content.previewNote}</div>}
        </>
      ) : status === 'discovered' ? (
        <p>✨ You discovered this hidden story! Its playable scene arrives in Phase {PHASE_BY_ERA[s.era]} of development. Read it now in {s.ref}.</p>
      ) : (
        <p>This story’s playable scene arrives in Phase {PHASE_BY_ERA[s.era]} of development. You can read it today in {s.ref}.</p>
      )}
      {c && <div className="note">✓ Completed · best quiz {c.quiz}/{c.quizMax} · played {c.plays}×</div>}
      <div className="row">
        {(status === 'unlocked' || status === 'completed') && <button className="btn primary" onClick={() => { onClose(); play(s.id); }}>{status === 'completed' ? '↻ Play again' : '▶ Enter story'}</button>}
        {status === 'locked' && <div className="note">🔒 {requirementText(s.id)} to unlock.</div>}
        <button className="btn ghost" onClick={share}>📤 Share card</button>
      </div>
    </Modal>
  );
}
