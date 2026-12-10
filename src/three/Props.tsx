import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { fx } from './fx';
import { fun } from '../game/audio';
import * as THREE from 'three';
import type { PropDef } from '../game/types';
import { Animal } from './Animal';
import { heightAt, type EnvKit } from './environments';
import { world } from './world';
import { flagTest, useScene } from '../game/scene';
import { rand } from './World';
import { ExtraProp, EXTRA_RADIUS } from './PropsGenesis';

const L = (c: string, e?: string) => <meshLambertMaterial color={c} flatShading emissive={e ?? '#000'} />;
const glowMat = (c: string, o = 0.5) => <meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} />;

const RADIUS: Record<string, number> = {
  tree: 0.6, oak: 0.9, palm: 0.5, fruitTree: 0.6, rock: 0.8, tent: 1.8, house: 2.4, well: 1.1, altar: 1.0, stoneAltar: 1.0,
  ark: 0, treeOfLife: 1.0, treeKnowledge: 1.0, trough: 1.0, logPile: 1.0, boulder: 1.6, tower: 6.5,
};
const ARK_COLLIDERS = (x: number, z: number, rot: number) => {
  const out = [] as { x: number; z: number; r: number }[];
  for (let i = -3; i <= 3; i++) out.push({ x: x + Math.sin(rot) * i * 2.2, z: z + Math.cos(rot) * i * 2.2, r: 2.4 });
  return out;
};

export function Props({ defs, kit }: { defs: PropDef[]; kit: EnvKit }) {
  const flags = useScene((s) => s.flags);
  const visible = defs.filter((d) => flagTest(d.showWhen, flags));
  useEffect(() => {
    const cols: { x: number; z: number; r: number }[] = [];
    for (const d of visible) {
      if (d.type === 'ark' && d.kind !== 'frame') cols.push(...ARK_COLLIDERS(d.pos[0], d.pos[1], d.rot ?? 0));
      if (d.type === 'palace' || d.type === 'wall') {
        const rot = d.rot ?? 0, sc = d.scale ?? 1, n = d.type === 'palace' ? 6 : 4, step = d.type === 'palace' ? 3 : 2, off = d.type === 'palace' ? -1.5 : 0;
        for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * step * sc; cols.push({ x: d.pos[0] + Math.cos(rot) * lx + Math.sin(rot) * off * sc, z: d.pos[1] - Math.sin(rot) * lx + Math.cos(rot) * off * sc, r: (d.type === 'palace' ? 3.2 : 1.1) * sc }); }
      }
      const r = RADIUS[d.type] ?? EXTRA_RADIUS[d.type];
      if (r) cols.push({ x: d.pos[0], z: d.pos[1], r: r * (d.scale ?? 1) });
    }
    world.propColliders = cols;
  }, [visible.map((v) => v.type + v.pos.join()).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {visible.map((d, i) => (
        <Grow key={`${d.type}-${d.pos.join(',')}-${i}`}>
          <PropAt def={d} kit={kit} />
        </Grow>
      ))}
    </>
  );
}

