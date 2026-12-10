import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const m = (c: string) => <meshLambertMaterial color={c} flatShading />;

interface Quad {
  body: [number, number, number]; color: string; leg: number; legColor?: string;
  neck?: number; neckAngle?: number; head: number; headColor?: string;
  mane?: string; wool?: boolean; hump?: boolean; trunk?: boolean; horns?: string; antlers?: boolean; longEars?: boolean; spots?: string; ears?: number;
}

const QUADS: Record<string, Quad> = {
  sheep: { body: [0.7, 0.6, 1.0], color: '#f4f0e6', leg: 0.4, legColor: '#3a3030', head: 0.28, headColor: '#3a3030', wool: true },
  goat: { body: [0.55, 0.5, 0.95], color: '#c9b9a0', leg: 0.5, head: 0.26, horns: '#6d5c48', neck: 0.3, neckAngle: 0.6 },
  lion: { body: [0.8, 0.75, 1.6], color: '#d8a24e', leg: 0.6, head: 0.42, mane: '#9a5a24', neck: 0.2, neckAngle: 0.4 },
  elephant: { body: [1.6, 1.5, 2.3], color: '#9aa0a8', leg: 1.0, head: 0.75, trunk: true, ears: 0.7 },
  giraffe: { body: [0.8, 0.8, 1.5], color: '#e8b65a', leg: 1.6, head: 0.32, neck: 2.0, neckAngle: 0.25, spots: '#a8642c' },
  camel: { body: [0.9, 0.9, 1.8], color: '#c9a06a', leg: 1.3, head: 0.34, neck: 0.9, neckAngle: 0.7, hump: true },
  cow: { body: [0.95, 0.9, 1.7], color: '#f2efe8', leg: 0.7, head: 0.4, horns: '#e8e0c8', spots: '#3a3030' },
  deer: { body: [0.6, 0.6, 1.2], color: '#b07a48', leg: 0.85, head: 0.28, neck: 0.5, neckAngle: 0.5, antlers: true },
  horse: { body: [0.75, 0.85, 1.8], color: '#7a5236', leg: 1.0, head: 0.36, neck: 0.8, neckAngle: 0.6, mane: '#2b1d14' },
  donkey: { body: [0.65, 0.7, 1.3], color: '#8f8a84', leg: 0.75, head: 0.34, neck: 0.5, neckAngle: 0.6, longEars: true },
  rabbit: { body: [0.4, 0.4, 0.55], color: '#d9cbb8', leg: 0.12, head: 0.22, longEars: true },
  bear: { body: [1.0, 0.95, 1.6], color: '#6b4a32', leg: 0.6, head: 0.45 },
  ram: { body: [0.72, 0.62, 1.05], color: '#ece6d6', leg: 0.42, legColor: '#4a3e36', head: 0.3, headColor: '#5a4a40', wool: true, horns: '#c9b48a' },
  leanCow: { body: [0.55, 0.8, 1.7], color: '#a89a8a', leg: 0.85, head: 0.36, horns: '#e8e0c8' },
  zebra: { body: [0.75, 0.8, 1.6], color: '#f4f4f0', leg: 0.95, head: 0.34, neck: 0.7, neckAngle: 0.6, spots: '#222', mane: '#222' },
};

export const ANIMAL_KINDS = [...Object.keys(QUADS), 'dove', 'bird', 'fish'];

export function Animal({ kind, walking = () => 0, phase = 0 }: { kind: string; walking?: () => number; phase?: number }) {
  if (kind === 'dove' || kind === 'bird' || kind === 'raven') return <Bird color={kind === 'dove' ? '#ffffff' : kind === 'raven' ? '#1d1d24' : '#5aa0e0'} phase={phase} />;
  if (kind === 'fish') return <Fish phase={phase} />;
  return <Quadruped q={QUADS[kind] ?? QUADS.sheep} walking={walking} phase={phase} />;
}

