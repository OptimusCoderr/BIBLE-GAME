export type Tier = 'epic' | 'scene' | 'hidden';
export type Vec2 = [number, number];

/** A row in the 500-story catalog (always present for every story). */
export interface CatalogEntry {
  id: number;
  title: string;
  ref: string;
  book: string;
  group: string;
  testament: 'OT' | 'NT';
  era: string;
  tier: Tier;
  environment: string;
}

export interface Era { id: string; name: string; hub: string; range: string; color: string; icon: string }

export interface Look {
  skin?: string;
  robe?: string;
  sash?: string;
  head?: 'none' | 'wrap' | 'hood' | 'crown' | 'helmet' | 'veil';
  headColor?: string;
  hair?: string;
  beard?: boolean;
  scale?: number;
  staff?: boolean;
  glow?: boolean;
}

export interface Verse { text: string; ref: string }

export type StepType =
  | 'talk' | 'reach' | 'collect' | 'deliver' | 'activate'
  | 'choice' | 'timing' | 'memory' | 'match' | 'tapCount';

export interface Line { who?: string; text: string }

export interface ChoiceOption { text: string; correct?: boolean; reply: string }

export interface Step {
  type: StepType;
  text: string;               // objective shown in the HUD
  npc?: string;               // talk target
  lines?: Line[];             // dialogue for talk / activate / after-text
  pos?: Vec2;                 // reach / deliver / activate target
  radius?: number;
  item?: string;              // collect: prop type of the item (log, stone, basket, fruit, animal:<kind>, star)
  count?: number;
  spawns?: Vec2[];            // explicit spawn points for collect
  scatter?: { center: Vec2; radius: number; seed?: number };
  follow?: boolean;           // collected items follow the player (animals)
  setFlags?: string[];        // flags set when the step completes
  clearFlags?: string[];
  label?: string;             // interact button label (activate / UI steps with pos)
  prompt?: string;            // choice / minigame prompt
  options?: ChoiceOption[];   // choice
  pairs?: [string, string][]; // match
  verse?: Verse;              // memory
  rounds?: number;            // timing
  speed?: number;             // timing
  theme?: string;             // minigame theme
}

export interface Quest { id: string; title: string; steps: Step[] }

export interface QuizQuestion { q: string; options: string[]; answer: number; d: 1 | 2 | 3; explain?: string }

export interface PropDef {
  type: string;
  pos: Vec2;
  y?: number;
  rot?: number;
  scale?: number;
  color?: string;
  kind?: string;          // animal kind etc
  showWhen?: string;      // flag expression: "a" | "!a" | "a&b"
}

export interface NpcDef { id: string; name: string; pos: Vec2; rot?: number; turn?: number; look: Look; showWhen?: string; pose?: 'stand' | 'lying' }

export interface SecretDef { pos: Vec2; discovers: number; hint: string; showWhen?: string }

export interface StoryContent {
  id: number;
  environment: string;
  timeOfDay?: 'day' | 'dawn' | 'dusk' | 'night';
  mood?: 'peace' | 'wonder' | 'tension' | 'night';
  worldRadius?: number;
  spawn: Vec2;
  characters: string[];
  summary: string;
  narration: string[];
  keyVerse: Verse;
  lesson: string;
  initialFlags?: string[];
  /** Floodwater: once `flag` is set the water climbs to `level`; `rain` (a flag) brings rain and darkens the sky while it rains. */
  waterRise?: { flag?: string; level?: number; rain?: string };
  props?: PropDef[];
  npcs?: NpcDef[];
  quests: Quest[];
  quiz: QuizQuestion[];
  secrets?: SecretDef[];
  reward: { xp: number; card: string; outfit?: string; badge?: string };
  unlockAfter?: number[];   // overrides Bible-order unlocking (e.g. preview realms)
  previewNote?: string;
}

export type Story = CatalogEntry & { content?: StoryContent };
