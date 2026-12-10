// Props added for the full Genesis storyline: Babel, Sodom, Bethel, Egypt and more.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PropDef } from '../game/types';
import { fx } from './fx';
import { Animal } from './Animal';
import { useScene } from '../game/scene';
const useSceneFlags = () => useScene((st) => st.flags);

const L = (c: string, e?: string) => <meshLambertMaterial color={c} flatShading emissive={e ?? '#000'} />;
const glow = (c: string, o = 0.5) => <meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} />;
const _v = new THREE.Vector3();

/** Collision radius for the props defined here (scaled by def.scale). */
export const EXTRA_RADIUS: Record<string, number> = {
  kiln: 1.3, brickStack: 0.9, pyramid: 0, column: 0.45, palace: 0, obelisk: 0.6, granary: 2.2, pillarStone: 0.5, cave: 2.6,
  thicket: 1.1, saltPillar: 0.6, throne: 0.9, pot: 0.6, cart: 1.6, pit: 1.3, bed: 1.2, table: 1.0, sack: 0.5, sheaf: 0.4, statue: 0.8, ladder: 0,
  arkDeck: 0, peaks: 0, stall: 0, lamp: 0.3, cabin: 4.4, hay: 0.5, wall: 0,
};

export function ExtraProp({ def }: { def: PropDef }) {
  const c = def.color;
  switch (def.type) {
    case 'arkDeck': return <ArkDeck />;
    case 'cabin': return (
      // the roof-house over the lower decks, with the window (Genesis 6:16)
      <group>
        <mesh position-y={1.6} castShadow receiveShadow><boxGeometry args={[8.6, 3.2, 5.6]} />{L('#7a5232')}</mesh>
        <mesh position-y={3.4} rotation-z={Math.PI / 4} castShadow><boxGeometry args={[6.2, 6.2, 6]} />{L('#5e3c24')}</mesh>
        <mesh position={[0, 2.1, -2.82]}><planeGeometry args={[2.6, 0.9]} /><meshBasicMaterial color="#1e1a16" /></mesh>
        <mesh position={[0, 0.9, -2.82]}><planeGeometry args={[1.4, 1.8]} /><meshBasicMaterial color="#2a1e14" /></mesh>
      </group>);
    case 'peaks': return <Peaks />;
    case 'stall': return <Stall kind={def.kind} />;
    case 'lamp': return <Lamp />;
    case 'hay': return (<><mesh position={[0, 0.35, 0]} scale={[1, 0.6, 1]}><dodecahedronGeometry args={[0.6, 0]} />{L('#d8b85a')}</mesh>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[Math.cos(i * 1.6) * 0.5, 0.15, Math.sin(i * 1.6) * 0.5]} rotation={[0.3, i, 1.2]}><cylinderGeometry args={[0.02, 0.02, 0.6, 3]} />{L('#e8c86a')}</mesh>)}</>);
    case 'tower': return <Tower tiers={Number(def.kind ?? 4)} />;
    case 'kiln': return (<><mesh position={[0, 0.8, 0]}><sphereGeometry args={[1.2, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />{L('#a8683a')}</mesh><mesh position={[0, 0.45, 1.05]}><boxGeometry args={[0.6, 0.6, 0.3]} /><meshBasicMaterial color="#ff8c3a" /></mesh><Smoke y={2} /></>);
    case 'brickStack': return <>{[0, 1, 2].map((y) => [0, 1].map((x) => <mesh key={`${x}${y}`} position={[(x - 0.5) * 0.55 + (y % 2) * 0.15, 0.13 + y * 0.26, 0]}><boxGeometry args={[0.5, 0.24, 0.8]} />{L(y % 2 ? '#b8703e' : '#c47e48')}</mesh>))}</>;
    case 'pyramid': return <mesh position={[0, 10, 0]} rotation-y={Math.PI / 4}><coneGeometry args={[15, 20, 4]} />{L(c ?? '#e0c07a')}</mesh>;
    case 'column': return (<><mesh position={[0, 2, 0]}><cylinderGeometry args={[0.35, 0.4, 4, 8]} />{L(c ?? '#efe2c0')}</mesh><mesh position={[0, 4.15, 0]}><cylinderGeometry args={[0.6, 0.35, 0.4, 8]} />{L('#4a8ab0')}</mesh><mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.41, 0.41, 0.25, 8]} />{L('#c84a3a')}</mesh></>);
    case 'palace': return <Palace color={c} />;
    case 'obelisk': return (<><mesh position={[0, 3, 0]}><boxGeometry args={[0.9, 6, 0.9]} />{L(c ?? '#d8c08a')}</mesh><mesh position={[0, 6.35, 0]} rotation-y={Math.PI / 4}><coneGeometry args={[0.65, 0.7, 4]} />{L('#e8c14f', '#3a2a08')}</mesh></>);
    case 'wall': return <mesh position={[0, 1.5, 0]}><boxGeometry args={[8, 3, 0.8]} />{L(c ?? '#cdb48a')}</mesh>;
    case 'granary': return <>{[-1.3, 1.3].map((x) => <group key={x} position={[x, 0, 0]}><mesh position={[0, 1.6, 0]}><cylinderGeometry args={[1.1, 1.2, 3.2, 10]} />{L('#d8b880')}</mesh><mesh position={[0, 3.2, 0]}><sphereGeometry args={[1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />{L('#c8a870')}</mesh></group>)}</>;
    case 'ladder': return <Stairway />;
    case 'pillarStone': return <mesh position={[0, 0.9, 0]} scale={[0.7, 1.8, 0.5]}><dodecahedronGeometry args={[0.6, 0]} />{L('#9a938a', def.kind === 'oiled' ? '#4a3a10' : undefined)}</mesh>;
    case 'cave': return (<><mesh position={[0, 1.2, 0]} scale={[1.6, 1, 1.3]}><dodecahedronGeometry args={[2.2, 0]} />{L('#9a8a72')}</mesh><mesh position={[0, 0.9, 2.3]} rotation-x={-0.1}><circleGeometry args={[0.9, 8]} /><meshBasicMaterial color="#1a1410" /></mesh></>);
    case 'thicket': return (<><mesh position={[0, 0.6, 0]}><icosahedronGeometry args={[1.1, 0]} />{L('#4f7a3a')}</mesh>{def.kind === 'ram' && <group position={[0.9, 0, 0.6]} rotation-y={-0.8}><Animal kind="ram" /></group>}</>);
    case 'saltPillar': return (<><mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.32, 0.5, 1.6, 7]} />{L('#f4f2ec')}</mesh><mesh position={[0, 1.85, 0]}><icosahedronGeometry args={[0.28, 0]} />{L('#f4f2ec')}</mesh></>);
    case 'fireRain': return <FireRain />;
    case 'throne': return (<><mesh position={[0, 0.5, 0]}><boxGeometry args={[1.2, 1, 1]} />{L('#e8c14f', '#3a2a08')}</mesh><mesh position={[0, 1.4, -0.45]}><boxGeometry args={[1.2, 1.8, 0.15]} />{L('#3a6ab0')}</mesh><mesh position={[0, 0.05, 0.4]}><boxGeometry args={[2, 0.1, 1.6]} />{L('#c84a3a')}</mesh></>);
    case 'pot': return (<><mesh position={[0, 0.45, 0]}><sphereGeometry args={[0.45, 8, 6]} />{L('#3a2a20')}</mesh><mesh position={[0, 0.85, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.36, 8]} />{L('#b8442a')}</mesh><Smoke y={1} color="#e8e0d8" /></>);
    case 'cart': return (<><mesh position={[0, 0.9, 0]}><boxGeometry args={[1.6, 0.5, 2.6]} />{L('#8a5f3a')}</mesh>{[[0.85, 0.8], [-0.85, 0.8], [0.85, -0.8], [-0.85, -0.8]].map(([x, z], i) => <mesh key={i} position={[x, 0.45, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.45, 0.45, 0.12, 10]} />{L('#5e3d22')}</mesh>)}<mesh position={[0, 1.35, 0.3]}><boxGeometry args={[1.2, 0.4, 1.2]} />{L('#d8c08a')}</mesh></>);
    case 'pit': return (<><mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[1.1, 12]} /><meshBasicMaterial color="#1a1410" /></mesh>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.7) * 1.25, 0.15, Math.sin(i * 0.7) * 1.25]}><dodecahedronGeometry args={[0.25, 0]} />{L('#9a938a')}</mesh>)}</>);
    case 'bed': return (<><mesh position={[0, 0.3, 0]}><boxGeometry args={[1.2, 0.5, 2.2]} />{L('#8a5f3a')}</mesh><mesh position={[0, 0.6, 0.1]}><boxGeometry args={[1.1, 0.15, 2]} />{L(c ?? '#c84a3a')}</mesh><mesh position={[0, 0.75, -0.8]}><boxGeometry args={[0.7, 0.2, 0.35]} />{L('#efe2c0')}</mesh></>);
    case 'table': return (<><mesh position={[0, 0.7, 0]}><boxGeometry args={[2.2, 0.12, 1.2]} />{L('#8a5f3a')}</mesh>{[[1, 0.5], [-1, 0.5], [1, -0.5], [-1, -0.5]].map(([x, z], i) => <mesh key={i} position={[x, 0.35, z]}><boxGeometry args={[0.1, 0.7, 0.1]} />{L('#5e3d22')}</mesh>)}{def.kind === 'feast' && [-0.6, 0, 0.6].map((x) => <mesh key={x} position={[x, 0.86, 0]}><icosahedronGeometry args={[0.2, 0]} />{L(x ? '#d9a05a' : '#e0483a')}</mesh>)}</>);
    case 'sack': return <mesh position={[0, 0.4, 0]} scale={[1, 1.2, 1]}><icosahedronGeometry args={[0.42, 1]} />{L('#c9b080')}</mesh>;
    case 'sheaf': return <Sheaf bow={def.kind === 'bow'} gold={def.kind === 'gold'} />;
    case 'grain': return <Grain full={def.kind !== 'thin'} />;
    case 'reeds': return <>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.1) * 0.5, 0.8, Math.sin(i * 2.1) * 0.5]} rotation-z={Math.sin(i) * 0.15}><cylinderGeometry args={[0.03, 0.05, 1.6, 3]} />{L('#7a9a4a')}</mesh>)}</>;
    case 'statue': return (<><mesh position={[0, 0.5, 0]}><boxGeometry args={[1.4, 1, 1.4]} />{L('#cdb48a')}</mesh><mesh position={[0, 2.4, 0]}><cylinderGeometry args={[0.4, 0.55, 2.8, 6]} />{L(c ?? '#d8c08a')}</mesh><mesh position={[0, 4.1, 0]}><boxGeometry args={[0.7, 0.8, 0.8]} />{L('#e8c14f')}</mesh></>);
    case 'river': return <mesh position={[0, 0.08, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[def.kind === 'wide' ? 14 : 6, 140]} /><meshPhongMaterial color="#3f8fc0" transparent opacity={0.85} shininess={80} /></mesh>;
    case 'coat': return <Coat />;
    case 'dreamStars': return <DreamStars />;
    case 'stairs': return <>{Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0, 0.15 + i * 0.3, -i * 0.6]}><boxGeometry args={[3, 0.3, 0.6]} />{L('#d8c8a0')}</mesh>)}</>;
    default: return <mesh><boxGeometry />{L('#f0f')}</mesh>;
  }
}

