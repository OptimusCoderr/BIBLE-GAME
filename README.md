# Scrolls of Light

*(working title, set in `src/game/config.ts`)*

A browser-based 3D Bible adventure for ages 8+. You walk through the stories of Scripture in a warm, low-poly world, completing quests, mini-games and quizzes, and you collect all 500 stories in the **Scroll Library**. It runs on desktop and mobile and installs as a PWA.

## Play locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # validates content, type-checks and builds into dist/
npm run preview    # serves dist/
```

Controls: **WASD / arrows** to move, **Shift** to run, **Space** to jump, **drag** to look, **E / Enter** to interact, **1 / 2 / 3** to wave, pray or cheer. Click or tap trees, flowers, rocks, birds, animals and people: they react. On touch screens, use the virtual joystick, the jump button and the on-screen action button.

## Comics (the main experience)

Scrolls of Light is now first of all a **painted Bible comic book**, read story by story in Bible order. The 3D game is still here for anyone who wants to walk a story after reading it.

- **Reader:** vertical scroll made for phones (webtoon style). Panels fade in as you scroll. Text boxes sit across panel edges so the art stays clear.
- **Lettering:** KJV scripture boxes, glowing boxes for the words God speaks, narrator captions, and speech bubbles.
- **🔊 Read to me:** reads every box aloud in order, scrolls along and highlights the line being read. It uses recorded audio when an issue has it (ElevenLabs is planned) and the device's voice until then.
- **Shelf:** all 45 Genesis stories are listed as issues; painted issues open, the rest show "Being painted…".
- **Issue 1, *In the Beginning*** (Genesis 1:1–2:3): a cover and 12 painted panels.

To add an issue: paint the panels, put them in `public/comics/<id>/`, write `src/content/comics/<id>.json`, and run `npm run validate`. See [docs/comic-style.md](docs/comic-style.md) for the art style, character sheet, lettering rules and the audio workflow.

## Phase 1 status (done)

| Area | What's in |
|---|---|
| Engine | React + React Three Fiber; reusable environment kits (garden, plains, mountain, desert, wilderness camp, village, battlefield, sea, creation, Egypt, city, and the Ark's deck in the Flood); instanced scenery; height-field terrain; circle collisions; third-person follow camera |
| Character | Customizable low-poly pilgrim (name, skin tone, hair, outfits unlocked by progress), with a 3D preview |
| Controls | Keyboard + mouse; touch joystick + action button; auto quality on phones |
| Content system | `src/content/catalog.json` has all **500 stories** (tier, era, book, environment). Playable stories are data files in `src/content/stories/<id>.json`, loaded lazily. `npm run validate` checks every file |
| Quest engine | Step types: `talk`, `reach`, `collect` (incl. animals that follow you), `deliver`, `activate`, `choice`, `timing`, `memory`, `match`, `tapCount`. Flags drive what appears in the world |
| Stories | **All of Genesis is playable (stories 1–45).** Epic Realms include Creation (1), Noah builds the Ark (9), Joseph rules Egypt (40), and David and Goliath (162, an early preview). |
| Hidden stories | 152 hidden stories show as glowing "???" cards; secret scrolls in scenes discover them (7, 8, 16, 17, 25, 28, 32, 158, 188 can be found now) |
| Progression | XP and levels, quizzes that get harder as you level up, star ratings, Scroll Library with filters, search and sharing, achievements, outfit unlocks, Bible-order unlocking, verse and Story of the Day, daily streak |
| World map | 10 eras with hub-town names, the main path in Bible order and hidden side paths |
| Safety & wellbeing | No ads, purchases or loot boxes; name filter; gentle break reminders; parental daily time limit with PIN |
| Audio | Original procedural ambient music and chimes (Web Audio); optional narration through the device's speech voice |
| Saving | Guest progress saved in `localStorage` (account sync comes in Phase 2) |

Scripture quotations are from the King James Version (public domain). Narration is paraphrased for young readers.

## The living world

- **Lighting:** real-time sun shadows that follow the player (switched off on the Low quality setting and on phones in Auto). The sky has a sun disc and glow, and clouds drift across it. In Creation there is no sun until the fourth day.
- **Water:** animated, faceted waves.
- **Wind:** trees, palms, bushes, flowers and thousands of grass blades sway in the wind. The grass parts as you walk through it (`src/three/wind.ts`).
- **Things you can touch:** bump into or click a tree and it shakes, drops leaves and sometimes fruit or a bird. Flowers burst into petals and bushes rustle as you walk through them. Rocks clack, and campfires flicker, cast light and throw embers.
- **Animals** (`src/three/Life.tsx`): sheep, goats, rabbits, deer, camels and donkeys wander. They come closer if you walk up slowly and scatter if you run at them. Tap one and it hops with a heart. Bird flocks peck at the ground and take off when you come near. There are butterflies by day, fireflies by night and drifting motes in the air.
- **People:** NPCs wave when you arrive. Tap one for a greeting.
- **You:** jump (Space or the ⤒ button) and use emotes (wave 👋, pray 🙏, cheer 🎉 with keys 1-3 or the side buttons). Running kicks up dust and widens the camera view, wading makes splashes, and the camera pulls in when a tree is in the way.
- **Effects:** a shared particle and emoji pool, `fx.burst()` and `fx.emoji()` in `src/three/fx.tsx`.

## Walk with them: key figures across their lives

The people of the Bible are characters you come back to again and again as their lives unfold (`src/content/figures.json`, `src/game/figures.ts`).

- **Life paths:** 27 key figures. Genesis has full heart-to-heart talks with Adam, Eve, Enoch, Methuselah, Noah, Abraham, Sarah, Lot, Hagar, Isaac, Rebekah, Jacob, Esau, Rachel, Leah, Joseph and Judah. David, Moses, Ruth, Samuel, Elijah, Esther, Daniel, Mary, Peter and Paul have their life paths mapped, ready for later books. Each has a chain of life chapters mapped to catalog stories, from youth to old age.
- **Heart-to-hearts:** in a playable chapter, a figure shows 💛 over their head. Walk up and choose **💛 Sit with them** (or tap them) for an unhurried conversation about where they are in life. You ask questions, then say something from your heart: encourage them, stay with them, or pray together.
- **They remember you:** your words are saved. Years later in the story they recall them. Sarah remembers you told her “God sees you”; Noah remembers the peg you hammered. People you've met before cheer and greet you by name.
- **Bonds and journal:** each talk adds a keepsake memory to your journal and grows your friendship (Stranger → Beloved friend). Chapters where you play *as* the figure (David and Goliath) also add a memory.
- **The 💛 Lives screen:** a timeline of each person's whole life. It shows the memories you made together and what you said, lets you replay chapters, and lists the chapters still to come.

Conversations are imagined and labelled as such. They stay within the Bible text, and any words in quotation marks are KJV. To add a talk to a new story, add a chapter with `npc`, `open`, `topics`, `respond` and `keepsake` to the figure in `figures.json`. `npm run validate` checks that it points at a real NPC.

## Genesis, story by story

| Arc | Stories |
|---|---|
| Beginnings (1–13) | Creation, Adam and Eve, Eden, naming the animals, the Fall, Cain and Abel, Enoch, Methuselah, the Ark, the Flood (rain and rising water around the Ark's deck), the dove, the rainbow, Babel |
| Abraham (14–25) | The call, Lot's choice, the rescue of Lot, Melchizedek, the stars, Hagar, the visitors at Mamre, pleading for Sodom, Lot's escape, Isaac's birth, Moriah, Sarah's death |
| Isaac and Jacob (26–34) | Rebekah at the well, the birthright, Isaac's wells, the stolen blessing, Bethel, Rachel and Leah, the speckled flocks, wrestling at the Jabbok, Esau's embrace |
| Joseph (35–45) | The coat and the dreams, the pit, Potiphar's house, the prison, Pharaoh's dreams, ruler of Egypt, the brothers bow, Benjamin and the silver cup, "I am Joseph", Jacob comes to Egypt, Jacob blesses his sons |

Many figures remember what you said in earlier chapters (for example, Joseph in prison recalls what you told him in the pit).

## Adding a story

1. Create `src/content/stories/<id>.json` (copy a similar story). The `id` must match the catalog number.
2. Use an existing `environment` kit and props, NPCs, quests and quiz questions.
3. Run `npm run validate`.

No code changes are needed.

## Roadmap

- **Phase 2:** online multiplayer (Colyseus/WebSocket rooms), hub towns, safe chat, friends, leaderboards, Supabase accounts and progress sync
- **Phase 3:** Exodus to Deuteronomy (Genesis is done), and playable hidden stories
- **Phase 4:** Joshua to Malachi
- **Phase 5:** the Gospels, Acts, the Epistles and Revelation
- **Phase 6:** guilds, live events, teacher mode, recorded music and narration, optimization and deployment
