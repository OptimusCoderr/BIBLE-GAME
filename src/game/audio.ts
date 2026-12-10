// Original procedural audio: a soft ambient pad and gentle UI chimes made with
// the Web Audio API (no audio files), plus optional narration via the browser's
// speech synthesis.
import { useGame } from './store';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer: number | null = null;
let currentMood: Mood = 'peace';

export type Mood = 'peace' | 'wonder' | 'tension' | 'night';
const MOODS: Record<Mood, number[][]> = {
  // chord progressions as MIDI notes
  peace: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]],
  wonder: [[48, 55, 60, 64, 67], [53, 60, 65, 69], [45, 52, 57, 60, 64], [50, 57, 62, 65]],
  tension: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 55]],
  night: [[45, 52, 57, 64], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 59, 62]],
};
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  musicGain.connect(lp).connect(master);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

function playChord(notes: number[], dur: number) {
  if (!ctx || !musicGain) return;
  const t = ctx.currentTime;
  notes.forEach((n, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = i === 0 ? 'sine' : 'triangle';
    o.frequency.value = hz(n);
    o.detune.value = (Math.random() - 0.5) * 8;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(i === 0 ? 0.09 : 0.035, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur * 1.05);
    o.connect(g).connect(musicGain!);
    o.start(t);
    o.stop(t + dur * 1.1);
  });
  // a soft melodic bell on top
  if (Math.random() < 0.7) {
    const top = notes[notes.length - 1] + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)] + 12;
    bell(hz(top), t + dur * (0.2 + Math.random() * 0.4), 0.03, musicGain);
  }
}

function bell(f: number, when: number, vol: number, dest: AudioNode) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = f;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
  o.connect(g).connect(dest);
  o.start(when);
  o.stop(when + 1.7);
}

export function startMusic(mood: Mood = 'peace') {
  currentMood = mood;
  if (!useGame.getState().settings.music) return stopMusic();
  const c = ensure();
  if (!c || !musicGain) return;
  musicGain.gain.cancelScheduledValues(c.currentTime);
  musicGain.gain.linearRampToValueAtTime(0.8, c.currentTime + 2);
  if (musicTimer) return;
  let i = 0;
  const dur = 4.2;
  const tick = () => {
    playChord(MOODS[currentMood][i % 4], dur);
    i++;
  };
  tick();
  musicTimer = window.setInterval(tick, dur * 1000);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (ctx && musicGain) musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
}

export type Sfx = 'pickup' | 'step' | 'quest' | 'secret' | 'correct' | 'wrong' | 'click' | 'whoosh' | 'level';
export function sfx(kind: Sfx) {
  if (!useGame.getState().settings.sfx) return;
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime;
  const seq: Record<Sfx, number[]> = {
    pickup: [76, 83], step: [72, 76, 79], quest: [72, 76, 79, 84], secret: [79, 83, 86, 91, 95],
    correct: [76, 81], wrong: [60, 57], click: [84], whoosh: [55, 62, 67], level: [72, 76, 79, 84, 88],
  };
  seq[kind].forEach((n, i) => bell(hz(n), t + i * 0.09, kind === 'wrong' ? 0.05 : 0.08, master!));
}

// ---- narration (browser text-to-speech) ----
export function narrate(text: string) {
  if (!useGame.getState().settings.narration || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.92;
  u.pitch = 1.0;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => /en[-_](GB|US)/i.test(x.lang) && /female|samantha|daniel|google/i.test(x.name)) || voices.find((x) => x.lang.startsWith('en'));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}
export const stopNarration = () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };

// ---- playful one-shot sounds (synthesized) ----
export type Fun = 'boing' | 'animal' | 'splash' | 'leaves' | 'pop' | 'land' | 'bird';
let lastFun: Record<string, number> = {};
export function fun(kind: Fun, pitch = 1) {
  if (!useGame.getState().settings.sfx) return;
  const c = ensure();
  if (!c || !master) return;
  const now = c.currentTime;
  if ((lastFun[kind] ?? -1) > now - 0.06) return;
  lastFun[kind] = now;
  const noise = (dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass') => {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master!);
    src.start(now);
  };
  const tone = (f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine') => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0 * pitch, now);
    o.frequency.exponentialRampToValueAtTime(f1 * pitch, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(master!);
    o.start(now);
    o.stop(now + dur + 0.02);
  };
  switch (kind) {
    case 'boing': tone(220, 520, 0.22, 0.12, 'triangle'); break;
    case 'land': noise(0.12, 300, 0.8, 0.25, 'lowpass'); break;
    case 'pop': tone(600, 1400, 0.08, 0.1); break;
    case 'splash': noise(0.35, 1800, 0.6, 0.22); break;
    case 'leaves': noise(0.4, 3500, 0.9, 0.16); break;
    case 'bird': tone(2200, 3200, 0.09, 0.05); setTimeout(() => tone(2600, 3600, 0.08, 0.04), 110); break;
    case 'animal': tone(330, 250, 0.35, 0.09, 'sawtooth'); noise(0.3, 700, 2, 0.05); break;
  }
}