function Grow({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const s = useRef(0.01);
  useFrame((_, dt) => {
    if (s.current >= 1 || !g.current) return;
    s.current = Math.min(1, s.current + dt * 1.6);
    const e = 1 - Math.pow(1 - s.current, 3);
    g.current.scale.setScalar(e);
  });
  return <group ref={g} scale={0.01}>{children}</group>;
}

function PropAt({ def, kit }: { def: PropDef; kit: EnvKit }) {
  const [x, z] = def.pos;
  const ground = useRef<THREE.Group>(null);
  const sky = def.type === 'sun' || def.type === 'moon' || def.type === 'rainbow' || def.type === 'cloud' || def.type === 'flock' || def.type === 'rain' || def.type === 'fireRain' || def.type === 'dreamStars';
  useFrame(() => {
    if (ground.current && !sky) ground.current.position.y = heightAt(kit, x, z) * world.lift + (def.y ?? 0);
  });
  return (
    <group ref={ground} position={[x, sky ? def.y ?? 0 : heightAt(kit, x, z) + (def.y ?? 0), z]} rotation-y={def.rot ?? 0} scale={def.scale ?? 1}>
      <Prop def={def} />
    </group>
  );
}

function Prop({ def }: { def: PropDef }) {
  const c = def.color;
  switch (def.type) {
    case 'tree': return (<><mesh position={[0, 1, 0]}><cylinderGeometry args={[0.18, 0.26, 2, 5]} />{L('#7a5434')}</mesh><mesh position={[0, 2.6, 0]}><icosahedronGeometry args={[1.3, 0]} />{L(c ?? '#4f9a4a')}</mesh></>);
    case 'oak': return (<><mesh position={[0, 1, 0]}><cylinderGeometry args={[0.3, 0.42, 2, 6]} />{L('#6e4a2c')}</mesh><mesh position={[0, 2.6, 0]} scale={[1.4, 0.8, 1.4]}><icosahedronGeometry args={[1.7, 0]} />{L(c ?? '#6c9a45')}</mesh></>);
    case 'palm': return (<><mesh position={[0, 2, 0]} rotation-z={0.08}><cylinderGeometry args={[0.14, 0.22, 4, 5]} />{L('#8a6a44')}</mesh><mesh position={[0.15, 4.1, 0]}><coneGeometry args={[1.8, 0.7, 6]} />{L('#5a9a3f')}</mesh></>);
    case 'fruitTree': return (<><Prop def={{ ...def, type: 'tree' }} />{[[0.8, 2.3, 0.7], [-0.7, 2.9, 0.5], [0.2, 2.2, -0.9], [-0.5, 2.0, -0.4]].map((p, i) => <mesh key={i} position={p as [number, number, number]}><icosahedronGeometry args={[0.2, 0]} />{L(i % 2 ? '#f2a03a' : '#e0483a')}</mesh>)}</>);
    case 'treeOfLife': return <SpecialTree canopy="#79d46a" fruit="#ffe27a" glow="#fff6b0" />;
    case 'treeKnowledge': return <SpecialTree canopy="#3f7f4a" fruit="#d8434e" glow="#ffd0d0" />;
    case 'bush': return <mesh position={[0, 0.4, 0]}><icosahedronGeometry args={[0.75, 0]} />{L(c ?? '#5c9b46')}</mesh>;
    case 'rock': return <mesh position={[0, 0.3, 0]}><dodecahedronGeometry args={[0.8, 0]} />{L(c ?? '#9a938a')}</mesh>;
    case 'boulder': return <mesh position={[0, 0.8, 0]}><dodecahedronGeometry args={[1.6, 0]} />{L(c ?? '#8f877c')}</mesh>;
    case 'flowers': return <Flowers />;
    case 'tent': return <Tent color={c ?? '#d9c3a0'} />;
    case 'house': return (<><mesh position={[0, 1.2, 0]}><boxGeometry args={[3.6, 2.4, 3.2]} />{L(c ?? '#e3cfa6')}</mesh><mesh position={[0, 2.5, 0]}><boxGeometry args={[3.8, 0.2, 3.4]} />{L('#b89a6a')}</mesh><mesh position={[0, 0.8, 1.61]}><boxGeometry args={[0.9, 1.6, 0.05]} />{L('#5a3c22')}</mesh></>);
    case 'well': return (<><mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.95, 1.05, 0.9, 10, 1, true]} />{L('#a8a09a')}</mesh><mesh position={[0, 0.85, 0]}><torusGeometry args={[0.95, 0.12, 5, 10]} />{L('#b5ada5')}</mesh><mesh position={[0, 0.7, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.9, 10]} />{L('#3d7fb0')}</mesh>{[1, -1].map((s) => <mesh key={s} position={[s * 0.9, 1.4, 0]}><boxGeometry args={[0.12, 1.4, 0.12]} />{L('#6b4a2e')}</mesh>)}<mesh position={[0, 2.1, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.07, 0.07, 1.9, 5]} />{L('#6b4a2e')}</mesh></>);
    case 'trough': return <mesh position={[0, 0.3, 0]}><boxGeometry args={[2.4, 0.6, 0.8]} />{L('#8a6a44')}</mesh>;
    case 'altar': return (<><mesh position={[0, 0.5, 0]}><boxGeometry args={[1.4, 1, 1.4]} />{L('#a39a8c')}</mesh><Flame y={1.1} /></>);
    case 'stoneAltar': return <StoneAltar lit={def.kind === 'lit'} />;
    case 'logPile': return (<>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.2 + i * 0.32, 0]} rotation={[0, i * 0.4, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 2.2, 6]} />{L('#8a5f3a')}</mesh>)}</>);
    case 'ark': return <Ark stage={def.kind ?? 'full'} />;
    case 'sun': return <mesh>{<icosahedronGeometry args={[7, 1]} />}<meshBasicMaterial color="#ffe08a" fog={false} /></mesh>;
    case 'moon': return <mesh><icosahedronGeometry args={[4, 1]} /><meshBasicMaterial color="#eef1ff" fog={false} /></mesh>;
    case 'rainbow': return <Rainbow />;
    case 'cloud': return <Cloud />;
    case 'rain': return <Rain />;
    case 'flock': return <Flock kind={def.kind ?? 'bird'} />;
    case 'fish': return <School />;
    case 'animal': return <WanderAnimal kind={def.kind ?? 'sheep'} seed={Math.round(Math.abs(def.pos[0] * 13 + def.pos[1] * 7))} wander={def.kind === 'camel' ? 0 : 3} />;
    case 'serpent': return <Serpent />;
    case 'gate': return <EdenGate />;
    case 'stream': return <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[3, 60]} /><meshLambertMaterial color="#4fa3d6" transparent opacity={0.85} /></mesh>;
    case 'campfire': return (<>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.1, 0]} rotation={[0, i * 1.05, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.9, 5]} />{L('#6b4a2e')}</mesh>)}<Flame y={0.25} small /></>);
    case 'banner': return (<><mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.05, 0.05, 3.2, 5]} />{L('#6b4a2e')}</mesh><mesh position={[0.5, 2.7, 0]}><boxGeometry args={[1, 0.7, 0.03]} />{L(c ?? '#b03a2e')}</mesh></>);
    case 'fence': return (<>{[-2, -1, 0, 1, 2].map((i) => <mesh key={i} position={[i, 0.5, 0]}><boxGeometry args={[0.12, 1, 0.12]} />{L('#8a6a44')}</mesh>)}<mesh position={[0, 0.75, 0]}><boxGeometry args={[4.2, 0.1, 0.08]} />{L('#8a6a44')}</mesh></>);
    case 'sprout': return <Sprout grown={def.kind === 'grown'} />;
    case 'path': return <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.7, 6]} />{L('#d8c49a')}</mesh>;
    case 'light': return <LightBurst />;
    case 'glowRing': return <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[1.2, 1.6, 24]} />{glowMat('#fff2b0', 0.6)}</mesh>;
    default: return <ExtraProp def={def} />;
  }
}

