// Builds src/content/catalog.json (all 500 stories) from scripts/catalog.txt.
// Tier, era and environment are assigned here; full playable content lives in
// src/content/stories/<id>.json and overrides these defaults.
import fs from 'node:fs';

const src = fs.readFileSync(new URL('./catalog.txt', import.meta.url), 'utf8');

const EPIC = new Set([1, 9, 13, 24, 30, 35, 40, 48, 50, 53, 62, 65, 69, 110, 129, 141, 162, 193, 207, 216, 224, 267, 276, 280, 319, 321, 322, 338, 354, 357, 373, 378, 384, 385, 389, 396, 411, 412, 435, 441, 444, 452, 461, 479, 491, 499]);
const HIDDEN = new Set([7, 8, 16, 17, 25, 28, 32, 47, 64, 68, 72, 75, 77, 80, 81, 83, 87, 89, 93, 94, 96, 97, 98, 99, 101, 109, 113, 115, 116, 117, 120, 121, 122, 124, 125, 127, 131, 132, 133, 137, 138, 139, 151, 152, 153, 155, 157, 158, 165, 169, 171, 173, 175, 182, 185, 186, 187, 188, 189, 196, 198, 200, 201, 202, 206, 208, 213, 215, 218, 219, 222, 223, 225, 226, 228, 229, 230, 231, 232, 236, 237, 242, 243, 244, 247, 251, 253, 254, 257, 262, 266, 270, 271, 274, 278, 281, 283, 287, 290, 292, 302, 304, 305, 306, 307, 311, 312, 313, 316, 323, 324, 326, 327, 328, 330, 333, 335, 342, 343, 344, 345, 346, 348, 356, 386, 390, 404, 407, 416, 425, 426, 427, 429, 440, 451, 457, 459, 462, 463, 468, 472, 474, 476, 477, 478, 480, 485, 487, 490, 220, 221, 205]);

const ERAS = [
  ['beginnings', (id) => id <= 13],
  ['patriarchs', (id) => (id >= 14 && id <= 45) || (id >= 280 && id <= 284)],
  ['exodus', (id) => id >= 46 && id <= 104],
  ['conquest', (id) => id >= 105 && id <= 146],
  ['kings', (id) => (id >= 147 && id <= 259) || (id >= 285 && id <= 292)],
  ['exile', (id) => (id >= 260 && id <= 279) || (id >= 310 && id <= 328) || (id >= 345 && id <= 348)],
  ['prophets', (id) => (id >= 293 && id <= 309) || (id >= 329 && id <= 344)],
  ['jesus', (id) => id >= 349 && id <= 450],
  ['church', (id) => id >= 451 && id <= 488],
  ['revelation', (id) => id >= 489],
];

const REF_BOOK = { Matt: 'Matthew', Mark: 'Mark', Luke: 'Luke', John: 'John', Acts: 'Acts', Phil: 'Philippians', '1 Cor': '1 Corinthians', Eph: 'Ephesians', Gal: 'Galatians', Philemon: 'Philemon', Heb: 'Hebrews', '1 Tim': '1 Timothy', James: 'James', Rev: 'Revelation' };

const ENV_RULES = [
  ['heaven', /creation of the world|throne|lamb|seals|trumpets|new heaven|river of life|multitude|rider|dragon|patmos|ascension|vision|wheels|glory|isaiah's|transfiguration|seven churches|enoch/i],
  ['sea', /\bsea\b|storm|fish|jonah|shipwreck|walking on water|catch|flood|ship|viper|tigris|leviathan/i],
  ['battlefield', /goliath|jericho|gideon|army|amalek|victory|siege|sun stands still|chariots|trumpets, jars|jawbone|foxes|sennacherib|armor-bearer|rescues|mighty men|ehud|shamgar|jael|deborah|othniel|jephthah|shibboleth|ark captured|furious ride|fall of|falls to|defeats|ziklag|jabesh|death of saul|armor of god/i],
  ['prison', /prison|jail|cistern|lions' den|furnace|tombs|dungeon/i],
  ['palace', /palace|king|queen|pharaoh|esther|haman|mordecai|vashti|pilate|solomon|herod|absalom|mephibosheth|nathan|saul's|michal|harp|wise men|two mothers|ruler|bathsheba|jabez|dreams|joseph|potiphar|nebuchadnezzar|writing on the wall|daniel|cyrus|athaliah|jehoiachin/i],
  ['temple', /temple|tabernacle|priest|ark of the covenant|altar|atonement|feasts|blessing|dedicat|bezalel|calf|anna|zechariah|samuel|hannah|dagon|uzzah|dances|passover|musicians|law|torah|scroll|strange fire|ebenezer|pentecost|council|sinai|commandments/i],
  ['mountain', /mount|mountain|carmel|sermon|caleb|ladder|offers isaac|sees the promised land|ebal|horeb|still small voice|broom tree|whirlwind|beatitude|commission|ararat|abraham pleads/i],
  ['river', /river|jordan|basket|baptism|baptist|marah|water|naaman|axe|bethesda|ethiopian|lydia|blood|frogs|dove|rainbow/i],
  ['garden', /garden|eden|gethsemane|vineyard|field|glean|sower|seed|wheat|weeds|fig|mustard|yeast|adam|threshing|harvest|growing|lilies|naboth|fruit/i],
  ['cityGate', /gate|wall|city|jerusalem|nineveh|babylon|babel|athens|ephesus|lystra|damascus|samaria|bethlehem|cities|riot|areopagus|zacchaeus|triumphal|weeps over|ai\b|nephew|window|plot/i],
  ['wildernessCamp', /wilderness|desert|manna|quail|spies|serpent|tribes|camp|journey|hagar|census|cloud|rock|korah|staff|balaam|donkey|plague|locust|darkness|hail|livestock|gnats|exile|return|booths|lepers|ravens/i],
  ['village', /.*/],
];

const eraOf = (id) => ERAS.find(([, f]) => f(id))[0];
const envOf = (title) => ENV_RULES.find(([, re]) => re.test(title))[0];

const stories = [];
let section = '';
for (const line of src.split('\n')) {
  const h = line.match(/^## (.+)/);
  if (h) { section = h[1].trim(); continue; }
  const m = line.match(/^(\d+)\. (.+) \(([^)]+)\)\s*$/);
  if (!m) continue;
  const id = Number(m[1]);
  const title = m[2].trim();
  const ref = m[3].trim();
  let book = section;
  if (['Gospels', 'Parables', 'Passion', 'Letters'].includes(section)) {
    const key = Object.keys(REF_BOOK).sort((a, b) => b.length - a.length).find((k) => ref.startsWith(k));
    book = REF_BOOK[key] ?? section;
  }
  stories.push({
    id,
    title,
    ref,
    book,
    group: section,
    testament: id <= 348 ? 'OT' : 'NT',
    era: eraOf(id),
    tier: EPIC.has(id) ? 'epic' : HIDDEN.has(id) ? 'hidden' : 'scene',
    environment: envOf(title),
  });
}

if (stories.length !== 500) throw new Error(`expected 500 stories, got ${stories.length}`);
const counts = stories.reduce((a, s) => ((a[s.tier] = (a[s.tier] || 0) + 1), a), {});
const envs = stories.reduce((a, s) => ((a[s.environment] = (a[s.environment] || 0) + 1), a), {});
fs.writeFileSync(new URL('../src/content/catalog.json', import.meta.url), JSON.stringify(stories, null, 0).replace(/\},\{/g, '},\n{') + '\n');
console.log('catalog: 500 stories', counts, envs);
