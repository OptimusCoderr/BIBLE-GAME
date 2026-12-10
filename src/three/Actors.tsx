import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { NpcDef, SecretDef, Vec2 } from '../game/types';
import { Character } from './Character';
import { Animal } from './Animal';
import { Label } from './Label';
import { heightAt, type EnvKit } from './environments';
import { world } from './world';
import {currentStep, flagTest, openUiStep, useScene, type Item, type Near} from '../game/scene';
import { figureForNpc, fillName, metBefore } from '../game/figures';
import { player } from './player';
import { useGame } from '../game/store';
import { input, npcCue } from '../game/input';
import { fun, sfx } from '../game/audio';
import { fx } from './fx';

const gy = (kit: EnvKit, x: number, z: number) => heightAt(kit, x, z) * world.lift;

// ---------------- NPCs ----------------
export function Npcs({ npcs, kit }: { npcs: NpcDef[]; kit: EnvKit }) {
  const flags = useScene((s) => s.flags);
  const talkTarget = useScene((s) => { const st = currentStep(s); return st?.type === 'talk' ? st.npc : null; });
  const shown = npcs.filter((n) => flagTest(n.showWhen, flags));
  useEffect(() => {
    const mine = shown.map((n) => ({ x: n.pos[0], z: n.pos[1], r: 0.45 * (n.look.scale ?? 1) }));
    world.colliders.push(...mine);
    return () => { world.colliders = world.colliders.filter((c) => !mine.includes(c)); };
  }, [shown.map((n) => n.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{shown.map((n, i) => <Npc key={n.id} npc={n} kit={kit} highlight={talkTarget === n.id} phase={i} />)}</>;
}

const GREETINGS = ['Shalom!', 'Peace be with you!', 'Welcome, friend!', 'The LORD bless thee!', 'Good day to you!', 'Grace and peace!'];

function Npc({ npc, kit, highlight, phase }: { npc: NpcDef; kit: EnvKit; highlight: boolean; phase: number }) {
  const g = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const lying = npc.pose === 'lying';
  const greeted = useRef(false);
  const em = useRef<{ name: '' | 'wave' | 'cheer'; t: number }>({ name: '', t: 0 });
  const [say, setSay] = useState('');
  const sayTimer = useRef<number | undefined>(undefined);
  const pose = useMemo(() => () => ({ emote: em.current.name, emoteT: em.current.t }), []);
  const storyId = useScene((st) => st.story?.id ?? 0);
  const fig = useMemo(() => figureForNpc(storyId, npc.id), [storyId, npc.id]);
  const bond = useGame((st) => (fig ? st.bonds[fig.figure.id] : undefined));
  const talked = !!fig && !!bond?.met.includes(storyId);
  const lastCue = useRef(npcCue.at);
  useEffect(() => () => window.clearTimeout(sayTimer.current), []);
  const speak = (text: string) => {
    setSay(text);
    window.clearTimeout(sayTimer.current);
    sayTimer.current = window.setTimeout(() => setSay(''), 2600);
  };
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.position.set(npc.pos[0], gy(kit, npc.pos[0], npc.pos[1]), npc.pos[1]);
    if (npcCue.at !== lastCue.current) { lastCue.current = npcCue.at; if (npcCue.id === npc.id && npcCue.name) em.current = { name: npcCue.name as 'wave', t: 0 }; }
    if (em.current.name) { em.current.t += dt; if (em.current.t > (em.current.name === ('pray' as string) ? 3.5 : 1.8)) em.current.name = ''; }
    if (lying || !body.current) return;
    const dx = player.pos.x - npc.pos[0], dz = player.pos.z - npc.pos[1];
    const pd = Math.hypot(dx, dz);
    // wave hello the first time the player comes close
    if (pd < 5.5 && !greeted.current && !useScene.getState().overlay) {
      greeted.current = true;
      const known = fig && metBefore(fig.figure, storyId, useGame.getState().bonds[fig.figure.id]);
      em.current = { name: known ? 'cheer' : 'wave', t: 0 };
      fx.emoji(known ? '💛' : '👋', npc.pos[0], gy(kit, npc.pos[0], npc.pos[1]) + 2.9 * (npc.look.scale ?? 1), npc.pos[1]);
      if (known) { speak(fillName(['{name}! You came back!', 'It’s you, {name}! My old friend!', '{name}! I hoped I’d see you again.'][Math.floor(Math.random() * 3)], useGame.getState().profile.name)); fun('pop', 1.2); }
    }
    if (pd > 14) greeted.current = false;
    const want = pd < 7 ? Math.atan2(dx, dz) : npc.rot ?? 0;
    let d = want - body.current.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    body.current.rotation.y += d * Math.min(1, dt * 4);
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    const s = useScene.getState();
    if (s.overlay) return;
    if (highlight && s.near) { sfx('click'); s.near.action(); return; }
    if (lying) return;
    em.current = { name: Math.random() < 0.3 ? 'cheer' : 'wave', t: 0 };
    if (fig && !highlight && Math.hypot(player.pos.x - npc.pos[0], player.pos.z - npc.pos[1]) < 9) { s.setOverlay({ kind: 'heart', figure: fig.figure.id, story: storyId }); return; }
    speak(highlight ? 'Come closer, I have something to tell you.' : GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
    fun('pop', 0.8);
  };
  const s = npc.look.scale ?? 1;
  return (
    <group ref={g} onClick={tap}>
      <group rotation-y={lying ? npc.turn ?? 0 : 0}>
        <group ref={body} rotation={lying ? [-Math.PI / 2, npc.rot ?? 0, 0] : [0, npc.rot ?? 0, 0]} position-y={lying ? 0.4 * s : 0}>
          <Character look={npc.look} phase={phase} pose={pose} />
        </group>
      </group>
      {lying && npc.name && <Label text={fig && !talked ? `💛 ${npc.name}` : npc.name} y={1.5} size={0.85} />}
      {!lying && <Label text={say ? `“${say}”` : fig && !talked ? `💛 ${npc.name}` : npc.name} y={2.55 * s + 0.2} size={say ? 1 : 0.9} bg={say ? 'rgba(255,250,235,0.92)' : undefined} color={say ? '#3a2614' : undefined} />}
      {highlight && <Bubble y={2.55 * s + 0.9} />}
    </group>
  );
}

function Bubble({ y }: { y: number }) {
  const r = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (r.current) { r.current.position.y = y + Math.sin(clock.elapsedTime * 3) * 0.12; r.current.rotation.y = clock.elapsedTime * 1.5; } });
  return (
    <group ref={r}>
      <mesh position={[0, 0.15, 0]}><boxGeometry args={[0.16, 0.5, 0.16]} /><meshBasicMaterial color="#ffd34d" /></mesh>
      <mesh position={[0, -0.28, 0]}><boxGeometry args={[0.16, 0.16, 0.16]} /><meshBasicMaterial color="#ffd34d" /></mesh>
    </group>
  );
}

// ---------------- Collectible items ----------------
export function Items({ kit }: { kit: EnvKit }) {
  const items = useScene((s) => s.items);
  return <>{items.filter((i) => !i.taken).map((it) => <ItemView key={it.key} it={it} kit={kit} />)}</>;
}

function ItemView({ it, kit }: { it: Item; kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  const isAnimal = it.type.startsWith('animal:');
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.position.set(it.pos[0], gy(kit, it.pos[0], it.pos[1]) + (isAnimal ? 0 : 0.35 + Math.sin(clock.elapsedTime * 2 + it.pos[0]) * 0.12), it.pos[1]);
    if (!isAnimal) g.current.rotation.y = clock.elapsedTime * 0.8;
  });
  return (
    <group ref={g}>
      <ItemModel type={it.type} />
      <mesh position-y={isAnimal ? 0.05 : -0.3} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[isAnimal ? 1.3 : 0.45, isAnimal ? 1.55 : 0.6, 20]} />
        <meshBasicMaterial color="#fff2a8" transparent opacity={0.7} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function ItemModel({ type }: { type: string }) {
  const L = (c: string) => <meshLambertMaterial color={c} flatShading />;
  if (type.startsWith('animal:')) {
    const kind = type.slice(7);
    const s = kind === 'elephant' ? 0.75 : kind === 'giraffe' ? 0.7 : 1;
    return (
      <group scale={s}>
        <group position={[-0.8, 0, 0]}><Animal kind={kind} phase={1} /></group>
        <group position={[0.8, 0, 0.3]}><Animal kind={kind} phase={2} /></group>
      </group>
    );
  }
  switch (type) {
    case 'log': return <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.18, 0.18, 1.2, 6]} />{L('#8a5f3a')}</mesh>;
    case 'stone': return <mesh><dodecahedronGeometry args={[0.25, 0]} />{L('#b9b2a6')}</mesh>;
    case 'smoothStone': return <mesh scale={[1, 0.7, 1]}><icosahedronGeometry args={[0.2, 1]} />{L('#cfc8bb')}</mesh>;
    case 'basket': return (<><mesh><cylinderGeometry args={[0.32, 0.24, 0.3, 8]} />{L('#b8894a')}</mesh><mesh position-y={0.18}><icosahedronGeometry args={[0.22, 0]} />{L('#e0483a')}</mesh></>);
    case 'bread': return <mesh scale={[1, 0.6, 1.3]}><icosahedronGeometry args={[0.25, 1]} />{L('#d9a05a')}</mesh>;
    case 'water': return (<><mesh><cylinderGeometry args={[0.18, 0.25, 0.5, 8]} />{L('#c47a4a')}</mesh><mesh position-y={0.27}><cylinderGeometry args={[0.1, 0.15, 0.1, 8]} />{L('#4fa3d6')}</mesh></>);
    case 'flower': return (<><mesh><cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />{L('#4f8a3a')}</mesh><mesh position-y={0.25}><icosahedronGeometry args={[0.16, 0]} />{L('#ff8fb1')}</mesh></>);
    case 'pack': return <mesh><boxGeometry args={[0.5, 0.35, 0.4]} />{L('#a07a4a')}</mesh>;
    case 'pitch': return <mesh><cylinderGeometry args={[0.22, 0.22, 0.4, 8]} />{L('#2a2420')}</mesh>;
    case 'brick': return <mesh><boxGeometry args={[0.5, 0.24, 0.3]} />{L('#c47e48')}</mesh>;
    case 'sack': return <mesh scale={[1, 1.2, 1]}><icosahedronGeometry args={[0.3, 1]} />{L('#c9b080')}</mesh>;
    case 'cup': return (<><mesh><cylinderGeometry args={[0.18, 0.1, 0.3, 10]} /><meshLambertMaterial color="#e8eef4" emissive="#3a4450" /></mesh><mesh position-y={-0.2}><cylinderGeometry args={[0.12, 0.14, 0.08, 10]} /><meshLambertMaterial color="#e8eef4" /></mesh></>);
    case 'coat': return <>{['#d84a3a', '#f2d64a', '#4aa06a', '#3a7ad8'].map((c, i) => <mesh key={c} position-y={0.2 - i * 0.12}><cylinderGeometry args={[0.22, 0.24, 0.12, 8]} />{L(c)}</mesh>)}</>;
    case 'wood': return <>{[-0.12, 0, 0.12].map((x) => <mesh key={x} position={[x, 0, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.06, 0.06, 0.9, 5]} />{L('#8a5f3a')}</mesh>)}</>;
    case 'bowl': return (<><mesh><sphereGeometry args={[0.25, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />{L('#8a5f3a')}</mesh><mesh rotation-x={-Math.PI / 2}><circleGeometry args={[0.23, 8]} />{L('#b8442a')}</mesh></>);
    case 'grain': return <>{[-0.1, 0, 0.1].map((x) => <mesh key={x} position={[x, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.7, 3]} />{L('#e8c14f')}</mesh>)}</>;
    case 'oil': return <mesh><cylinderGeometry args={[0.12, 0.2, 0.4, 8]} />{L('#d8c08a')}</mesh>;
    case 'seed': return <mesh><icosahedronGeometry args={[0.15, 0]} />{L('#c9a86a')}</mesh>;
    default: return <mesh><icosahedronGeometry args={[0.25, 1]} /><meshBasicMaterial color="#fff6c0" /></mesh>;
  }
}

// ---------------- Followers (animals walking behind the player) ----------------
export function Followers({ kit }: { kit: EnvKit }) {
  const followers = useScene((s) => s.followers);
  const trail = useRef<THREE.Vector3[]>([]);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const last = trail.current[0];
    if (!last || last.distanceTo(player.pos) > 0.25) trail.current.unshift(player.pos.clone());
    if (trail.current.length > 200) trail.current.pop();
    refs.current.forEach((g, i) => {
      if (!g) return;
      const p = trail.current[Math.min(trail.current.length - 1, (i + 1) * 12)] ?? player.pos;
      const prev = trail.current[Math.min(trail.current.length - 1, (i + 1) * 12 - 2)] ?? p;
      g.position.set(p.x, gy(kit, p.x, p.z), p.z);
      if (prev !== p) g.rotation.y = Math.atan2(prev.x - p.x, prev.z - p.z);
    });
  });
  return (
    <>
      {followers.map((f, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} scale={0.8}>
          <ItemModel type={f} />
        </group>
      ))}
    </>
  );
}