function SpecialTree({ canopy, fruit, glow }: { canopy: string; fruit: string; glow: string }) {
  const g = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (g.current) (g.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(clock.elapsedTime * 1.5) * 0.06; });
  return (
    <group scale={1.5}>
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.25, 0.4, 2.4, 6]} />{L('#7a5434')}</mesh>
      <mesh position={[0, 3.1, 0]}><icosahedronGeometry args={[1.6, 1]} />{L(canopy)}</mesh>
      {Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return <mesh key={i} position={[Math.cos(a) * 1.3, 2.6 + (i % 3) * 0.4, Math.sin(a) * 1.3]}><icosahedronGeometry args={[0.18, 0]} />{L(fruit, fruit)}</mesh>; })}
      <mesh ref={g} position={[0, 2.6, 0]}><sphereGeometry args={[2.6, 14, 10]} />{glowMat(glow, 0.2)}</mesh>
    </group>
  );
}

function Flowers() {
  const pts = useMemo(() => { const r = rand(5); return Array.from({ length: 14 }, () => [r() * 3 - 1.5, r() * 3 - 1.5, Math.floor(r() * 5)] as const); }, []);
  const cols = ['#ff8fb1', '#ffd34d', '#ffffff', '#b58cff', '#ff7a59'];
  return <>{pts.map(([x, z, ci], i) => <mesh key={i} position={[x, 0.18, z]}><icosahedronGeometry args={[0.16, 0]} />{L(cols[ci])}</mesh>)}</>;
}