function Tower({ tiers }: { tiers: number }) {
  const out = [];
  let y = 0;
  for (let i = 0; i < tiers; i++) {
    const w = 12 - i * 2.4, h = 3.2;
    out.push(<mesh key={i} position={[0, y + h / 2, 0]}><boxGeometry args={[w, h, w]} />{L(i % 2 ? '#c47e48' : '#b8703e')}</mesh>);
    out.push(<mesh key={'r' + i} position={[w / 2 - 0.6, y + h / 2, w / 2 + 0.4]} rotation-x={-0.55}><boxGeometry args={[1, 0.2, h * 1.9]} />{L('#d89a62')}</mesh>);
    y += h;
  }
  if (tiers >= 5) out.push(<mesh key="top" position={[0, y + 1.5, 0]}><boxGeometry args={[1.6, 3, 1.6]} />{L('#a85a2e')}</mesh>);
  return <>{out}</>;
}

function Palace({ color }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 3, -2]}><boxGeometry args={[18, 6, 6]} />{L(color ?? '#efe2c0')}</mesh>
      <mesh position={[0, 6.2, -2]}><boxGeometry args={[18.6, 0.5, 6.6]} />{L('#4a8ab0')}</mesh>
      <mesh position={[0, 5.4, 1.02]}><boxGeometry args={[18, 0.4, 0.05]} />{L('#c84a3a')}</mesh>
      {[-7, -4.5, -2, 2, 4.5, 7].map((x) => <group key={x} position={[x, 0, 2]}><mesh position={[0, 2.8, 0]}><cylinderGeometry args={[0.4, 0.45, 5.6, 8]} />{L('#f4ead0')}</mesh><mesh position={[0, 5.7, 0]}><cylinderGeometry args={[0.65, 0.4, 0.4, 8]} />{L('#4a9a6a')}</mesh></group>)}
      <mesh position={[0, 6.6, 2]}><boxGeometry args={[16, 0.5, 1.4]} />{L('#efe2c0')}</mesh>
      <mesh position={[0, 1.6, 1.02]}><boxGeometry args={[2.2, 3.2, 0.05]} />{L('#5a3c22')}</mesh>
    </group>
  );
}

