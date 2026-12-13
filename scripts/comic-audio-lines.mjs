// Lists every line of a comic issue for recording (e.g. with ElevenLabs).
// Usage: node scripts/comic-audio-lines.mjs 1 > issue-001-lines.csv
// Save each recording as public/comics/<issue>/audio/<file>, then set "audio": true in the issue JSON.
import { readFileSync } from 'node:fs';
const id = Number(process.argv[2] || 1);
const pad = String(id).padStart(3, '0');
const issue = JSON.parse(readFileSync(new URL(`../src/content/comics/${pad}.json`, import.meta.url)));
const role = (t) => t.kind === 'voice' ? 'God (voice)' : t.kind === 'speech' || t.kind === 'thought' ? t.who : t.kind === 'scripture' ? 'Scripture reader' : 'Narrator';
const csv = (s) => `"${String(s).replace(/"/g, '""')}"`;
console.log(['file', 'speaker', 'kind', 'text', 'ref'].join(','));
for (const p of issue.panels) for (const t of p.text) {
  console.log([`${t.id}.mp3`, role(t), t.kind, t.text, t.ref || ''].map(csv).join(','));
}