function Tent({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 1.1, 0]} rotation-y={Math.PI / 4}><coneGeometry args={[2.2, 2.2, 4]} />{L(color)}</mesh>
      <mesh position={[0, 0.6, 1.25]}><boxGeometry args={[0.8, 1.2, 0.05]} />{L('#5a3c22')}</mesh>
      <mesh position={[0, 2.3, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 4]} />{L('#6b4a2e')}</mesh>
    </group>
  );
}

const _wp = new THREE.Vector3();
function Flame({ y, small }: { y: number; small?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const outer = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const ember = useRef(0);
  const k = small ? 1 : 1.5;
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (outer.current) { const s = 1 + Math.sin(t * 9) * 0.12; outer.current.scale.set(s, 1 + Math.sin(t * 7) * 0.2 + Math.sin(t * 13) * 0.08, s); outer.current.rotation.y = t * 0.8; }
    if (inner.current) { const s = 1 + Math.sin(t * 11 + 1) * 0.15; inner.current.scale.set(s, 1 + Math.sin(t * 8 + 2) * 0.25, s); inner.current.rotation.y = -t * 1.3; }
    if (light.current) light.current.intensity = (small ? 9 : 14) * (0.85 + Math.sin(t * 12) * 0.08 + Math.sin(t * 7.3) * 0.07);
    ember.current += dt;
    if (ember.current > 0.25 && g.current) {
      ember.current = 0;
      g.current.getWorldPosition(_wp);
      fx.burst(_wp.x, _wp.y + 0.3, _wp.z, { count: 1, color: ['#ffb347', '#ffd27a', '#ff7a3a'], speed: 0.3, up: 1.4, gravity: -0.4, life: 1.6, size: 0.04 * k, spread: 0.3 });
    }
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || !g.current) return;
    e.stopPropagation();
    g.current.getWorldPosition(_wp);
    fx.burst(_wp.x, _wp.y + 0.3, _wp.z, { count: 24, color: ['#ffb347', '#ffd27a', '#ff7a3a', '#fff1b0'], speed: 1.2, up: 3.5, gravity: -0.2, life: 1.8, size: 0.05 * k, spread: 0.4 });
    fun('pop', 0.6);
  };
  return (
    <group ref={g} position={[0, y + (small ? 0.2 : 0.35), 0]} onClick={tap}>
      <mesh ref={outer} userData={{ noCast: true }}>
        <coneGeometry args={[small ? 0.24 : 0.36, small ? 0.65 : 0.95, 6]} />
        <meshBasicMaterial color="#ff8c3a" transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh ref={inner} position-y={-0.06} userData={{ noCast: true }}>
        <coneGeometry args={[small ? 0.13 : 0.2, small ? 0.42 : 0.6, 5]} />
        <meshBasicMaterial color="#ffe27a" />
      </mesh>
      <pointLight ref={light} color="#ffa04a" distance={small ? 9 : 12} decay={1.6} position-y={0.4} />
    </group>
  );
}

function StoneAltar({ lit }: { lit: boolean }) {
  const stones = useMemo(() => { const r = rand(9); return Array.from({ length: 12 }, (_, i) => [Math.cos(i * 1.05) * 0.55 * (i < 6 ? 1 : 0.5), i < 6 ? 0.3 : 0.75, Math.sin(i * 1.05) * 0.55 * (i < 6 ? 1 : 0.5), 0.32 + r() * 0.1] as const); }, []);
  return <>{stones.map(([x, y, z, s], i) => <mesh key={i} position={[x, y, z]}><dodecahedronGeometry args={[s, 0]} />{L('#a59d90')}</mesh>)}{lit && <Flame y={0.9} />}</>;
}

