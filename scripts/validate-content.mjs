// Validates every story JSON against the catalog and the engine's rules, so new
// stories can be added as data with confidence. Run: npm run validate
import fs from 'node:fs';

const root = new URL('../src/content/', import.meta.url);
const catalog = JSON.parse(fs.readFileSync(new URL('catalog.json', root)));
const byId = new Map(catalog.map((s) => [s.id, s]));
const STEP_TYPES = new Set(['talk', 'reach', 'collect', 'deliver', 'activate', 'choice', 'timing', 'memory', 'match', 'tapCount']);
const ENVS = new Set(['creation', 'garden', 'plains', 'mountain', 'desert', 'wildernessCamp', 'village', 'battlefield', 'sea', 'egypt', 'city', 'ark']);
const contentTs = fs.readFileSync(new URL('../game/content.ts', root), 'utf8');
const propSrc = ['Props.tsx', 'PropsGenesis.tsx'].map((f) => fs.readFileSync(new URL(`../three/${f}`, root), 'utf8')).join('\n');
const PROP_TYPES = new Set([...propSrc.matchAll(/case '([a-zA-Z]+)':/g)].map((m) => m[1]));
const errors = [];
const err = (id, m) => errors.push(`story ${id}: ${m}`);

const dir = new URL('stories/', root);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
for (const f of files) {
  const s = JSON.parse(fs.readFileSync(new URL(f, dir)));
  const id = Number(f.replace('.json', ''));
  if (s.id !== id) err(id, `file name ${f} does not match id ${s.id}`);
  if (!byId.has(id)) err(id, 'not in catalog');
  if (!ENVS.has(s.environment)) err(id, `unknown environment kit "${s.environment}"`);
  for (const k of ['summary', 'narration', 'keyVerse', 'lesson', 'quests', 'quiz', 'reward', 'spawn', 'characters']) if (!s[k]) err(id, `missing ${k}`);
  for (const p of s.props ?? []) if (!PROP_TYPES.has(p.type)) err(id, `unknown prop type "${p.type}"`);
  const npcIds = new Set((s.npcs ?? []).map((n) => n.id));
  for (const q of s.quests ?? []) {
    if (!q.steps?.length) err(id, `quest ${q.id} has no steps`);
    for (const [i, st] of (q.steps ?? []).entries()) {
      const at = `quest ${q.id} step ${i}`;
      if (!STEP_TYPES.has(st.type)) err(id, `${at}: unknown type ${st.type}`);
      if (!st.text) err(id, `${at}: missing objective text`);
      if (st.type === 'talk' && !npcIds.has(st.npc)) err(id, `${at}: npc "${st.npc}" not defined`);
      if (['reach', 'deliver', 'activate'].includes(st.type) && !st.pos) err(id, `${at}: needs pos`);
      if (st.type === 'collect' && !st.spawns && !st.scatter) err(id, `${at}: needs spawns or scatter`);
      if (st.type === 'collect' && st.spawns && st.spawns.length < (st.count ?? 1)) err(id, `${at}: fewer spawns than count`);
      if (st.type === 'choice' && !(st.options ?? []).some((o) => o.correct)) err(id, `${at}: choice has no correct option`);
      if (st.type === 'match' && !(st.pairs?.length >= 2)) err(id, `${at}: match needs pairs`);
      if (st.type === 'memory' && !st.verse?.text) err(id, `${at}: memory needs verse`);
    }
  }
  if ((s.quiz ?? []).length < 4) err(id, 'quiz needs at least 4 questions');
  for (const [i, q] of (s.quiz ?? []).entries()) {
    if (!(q.answer >= 0 && q.answer < q.options.length)) err(id, `quiz ${i}: answer index out of range`);
    if (![1, 2, 3].includes(q.d)) err(id, `quiz ${i}: difficulty must be 1-3`);
  }
  for (const sec of s.secrets ?? []) if (byId.get(sec.discovers)?.tier !== 'hidden') err(id, `secret discovers ${sec.discovers}, which is not a hidden story`);
  if (s.unlockAfter && !new RegExp(`${id}:\\s*\\[${s.unlockAfter.join(',\\s*')}\\]`).test(contentTs)) err(id, `unlockAfter ${JSON.stringify(s.unlockAfter)} must be mirrored in unlockOverrides in src/game/content.ts`);
}
// key figures: every playable chapter must point at a real NPC, and talks need content
const figures = JSON.parse(fs.readFileSync(new URL('figures.json', root)));
const loaded = new Map(files.map((f) => { const j = JSON.parse(fs.readFileSync(new URL(f, dir))); return [j.id, j]; }));
const recallRe = /^(met:\d+|said:\d+:[a-z]+)$/;
for (const fg of figures) {
  for (const c of fg.chapters) {
    const at = `figure ${fg.id} chapter ${c.story}`;
    if (!byId.has(c.story)) errors.push(`${at}: story not in catalog`);
    if (!c.stage) errors.push(`${at}: missing stage`);
    if (c.npc) {
      const st = loaded.get(c.story);
      if (!st) errors.push(`${at}: has a talk but the story is not playable`);
      else if (!(st.npcs ?? []).some((n) => n.id === c.npc)) errors.push(`${at}: npc "${c.npc}" not in story`);
      if (!c.open?.length || !c.topics?.length || !c.respond?.options?.length || !c.keepsake) errors.push(`${at}: talk needs open, topics, respond and keepsake`);
      for (const r of c.recall ?? []) if (!recallRe.test(r.if)) errors.push(`${at}: bad recall condition ${r.if}`);
    }
    if (c.as && !c.keepsake) errors.push(`${at}: "as" chapter needs a keepsake`);
  }
}
// comics: every issue must match a catalog story, have its images on disk, and unique line ids
const comicDir = new URL('comics/', root);
const comics = fs.existsSync(comicDir) ? fs.readdirSync(comicDir).filter((f) => f.endsWith('.json')) : [];
const KINDS = new Set(['scripture', 'caption', 'voice', 'speech', 'thought']);
const POS = new Set(['tl', 'tr', 'bl', 'br']);
for (const f of comics) {
  const c = JSON.parse(fs.readFileSync(new URL(f, comicDir)));
  const at = `comic ${f}`;
  if (Number(f.slice(0, 3)) !== c.id || !byId.has(c.id)) errors.push(`${at}: id must match a catalog story and the file name`);
  const dir = new URL(`../../public/comics/${f.slice(0, 3)}/`, root);
  const imgs = [c.cover, ...(c.panels ?? [])];
  for (const im of imgs) if (!im?.img || !fs.existsSync(new URL(im.img, dir))) errors.push(`${at}: missing image ${im?.img}`);
  const ids = new Set();
  for (const p of c.panels ?? []) for (const t of p.text ?? []) {
    if (ids.has(t.id)) errors.push(`${at}: duplicate line id ${t.id}`);
    ids.add(t.id);
    if (!KINDS.has(t.kind)) errors.push(`${at}: line ${t.id} has unknown kind ${t.kind}`);
    if (!POS.has(t.pos)) errors.push(`${at}: line ${t.id} has unknown pos ${t.pos}`);
    if ((t.kind === 'speech' || t.kind === 'thought') && !t.who) errors.push(`${at}: line ${t.id} needs a speaker (who)`);
    if (c.audio && !fs.existsSync(new URL(`audio/${t.id}.mp3`, dir))) errors.push(`${at}: audio is on but audio/${t.id}.mp3 is missing`);
  }
  if (!c.keyVerse?.text || !c.lesson) errors.push(`${at}: needs keyVerse and lesson`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`content ok: ${files.length} playable stories, ${catalog.length} in catalog, ${figures.length} key figures, ${comics.length} comic issue(s)`);