function Smoke({ y, color = '#9a9a9a' }: { y: number; color?: string }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    if (t.current < 0.35 || !g.current) return;
    t.current = 0;
    g.current.getWorldPosition(_v);
    fx.burst(_v.x, _v.y, _v.z, { count: 1, color, speed: 0.2, up: 1, gravity: -0.3, life: 2.5, size: 0.22, spread: 0.3 });
  });
  return <group ref={g} position-y={y} />;
}

function Stairway() {
  const angels = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    angels.current?.children.forEach((a, i) => {
      const k = ((t * 0.08 + i / 6) % 1);
      const up = i % 2 === 0;
      const p = up ? k : 1 - k;
      a.position.set(Math.sin(i * 2) * 0.6, 1 + p * 40, -p * 26);
    });
  });
  return (
    <group>
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} position={[0, 0.5 + i * 1, -i * 0.66]}>
          <boxGeometry args={[3.2 - i * 0.04, 0.12, 0.7]} />
          {glow('#fff3c0', 0.55 - i * 0.011)}
        </mesh>
      ))}
      <mesh position={[0, 21, -13]} rotation-x={0.58}><cylinderGeometry args={[2.4, 1.6, 48, 12, 1, true]} />{glow('#fff8dc', 0.12)}</mesh>
      <group ref={angels}>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i}>
            <mesh><coneGeometry args={[0.35, 1.2, 6]} /><meshBasicMaterial color="#fffaf0" /></mesh>
            <mesh position-y={0.8}><sphereGeometry args={[0.2, 8, 6]} /><meshBasicMaterial color="#ffe9b0" /></mesh>
            {[1, -1].map((s) => <mesh key={s} position={[s * 0.4, 0.3, -0.1]} rotation-z={s * 0.5}><boxGeometry args={[0.6, 0.05, 0.4]} />{glow('#ffffff', 0.8)}</mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
}

function FireRain() {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    if (t.current < 0.12 || !g.current) return;
    t.current = 0;
    g.current.getWorldPosition(_v);
    const x = _v.x + (Math.random() - 0.5) * 30, z = _v.z + (Math.random() - 0.5) * 30;
    fx.burst(x, _v.y + 18, z, { count: 3, color: ['#ff8c3a', '#ffd27a', '#ff5a2a'], speed: 0.4, up: -6, gravity: 9, life: 2, size: 0.25, spread: 0.6 });
  });
  return <group ref={g} />;
}