// ---------------- Secret scrolls (hidden stories) ----------------
export function Secrets({ secrets, kit }: { secrets: SecretDef[]; kit: EnvKit }) {
  const discovered = useGame((s) => s.discovered);
  const flags = useScene((s) => s.flags);
  return <>{secrets.filter((s) => !discovered.includes(s.discovers) && flagTest(s.showWhen, flags)).map((s) => <SecretScroll key={s.discovers} s={s} kit={kit} />)}</>;
}

function SecretScroll({ s, kit }: { s: SecretDef; kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.position.set(s.pos[0], gy(kit, s.pos[0], s.pos[1]) + 0.7 + Math.sin(clock.elapsedTime * 2) * 0.15, s.pos[1]);
    g.current.rotation.y = clock.elapsedTime;
  });
  return (
    <group ref={g}>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.12, 0.12, 0.6, 8]} /><meshLambertMaterial color="#f3e2b0" emissive="#806020" /></mesh>
      <mesh><sphereGeometry args={[0.55, 12, 10]} /><meshBasicMaterial color="#ffe27a" transparent opacity={0.25} depthWrite={false} /></mesh>
    </group>
  );
}

// ---------------- Objective marker (beam of light over the current goal) ----------------
export function objectivePos(): Vec2 | null {
  const s = useScene.getState();
  const step = currentStep(s);
  if (!step || !s.content) return null;
  if (step.type === 'talk') return s.content.npcs?.find((n) => n.id === step.npc)?.pos ?? null;
  if (step.type === 'collect') {
    let best: Vec2 | null = null, bd = Infinity;
    for (const it of s.items) if (!it.taken) { const d = Math.hypot(it.pos[0] - player.pos.x, it.pos[1] - player.pos.z); if (d < bd) { bd = d; best = it.pos; } }
    return best;
  }
  return step.pos ?? null;
}