function Ark({ stage }: { stage: string }) {
  const wood = '#8a5f3a', dark = '#5e3d22';
  const ribs = Array.from({ length: 9 }, (_, i) => -8 + i * 2);
  return (
    <group>
      {/* keel and ribs */}
      <mesh position={[0, 0.4, 0]}><boxGeometry args={[1, 0.8, 18]} />{L(dark)}</mesh>
      {stage === 'frame' && ribs.map((z) => (
        <group key={z} position={[0, 0, z]}>
          {[1, -1].map((s) => <mesh key={s} position={[s * 2.4, 2, 0]} rotation-z={s * 0.25}><boxGeometry args={[0.25, 3.6, 0.25]} />{L(wood)}</mesh>)}
          <mesh position={[0, 0.9, 0]}><boxGeometry args={[5, 0.2, 0.25]} />{L(wood)}</mesh>
        </group>
      ))}
      {stage !== 'frame' && (
        <>
          <mesh position={[0, 2, 0]}><boxGeometry args={[5.6, 3.6, 17]} />{L(wood)}</mesh>
          {[0.8, 1.8, 2.8].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[5.7, 0.08, 17.1]} />{L(dark)}</mesh>)}
          <mesh position={[2.83, 1.4, 4]}><boxGeometry args={[0.05, 2, 2]} />{L('#3d2716')}</mesh>
        </>
      )}
      {stage === 'full' && (
        <>
          <mesh position={[0, 4.6, 0]}><boxGeometry args={[4.4, 1.6, 14]} />{L('#9a6c43')}</mesh>
          <mesh position={[0, 5.8, 0]} rotation-z={Math.PI / 4} scale={[1, 1, 1]}><boxGeometry args={[2.4, 2.4, 14.4]} />{L(dark)}</mesh>
          <mesh position={[0, 4.9, 7.01]}><boxGeometry args={[2.8, 0.5, 0.05]} />{L('#ffe7a8')}</mesh>
        </>
      )}
    </group>
  );
}

function Rainbow() {
  const cols = ['#e05d5d', '#f29a4a', '#f2d64a', '#6cc46a', '#4fa3d6', '#6a6ad8', '#a06ad8'];
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => { t.current = Math.min(1, t.current + dt * 0.35); ref.current?.children.forEach((c) => { ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = t.current * 0.75; }); });
  return (
    <group ref={ref}>
      {cols.map((c, i) => (
        <mesh key={c}>
          <torusGeometry args={[60 - i * 1.6, 0.8, 6, 64, Math.PI]} />
          <meshBasicMaterial color={c} transparent opacity={0} fog={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Cloud() {
  return <group>{[[0, 0, 0, 3], [3, -0.5, 0.5, 2.3], [-3, -0.6, -0.4, 2.4], [1, 1.2, 0, 2.2]].map(([x, y, z, s], i) => <mesh key={i} position={[x, y, z]}><icosahedronGeometry args={[s, 0]} />{L('#f4f6fa')}</mesh>)}</group>;
}

function Rain() {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const r = rand(3);
    const p: number[] = [];
    for (let i = 0; i < 2500; i++) p.push(r() * 80 - 40, r() * 40, r() * 80 - 40);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 30; if (y < 0) y += 40; a.setY(i, y); }
    a.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo}><pointsMaterial color="#cfe3ff" size={0.12} transparent opacity={0.7} /></points>;
}

function Flock({ kind }: { kind: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = clock.elapsedTime * 0.35 + i * 0.7;
      const r = 10 + (i % 3) * 3;
      c.position.set(Math.cos(t) * r, Math.sin(t * 2 + i) * 1.2 + (i % 4), Math.sin(t) * r);
      c.rotation.y = -t;
    });
  });
  return <group ref={g}>{Array.from({ length: 7 }, (_, i) => <group key={i} scale={kind === 'dove' ? 1.4 : 1.2}><Animal kind={kind} phase={i} /></group>)}</group>;
}

function School() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = clock.elapsedTime * 0.5 + i * 0.9;
      c.position.set(Math.cos(t) * (3 + i * 0.4), Math.sin(t * 3) * 0.3 + Math.abs(Math.sin(t * 0.7 + i)) * 0.8, Math.sin(t) * (3 + i * 0.4));
      c.rotation.y = -t;
    });
  });
  return <group ref={g}>{Array.from({ length: 6 }, (_, i) => <group key={i} scale={1.3}><Animal kind="fish" phase={i} /></group>)}</group>;
}

