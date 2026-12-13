import { useState } from 'react';
import type { Screen } from './App';
import { TopBar } from './TopBar';
import { shelf, readIssues, assetUrl } from '../comic/comics';
import { sfx } from '../game/audio';

export function Comics({ go, open }: { go: (s: Screen) => void; open: (id: number) => void }) {
  const [read] = useState(readIssues);
  const published = shelf.filter((s) => s.published);
  return (
    <div className="screen">
      <TopBar go={go} active="comics" />
      <div className="scroll-area">
        <div className="shelf-head">
          <h2 className="comic-title">Scrolls of Light Comics</h2>
          <div className="muted">The Bible as a painted comic book, story by story. Scripture in the boxes is from the King James Version.</div>
        </div>
        <h3 className="shelf-book">Genesis</h3>
        <div className="shelf">
          {shelf.map((s, i) => (
            <button key={s.id} className={`issue-card ${s.published ? '' : 'soon'}`} disabled={!s.published}
              onClick={() => { sfx('click'); open(s.id); }}>
              {s.published
                ? <img src={assetUrl(s.id, 'cover.webp')} alt="" loading="lazy" />
                : <div className="issue-blank"><span>#{i + 1}</span></div>}
              <div className="issue-meta">
                <div className="issue-no">Issue {i + 1}{read.includes(s.id) ? ' · ✓ Read' : ''}</div>
                <div className="issue-name">{s.title}</div>
                <div className="muted small">{s.published ? s.ref : 'Being painted…'}</div>
              </div>
            </button>
          ))}
        </div>
        {published.length < shelf.length && <p className="muted small center">{published.length} of {shelf.length} Genesis issues are painted so far. New issues appear here as they are finished.</p>}
      </div>
    </div>
  );
}