export function ObjectiveMarker({ kit }: { kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  const orb = useRef<THREE.Mesh>(null);
  const step = useScene((s) => currentStep(s));
  useFrame(({ clock }) => {
    const p = objectivePos();
    if (!g.current) return;
    g.current.visible = !!p;
    if (!p) return;
    g.current.position.set(p[0], gy(kit, p[0], p[1]), p[1]);
    if (orb.current) { orb.current.position.y = 2.2 + Math.sin(clock.elapsedTime * 2) * 0.2; orb.current.rotation.y = clock.elapsedTime; }
  });
  const showOrb = step?.type === 'activate' || (step && ['choice', 'timing', 'memory', 'match', 'tapCount'].includes(step.type) && step.pos);
  const isTalkOrCollect = step?.type === 'talk' || step?.type === 'collect';
  return (
    <group ref={g}>
      {!isTalkOrCollect && (
        <>
          <mesh position-y={10}><cylinderGeometry args={[0.35, 0.6, 20, 10, 1, true]} /><meshBasicMaterial color="#fff1b0" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
          <mesh position-y={0.06} rotation-x={-Math.PI / 2}><ringGeometry args={[(step?.radius ?? 2.2) - 0.25, step?.radius ?? 2.2, 32]} /><meshBasicMaterial color="#ffe27a" transparent opacity={0.8} depthWrite={false} /></mesh>
        </>
      )}
      {showOrb && (
        <mesh ref={orb}><octahedronGeometry args={[0.45, 0]} /><meshBasicMaterial color="#ffe9a0" /></mesh>
      )}
    </group>
  );
}

// ---------------- Director: proximity + interaction logic ----------------
export function Director() {
  const lastInteract = useRef(input.interact);
  const fired = useRef('');
  const acc = useRef(0);
  useFrame((_, dt) => {
    acc.current += dt;
    const s = useScene.getState();
    const g = useGame.getState();
    const pressed = input.interact !== lastInteract.current;
    lastInteract.current = input.interact;
    if (s.overlay || !s.content) { if (s.near) s.setNear(null); return; }
    if (pressed && s.near) { sfx('click'); s.near.action(); return; }
    if (acc.current < 0.1) return;
    acc.current = 0;
    const px = player.pos.x, pz = player.pos.z;
    const dist = (p: Vec2) => Math.hypot(p[0] - px, p[1] - pz);

    // secrets
    for (const sec of s.content.secrets ?? []) {
      if (!g.discovered.includes(sec.discovers) && flagTest(sec.showWhen, s.flags) && dist(sec.pos) < 1.8) {
        sfx('secret');
        g.discover(sec.discovers);
        useScene.setState({ foundSecrets: [...s.foundSecrets, sec.discovers] });
      }
    }

    let want: Near | null | undefined;
    let settling = false;
    const setNear = (n: Near | null) => { want = n; };
    const step = currentStep(s);
    stepNear: if (step) {
    const key = `${s.questIdx}:${s.stepIdx}`;
    const r = step.radius ?? 2.2;
    // small delay after each step so the next one doesn't fire instantly
    if (performance.now() - s.stepStartedAt < 400) { settling = true; break stepNear; }
    switch (step.type) {
      case 'talk': {
        const npc = s.content.npcs?.find((n) => n.id === step.npc);
        if (npc && dist(npc.pos) < 2.8 + (npc.look.scale ?? 1)) setNear({ key: key + 'talk', label: `Talk to ${npc.name}`, action: () => s.trigger() });
        else setNear(null);
        break;
      }
      case 'activate':
        if (step.pos && dist(step.pos) < r) setNear({ key: key + 'act', label: step.label ?? 'Interact', action: () => s.trigger() });
        else setNear(null);
        break;
      case 'reach':
      case 'deliver':
        if (step.pos && dist(step.pos) < r && fired.current !== key) { fired.current = key; s.trigger(); }
        break;
      case 'collect':
        for (const it of s.items) if (!it.taken && dist(it.pos) < (it.type.startsWith('animal:') ? 2.0 : 1.3)) s.pickup(it.key);
        break;
      default:
        if (step.pos) {
          if (dist(step.pos) < r) setNear({ key: key + 'ui', label: step.label ?? 'Begin', action: () => openUiStep(step) });
          else setNear(null);
        }
    }
    }
    // with nothing else to do here, offer a heart-to-heart with a key figure nearby
    const cur = s.near;
    if (!settling && (want === null || (want === undefined && (!cur || cur.key.startsWith('heart:'))))) {
      let best: { id: string; name: string; fig: string; pos: Vec2 } | null = null, bd = 3.4;
      for (const n of s.content.npcs ?? []) {
        if (n.pose === 'lying' || !flagTest(n.showWhen, s.flags)) continue;
        if (step?.type === 'talk' && step.npc === n.id) continue; // the quest conversation comes first
        const fc = s.story && figureForNpc(s.story.id, n.id);
        if (!fc) continue;
        const d = dist(n.pos);
        if (d < bd) { bd = d; best = { id: n.id, name: n.name, fig: fc.figure.id, pos: n.pos }; }
      }
      if (best) {
        const b = best;
        want = { key: 'heart:' + b.id, label: `💛 Sit with ${b.name}`, action: () => {
          player.yaw = Math.atan2(b.pos[0] - player.pos.x, b.pos[1] - player.pos.z);
          useScene.getState().setOverlay({ kind: 'heart', figure: b.fig, story: s.story!.id });
        } };
      } else want = null;
    }
    if (want !== undefined) s.setNear(want);
  });
  return null;
}