function Sheaf({ bow, gold }: { bow: boolean; gold: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current && bow) g.current.rotation.x = 0.45 + Math.sin(clock.elapsedTime * 1.5) * 0.05; });
  return (
    <group ref={g}>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.18, 0.3, 1.4, 6]} />{L(gold ? '#f2c84a' : '#d8b860', gold ? '#5a4310' : undefined)}</mesh>
      <mesh position={[0, 1.55, 0]}><coneGeometry args={[0.35, 0.6, 6]} />{L(gold ? '#ffd75a' : '#e8c870')}</mesh>
      <mesh position={[0, 0.8, 0]}><torusGeometry args={[0.24, 0.05, 4, 8]} />{L('#8a6a3a')}</mesh>
    </group>
  );
}

function Grain({ full }: { full: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.03, 0.04, 1.6, 4]} />{L(full ? '#8aa04a' : '#a89a6a')}</mesh>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[(i % 2 ? 0.09 : -0.09), 1.2 + i * 0.12, 0]} scale={full ? 1 : 0.5}><icosahedronGeometry args={[0.1, 0]} />{L(full ? '#e8c14f' : '#b8a878')}</mesh>)}
    </group>
  );
}

function Coat() {
  const cols = ['#d84a3a', '#f2a03a', '#f2d64a', '#4aa06a', '#3a7ad8', '#8a4ab0'];
  return (
    <group position-y={1.1}>
      {cols.map((c, i) => <mesh key={c} position={[0, 0.5 - i * 0.18, 0]}><cylinderGeometry args={[0.32 + i * 0.03, 0.35 + i * 0.03, 0.18, 8]} />{L(c)}</mesh>)}
      <mesh position={[0, -0.7, 0]}><cylinderGeometry args={[0.06, 0.06, 1, 4]} />{L('#6b4a2e')}</mesh>
    </group>
  );
}