function WanderAnimal({ kind, seed, wander }: { kind: string; seed: number; wander: number }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ tx: 0, tz: 0, x: 0, z: 0, wait: 1 + (seed % 3), v: 0 });
  const r = useMemo(() => rand(seed + 1), [seed]);
  useFrame((_, dt) => {
    const s = st.current;
    if (!g.current) return;
    if (wander <= 0) return;
    s.wait -= dt;
    if (s.wait <= 0) { s.tx = (r() - 0.5) * wander * 2; s.tz = (r() - 0.5) * wander * 2; s.wait = 4 + r() * 5; }
    const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
    s.v = d > 0.1 ? 1 : 0;
    if (d > 0.1) { s.x += (dx / d) * dt * 0.8; s.z += (dz / d) * dt * 0.8; g.current.rotation.y = Math.atan2(dx, dz); }
    g.current.position.set(s.x, 0, s.z);
  });
  return <group ref={g}><Animal kind={kind} walking={() => st.current.v} phase={seed} /></group>;
}

function Serpent() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { g.current?.children.forEach((c, i) => { c.position.x = Math.sin(clock.elapsedTime * 2 + i * 0.7) * 0.15; }); });
  return (
    <group ref={g} position={[0, 2.2, 0.6]}>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, -i * 0.2, -i * 0.05]}><sphereGeometry args={[0.13 - i * 0.008, 6, 5]} />{L(i % 2 ? '#4f7f3a' : '#6aa04a')}</mesh>)}
      <mesh position={[0, 0.12, 0.08]}><boxGeometry args={[0.2, 0.12, 0.3]} />{L('#4f7f3a')}</mesh>
    </group>
  );
}

function EdenGate() {
  const f = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (f.current) f.current.rotation.y = clock.elapsedTime * 2; });
  return (
    <group>
      {[1, -1].map((s) => <mesh key={s} position={[s * 2.4, 2, 0]}><boxGeometry args={[0.8, 4, 0.8]} />{L('#cdbf9f')}</mesh>)}
      <mesh position={[0, 4.2, 0]}><boxGeometry args={[5.6, 0.6, 0.9]} />{L('#cdbf9f')}</mesh>
      <mesh ref={f} position={[0, 2, 0]}><boxGeometry args={[0.15, 3, 0.15]} /><meshBasicMaterial color="#ff9a3c" /></mesh>
      <mesh position={[0, 2, 0]}><sphereGeometry args={[1.6, 12, 10]} />{glowMat('#ffcf7a', 0.25)}</mesh>
    </group>
  );
}

function Sprout({ grown }: { grown: boolean }) {
  return grown ? (
    <group><mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.06, 0.08, 1.2, 5]} />{L('#6b8a3a')}</mesh><mesh position={[0, 1.3, 0]}><icosahedronGeometry args={[0.6, 0]} />{L('#5fbf4f')}</mesh><mesh position={[0.3, 1.4, 0.3]}><icosahedronGeometry args={[0.15, 0]} />{L('#ff8fb1')}</mesh></group>
  ) : (
    <group>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.2, 0]} rotation={[0.5, i * 2.1, 0]}><boxGeometry args={[0.05, 0.4, 0.15]} />{L('#8fbf5a')}</mesh>)}</group>
  );
}

function LightBurst() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.2; g.current.scale.setScalar(1 + Math.sin(clock.elapsedTime) * 0.05); } });
  return (
    <group ref={g} position={[0, 6, 0]}>
      <mesh><icosahedronGeometry args={[2, 1]} /><meshBasicMaterial color="#fff6d0" /></mesh>
      <mesh><sphereGeometry args={[5, 16, 12]} />{glowMat('#ffe9a8', 0.25)}</mesh>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} rotation={[0, 0, (i / 10) * Math.PI * 2]}><boxGeometry args={[0.25, 22, 0.25]} />{glowMat('#fff3c0', 0.35)}</mesh>)}
    </group>
  );
}