function Quadruped({ q, walking, phase }: { q: Quad; walking: () => number; phase: number }) {
  const legs = useRef<THREE.Group[]>([]);
  const headG = useRef<THREE.Group>(null);
  const t = useRef(phase);
  const [w, h, l] = q.body;
  const bodyY = q.leg + h / 2;
  useFrame((_, dt) => {
    const v = walking();
    t.current += dt * (v > 0.1 ? 7 : 1);
    legs.current.forEach((g, i) => { if (g) g.rotation.x = v > 0.1 ? Math.sin(t.current + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5 : 0; });
    if (headG.current) headG.current.rotation.x = Math.sin(t.current * 0.6) * 0.08;
  });
  const legPos: [number, number][] = [[w * 0.32, l * 0.35], [-w * 0.32, l * 0.35], [w * 0.32, -l * 0.35], [-w * 0.32, -l * 0.35]];
  const neckLen = q.neck ?? 0;
  const na = q.neckAngle ?? 0;
  const headZ = l / 2 + Math.sin(na) * neckLen + q.head * 0.4;
  const headY = bodyY + h * 0.25 + Math.cos(na) * neckLen;
  return (
    <group>
      <mesh position={[0, bodyY, 0]}>
        {q.wool ? <icosahedronGeometry args={[0.62, 1]} /> : <boxGeometry args={[w, h, l]} />}
        {m(q.color)}
      </mesh>
      {q.wool && <mesh position={[0, bodyY, 0]} scale={[1, 0.9, 1.35]}><icosahedronGeometry args={[0.5, 1]} />{m(q.color)}</mesh>}
      {q.spots && [[0.2, 0.3], [-0.25, -0.2], [0.1, -0.45], [-0.15, 0.5]].map(([x, z], i) => (
        <mesh key={i} position={[w / 2 + 0.01, bodyY + x * h, z * l]}><boxGeometry args={[0.02, h * 0.3, l * 0.18]} />{m(q.spots!)}</mesh>
      ))}
      {q.hump && <mesh position={[0, bodyY + h * 0.6, 0]}><icosahedronGeometry args={[0.45, 0]} />{m(q.color)}</mesh>}
      {legPos.map(([x, z], i) => (
        <group key={i} position={[x, q.leg, z]} ref={(el) => { if (el) legs.current[i] = el; }}>
          <mesh position={[0, -q.leg / 2, 0]}><boxGeometry args={[Math.max(0.12, w * 0.2), q.leg, Math.max(0.12, w * 0.2)]} />{m(q.legColor ?? q.color)}</mesh>
        </group>
      ))}
      {neckLen > 0 && (
        <mesh position={[0, bodyY + h * 0.25 + Math.cos(na) * neckLen / 2, l / 2 + Math.sin(na) * neckLen / 2 - 0.1]} rotation-x={na}>
          <boxGeometry args={[w * 0.35, neckLen + 0.2, w * 0.35]} />
          {m(q.color)}
        </mesh>
      )}
      <group ref={headG} position={[0, neckLen ? headY : bodyY + h * 0.2, neckLen ? headZ : l / 2 + q.head * 0.6]}>
        <mesh><boxGeometry args={[q.head * 1.3, q.head * 1.2, q.head * 1.8]} />{m(q.headColor ?? q.color)}</mesh>
        <mesh position={[q.head * 0.45, q.head * 0.2, q.head * 0.8]}><sphereGeometry args={[0.05, 5, 4]} />{m('#1a1410')}</mesh>
        <mesh position={[-q.head * 0.45, q.head * 0.2, q.head * 0.8]}><sphereGeometry args={[0.05, 5, 4]} />{m('#1a1410')}</mesh>
        {q.mane && <mesh position={[0, 0, -q.head * 0.4]}><icosahedronGeometry args={[q.head * 1.25, 0]} />{m(q.mane)}</mesh>}
        {q.trunk && <mesh position={[0, -q.head * 0.8, q.head * 1.0]} rotation-x={0.3}><cylinderGeometry args={[0.1, 0.16, q.head * 1.8, 6]} />{m(q.color)}</mesh>}
        {q.ears && [1, -1].map((sx) => <mesh key={sx} position={[sx * q.head * 0.9, 0, -0.1]} rotation-y={sx * 0.3}><boxGeometry args={[0.06, q.ears!, q.ears! * 0.9]} />{m(q.color)}</mesh>)}
        {q.longEars && [1, -1].map((sx) => <mesh key={sx} position={[sx * q.head * 0.35, q.head * 1.0, -q.head * 0.3]} rotation-z={sx * -0.15}><boxGeometry args={[0.07, q.head * 1.5, 0.12]} />{m(q.color)}</mesh>)}
        {q.horns && [1, -1].map((sx) => <mesh key={sx} position={[sx * q.head * 0.4, q.head * 0.8, -q.head * 0.3]} rotation-z={sx * -0.4}><coneGeometry args={[0.06, 0.35, 5]} />{m(q.horns!)}</mesh>)}
        {q.antlers && [1, -1].map((sx) => <mesh key={sx} position={[sx * q.head * 0.4, q.head * 1.2, -q.head * 0.3]} rotation-z={sx * -0.5}><cylinderGeometry args={[0.03, 0.04, 0.6, 4]} />{m('#d8c3a0')}</mesh>)}
      </group>
      {!q.wool && <mesh position={[0, bodyY + h * 0.2, -l / 2 - 0.15]} rotation-x={-0.6}><cylinderGeometry args={[0.03, 0.05, 0.45, 4]} />{m(q.mane ?? q.color)}</mesh>}
    </group>
  );
}

function Bird({ color, phase }: { color: string; phase: number }) {
  const wl = useRef<THREE.Mesh>(null);
  const wr = useRef<THREE.Mesh>(null);
  const t = useRef(phase);
  useFrame((_, dt) => {
    t.current += dt * 9;
    const a = Math.sin(t.current) * 0.7;
    if (wl.current) wl.current.rotation.z = a;
    if (wr.current) wr.current.rotation.z = -a;
  });
  return (
    <group>
      <mesh scale={[0.7, 0.7, 1.2]}><icosahedronGeometry args={[0.25, 0]} />{m(color)}</mesh>
      <mesh position={[0, 0.12, 0.3]}><icosahedronGeometry args={[0.15, 0]} />{m(color)}</mesh>
      <mesh position={[0, 0.1, 0.48]} rotation-x={Math.PI / 2}><coneGeometry args={[0.05, 0.14, 4]} />{m('#f2a03a')}</mesh>
      <mesh ref={wl} position={[0.15, 0.05, 0]}><boxGeometry args={[0.5, 0.03, 0.25]} />{m(color)}</mesh>
      <mesh ref={wr} position={[-0.15, 0.05, 0]}><boxGeometry args={[0.5, 0.03, 0.25]} />{m(color)}</mesh>
    </group>
  );
}

function Fish({ phase }: { phase: number }) {
  const tail = useRef<THREE.Mesh>(null);
  const t = useRef(phase);
  useFrame((_, dt) => { t.current += dt * 6; if (tail.current) tail.current.rotation.y = Math.sin(t.current) * 0.5; });
  const c = ['#ff8a4c', '#5ac8e0', '#ffd34d'][Math.floor(phase) % 3];
  return (
    <group>
      <mesh scale={[0.5, 0.8, 1.3]}><icosahedronGeometry args={[0.3, 0]} />{m(c)}</mesh>
      <mesh ref={tail} position={[0, 0, -0.45]} rotation-x={Math.PI / 2}><coneGeometry args={[0.2, 0.3, 4]} />{m(c)}</mesh>
    </group>
  );
}