function DreamStars() {
  const g = useRef<THREE.Group>(null);
  const pts = useMemo(() => Array.from({ length: 11 }, (_, i) => [Math.cos((i / 11) * Math.PI * 2) * 6, 14 + Math.sin(i) * 1.5, Math.sin((i / 11) * Math.PI * 2) * 6] as const), []);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.1; g.current.position.y = Math.sin(clock.elapsedTime) * 0.3; } });
  return (
    <group ref={g}>
      {pts.map((p, i) => <mesh key={i} position={[p[0], p[1], p[2]]}><octahedronGeometry args={[0.5, 0]} /><meshBasicMaterial color="#fff6c0" /></mesh>)}
      <mesh position={[0, 17, 0]}><sphereGeometry args={[1.4, 16, 12]} /><meshBasicMaterial color="#ffd34d" /></mesh>
      <mesh position={[3, 16.5, 0]}><sphereGeometry args={[0.9, 16, 12]} /><meshBasicMaterial color="#e8eef8" /></mesh>
    </group>
  );
}

/** The ark's top deck: hull, planks, rails, a raised roof-house and the window. Matches the `ark` kit's deck ellipse. */
function ArkDeck() {
  const hx = 7.2, hz = 19;
  const posts = useMemo(() => Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2; return [Math.cos(a) * hx * 0.98, Math.sin(a) * hz * 0.98] as const; }), []);
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { const t = clock.elapsedTime; g.current.rotation.z = Math.sin(t * 0.5) * 0.004; g.current.rotation.x = Math.sin(t * 0.37) * 0.003; } });
  return (
    <group ref={g}>
      <mesh position-y={-2.3} scale={[hx, 1, hz]} castShadow><cylinderGeometry args={[1, 0.86, 4.6, 40]} />{L('#5a3a22')}</mesh>
      <mesh position-y={-0.02} rotation-x={-Math.PI / 2} scale={[hx, hz, 1]} receiveShadow><circleGeometry args={[1, 48]} />{L('#9a6a3e')}</mesh>
      {Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * 1.1; const w = 2 * hz * Math.sqrt(Math.max(0, 1 - (x / hx) ** 2)); return <mesh key={i} position={[x, 0, 0]} receiveShadow><boxGeometry args={[0.04, 0.03, w]} />{L('#6a4426')}</mesh>; })}
      {posts.map(([x, z], i) => <mesh key={i} position={[x, 0.5, z]} castShadow><boxGeometry args={[0.16, 1, 0.16]} />{L('#4e3220')}</mesh>)}
      <mesh position-y={1.02} rotation-x={Math.PI / 2} scale={[hx * 0.98, hz * 0.98, 1]}><torusGeometry args={[1, 0.012, 4, 64]} />{L('#4e3220')}</mesh>
      <mesh position={[0, 0.02, -13]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.7, 0.9, 16]} /><meshBasicMaterial color="#3a2414" /></mesh>
    </group>
  );
}

