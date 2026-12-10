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

Controls: **WASD / arrows** to move, **Shift** to run, **drag** to look, **E / Space** to interact. On touch screens, use the virtual joystick and the on-screen action button.

## Phase 1 status (done)

| Area | What's in |
|---|---|
| Engine | React + React Three Fiber; reusable environment kits (garden, plains, mountain, desert, wilderness camp, village, battlefield, sea, creation); instanced scenery; height-field terrain; circle collisions; third-person follow camera |
| Character | Customizable low-poly pilgrim (name, skin tone, hair, outfits unlocked by progress), with a 3D preview |
| Controls | Keyboard + mouse; touch joystick + action button; auto quality on phones |
| Content system | `src/content/catalog.json` has all **500 stories** (tier, era, book, environment). Playable stories are data files in `src/content/stories/<id>.json`, loaded lazily. `npm run validate` checks every file |
| Quest engine | Step types: `talk`, `reach`, `collect` (incl. animals that follow you), `deliver`, `activate`, `choice`, `timing`, `memory`, `match`, `tapCount`. Flags drive what appears in the world |
| Stories | **Epic Realms:** Creation (1), Noah builds the Ark (9), David and Goliath (162, an early preview). **Genesis scenes:** 2, 3, 4, 5, 11, 12, 14, 18, 20, 26 |
| Hidden stories | 152 hidden stories show as glowing "???" cards; secret scrolls in scenes discover them (7, 8, 16, 17, 25, 28, 158, 188 can be found now) |
| Progression | XP and levels, quizzes that get harder as you level up, star ratings, Scroll Library with filters, search and sharing, achievements, outfit unlocks, Bible-order unlocking, verse and Story of the Day, daily streak |
| World map | 10 eras with hub-town names, the main path in Bible order and hidden side paths |
| Safety & wellbeing | No ads, purchases or loot boxes; name filter; gentle break reminders; parental daily time limit with PIN |
| Audio | Original procedural ambient music and chimes (Web Audio); optional narration through the device's speech voice |
| Saving | Guest progress saved in `localStorage` (account sync comes in Phase 2) |

Scripture quotations are from the King James Version (public domain). Narration is paraphrased for young readers.

## Adding a story

1. Create `src/content/stories/<id>.json` (copy a similar story). The `id` must match the catalog number.
2. Use an existing `environment` kit and props, NPCs, quests and quiz questions.
3. Run `npm run validate`.

No code changes are needed.

## Roadmap

- **Phase 2:** online multiplayer (Colyseus/WebSocket rooms), hub towns, safe chat, friends, leaderboards, Supabase accounts and progress sync
- **Phase 3:** the rest of Genesis to Deuteronomy, and playable hidden stories
- **Phase 4:** Joshua to Malachi
- **Phase 5:** the Gospels, Acts, the Epistles and Revelation
- **Phase 6:** guilds, live events, teacher mode, recorded music and narration, optimization and deployment
