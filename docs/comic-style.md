# Scrolls of Light Comics: art and lettering guide

Every issue should look like it belongs to the same book. Use this guide for each new issue.

## How panels are made

- Panels are painted with an AI image model (Figma `generate_image`, model `gpt-image-2.5-sunburst`).
- Sizes: wide panels 1536×1024, tall panels 1024×1536, the cover 1024×1536.
- Mix wide and tall panels so the scroll has rhythm. About 10–14 panels per issue.
- Save panels as WebP (quality ~84) in `public/comics/<issue>/`, named `cover.webp`, `p01.webp`, `p02.webp`…
- No words are painted into the art. All lettering is HTML on top, so it stays sharp, translatable and readable aloud.

## The style lock (end every prompt with this)

> Style: rich painterly digital illustration with soft ink linework, visible brush texture, [palette for this scene], like a premium illustrated graphic novel for families. No text, no letters, no speech bubbles, no watermark.

Write prompts as a short director's note: what happens, the shot (wide, tall, low angle), the light and mood, then the style lock.

## Faithfulness rules

- God is never drawn as a person. Show His presence as light, glow or voice ("voice" boxes in the script).
- Keep the order of events in the Bible text. Example: no sun, moon or stars before Day 4 of Creation. Say so in the prompt ("the sky is empty of any sun disc, moon or stars").
- People are dressed modestly (Adam and Eve wear woven leaves before Genesis 3, and skins after Genesis 3:21).
- Look at every panel at full size before using it. Regenerate if anything contradicts the text.

## Character sheet (repeat these words in every prompt the character appears in)

| Character | Locked description |
|---|---|
| Adam | about twenty, warm medium-brown skin, dark brown curly hair, short dark beard, kind brown eyes, strong build, a wrap of woven green leaves from waist to knee with a leafy band over one shoulder |
| Eve | about twenty, warm medium-brown skin, long dark-brown wavy hair past her shoulders with a white flower behind her ear, kind brown eyes, a modest dress of woven green leaves from shoulders to knees |

Add each new character here the first time they are painted.

## Lettering (the issue script)

Each panel in `src/content/comics/<issue>.json` has text boxes:

| kind | Looks like | Use for |
|---|---|---|
| `scripture` | parchment box, red edge, italic | KJV quotations, always with `ref` |
| `voice` | glowing gold box | words God speaks (KJV), with `ref` |
| `caption` | yellow narrator box | the narrator, in simple words for young readers |
| `speech` | white bubble with a tail and the speaker's name | a character speaking |
| `thought` | dashed bubble | a character thinking |

`pos` puts the box across the panel's top (`tl`, `tr`) or bottom (`bl`, `br`) edge. Choose the side that keeps faces and the main action clear.

## Audio (ElevenLabs)

1. Run `node scripts/comic-audio-lines.mjs <issue> > lines.csv`. It lists every line with its file name and speaker role.
2. Record each line (suggested voices: one warm narrator, one reverent scripture reader, one deep gentle voice for God, and a voice per character).
3. Save the files as `public/comics/<issue>/audio/<line id>.mp3` (for example `02a.mp3`).
4. Set `"audio": true` in the issue JSON. `npm run validate` checks that every file is there.

Until audio is added, **Read to me** uses the device's built-in voice.