/** Far mountain tops. They sink as the waters prevail (flag `covered`) and peep out again on `ararat`. */
function Peaks() {
  const peaks = useMemo(() => [[-70, -60, 14], [60, -80, 18], [95, 10, 12], [-100, 30, 16], [20, 110, 13], [-40, 100, 11], [80, 80, 15]] as const, []);
  const g = useRef<THREE.Group>(null);
  const flags = useSceneFlags();
  const target = flags.includes('ararat') ? -2 : flags.includes('covered') ? -22 : 0;
  useFrame((_, dt) => { if (g.current) g.current.position.y += (target - g.current.position.y) * Math.min(1, dt * 0.25); });
  return (
    <group ref={g}>
      {peaks.map(([x, z, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={h / 2 + 2} castShadow={false}><coneGeometry args={[h * 0.9, h + 6, 6]} />{L(i === 0 ? '#7c7468' : '#6e786c')}</mesh>
          <mesh position-y={h + 3.2}><coneGeometry args={[h * 0.24, 2.4, 6]} />{L('#eeeef2')}</mesh>
        </group>
      ))}
    </group>
  );
}

function Stall({ kind }: { kind?: string }) {
  return (
    <group>
      {[[-1.4, 0], [1.4, 0]].map(([x], i) => <mesh key={i} position={[x, 0.45, 0]} castShadow><boxGeometry args={[0.12, 0.9, 2.4]} />{L('#6a4426')}</mesh>)}
      <mesh position={[0, 0.45, -1.2]} castShadow><boxGeometry args={[2.9, 0.9, 0.12]} />{L('#6a4426')}</mesh>
      <mesh position={[0, 0.06, -0.3]} scale={[1, 0.2, 1]}><dodecahedronGeometry args={[0.8, 0]} />{L('#d8b85a')}</mesh>
      {kind && <group position={[0, 0, 0.2]} scale={kind === 'elephant' || kind === 'giraffe' ? 0.6 : 0.9}><Animal kind={kind} /></group>}
    </group>
  );
}

function Lamp() {
  const f = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => { if (f.current) f.current.intensity = 6 + Math.sin(clock.elapsedTime * 9) * 0.8 + Math.sin(clock.elapsedTime * 23) * 0.5; });
  return (
    <group>
      <mesh position-y={0.8}><cylinderGeometry args={[0.05, 0.05, 1.6, 5]} />{L('#4e3220')}</mesh>
      <mesh position-y={1.65}><sphereGeometry args={[0.16, 8, 6]} />{L('#c9a46a')}</mesh>
      <mesh position-y={1.85}><coneGeometry args={[0.06, 0.18, 6]} /><meshBasicMaterial color="#ffcf6a" /></mesh>
      <pointLight ref={f} position={[0, 2, 0]} color="#ffb860" distance={7} decay={2} intensity={6} />
    </group>
  );
}
