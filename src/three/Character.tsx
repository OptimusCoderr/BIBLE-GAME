import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Look } from '../game/types';

const mat = (c: string, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) => <meshLambertMaterial color={c} flatShading {...extra} />;

export interface Pose { emote?: '' | 'wave' | 'pray' | 'cheer'; emoteT?: number; air?: number }

const damp = (cur: number, to: number, k: number) => cur + (to - cur) * k;

/** Stylized low-poly person built from primitives. `speed()` drives the walk cycle; `pose()` adds emotes and jumping. */
export function Character({ look, speed, phase = 0, pose }: { look: Look; speed?: () => number; phase?: number; pose?: () => Pose }) {
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Mesh>(null);
  const footR = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const t = useRef(phase);
  const blink = useRef(2 + phase);
  const skin = look.skin ?? '#e0ac85';
  const robe = look.robe ?? '#e9dcc0';
  const sash = look.sash ?? '#a0703c';
  const hair = look.hair ?? '#3b2a1e';
  const s = look.scale ?? 1;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const v = speed ? speed() : 0;
    const p = pose ? pose() : undefined;
    const em = p?.emote ?? '';
    const et = p?.emoteT ?? 0;
    const air = p?.air ?? 0;
    t.current += dt * (v > 0.1 ? 4 + v * 1.4 : 1.4);
    const k = Math.min(1, dt * 12);
    const walk = v > 0.1 ? Math.min(0.8, 0.25 + v * 0.1) : 0;
    const swing = v > 0.1 ? Math.sin(t.current) * walk : Math.sin(t.current) * 0.05;
    let lx = swing, lz = 0, rx = look.staff ? -0.2 : -swing, rz = 0, bob = v > 0.1 ? Math.abs(Math.sin(t.current)) * 0.07 : Math.sin(t.current * 0.8) * 0.015, lean = v > 4 ? 0.12 : 0, nod = 0;
    if (air > 0) { lx = -0.4; rx = -0.4; lz = -0.9; rz = 0.9; bob = 0; }
    else if (em === 'wave') { rz = 2.6 + Math.sin(et * 14) * 0.35; rx = 0; nod = Math.sin(et * 7) * 0.08; }
    else if (em === 'pray') { lx = -1.15; rx = -1.15; lz = 0.42; rz = -0.42; lean = 0.12; nod = 0.32; bob = 0; }
    else if (em === 'cheer') { lz = -2.7 + Math.sin(et * 16) * 0.2; rz = 2.7 - Math.sin(et * 16) * 0.2; lx = 0; rx = 0; bob = Math.abs(Math.sin(et * 8)) * 0.3; }
    if (armL.current) { armL.current.rotation.x = damp(armL.current.rotation.x, lx, k); armL.current.rotation.z = damp(armL.current.rotation.z, lz, k); }
    if (armR.current) { armR.current.rotation.x = damp(armR.current.rotation.x, rx, k); armR.current.rotation.z = damp(armR.current.rotation.z, rz, k); }
    if (root.current) { root.current.position.y = damp(root.current.position.y, bob, k * 1.5); root.current.rotation.x = damp(root.current.rotation.x, lean, k * 0.5); }
    if (head.current) head.current.rotation.x = damp(head.current.rotation.x, nod, k * 0.6);
    const step = v > 0.1 && air === 0 ? Math.sin(t.current) * 0.16 : 0;
    if (footL.current) { footL.current.position.z = 0.12 + step; footL.current.position.y = 0.05 + Math.max(0, -Math.cos(t.current)) * (v > 0.1 ? 0.06 : 0) + (air ? 0.1 : 0); }
    if (footR.current) { footR.current.position.z = 0.12 - step; footR.current.position.y = 0.05 + Math.max(0, Math.cos(t.current)) * (v > 0.1 ? 0.06 : 0) + (air ? 0.1 : 0); }
    // blink every few seconds (eyes closed while praying)
    blink.current -= dt;
    if (blink.current < -0.12) blink.current = 2 + Math.random() * 3;
    if (eyes.current) eyes.current.scale.y = em === 'pray' || blink.current < 0 ? 0.15 : 1;
  });

  return (
    <group scale={s}>
      <group ref={root}>
        {/* robe */}
        <mesh position={[0, 0.62, 0]}>
          <cylinderGeometry args={[0.3, 0.55, 1.24, 8]} />
          {mat(robe)}
        </mesh>
        <mesh position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.36, 0.31, 0.5, 8]} />
          {mat(robe)}
        </mesh>
        <mesh position={[0, 1.08, 0]}>
          <cylinderGeometry args={[0.335, 0.34, 0.13, 8]} />
          {mat(sash)}
        </mesh>
        {/* feet */}
        <mesh ref={footR} position={[0.15, 0.05, 0.12]}><boxGeometry args={[0.16, 0.1, 0.3]} />{mat('#6b4a2e')}</mesh>
        <mesh ref={footL} position={[-0.15, 0.05, 0.12]}><boxGeometry args={[0.16, 0.1, 0.3]} />{mat('#6b4a2e')}</mesh>
        <group ref={head} position={[0, 1.62, 0]}>
        <group position={[0, -1.62, 0]}>
        {/* head */}
        <mesh position={[0, 1.86, 0]}>
          <icosahedronGeometry args={[0.28, 1]} />
          {mat(skin)}
        </mesh>
        {/* eyes */}
        <group ref={eyes} position={[0, 1.9, 0.24]}>
          <mesh position={[0.1, 0, 0]}><sphereGeometry args={[0.035, 6, 4]} />{mat('#2a1d14')}</mesh>
          <mesh position={[-0.1, 0, 0]}><sphereGeometry args={[0.035, 6, 4]} />{mat('#2a1d14')}</mesh>
        </group>
        <mesh position={[0, 1.78, 0.26]} scale={[1, 0.5, 0.5]}><sphereGeometry args={[0.05, 6, 4]} />{mat('#c0785a')}</mesh>
        {/* hair */}
        {look.head !== 'helmet' && (
          <mesh position={[0, 1.95, -0.06]} scale={[1.05, 0.85, 1.05]}>
            <icosahedronGeometry args={[0.28, 1]} />
            {mat(hair)}
          </mesh>
        )}
        {look.beard && (
          <mesh position={[0, 1.66, 0.14]} rotation-x={Math.PI}>
            <coneGeometry args={[0.2, 0.42, 6]} />
            {mat(hair)}
          </mesh>
        )}
        <Headwear look={look} />
        </group>
        </group>
        {/* arms */}
        <group ref={armL} position={[-0.42, 1.55, 0]}>
          <mesh position={[0, -0.3, 0]} rotation-z={0.12}><cylinderGeometry args={[0.09, 0.11, 0.62, 6]} />{mat(robe)}</mesh>
          <mesh position={[-0.03, -0.64, 0]}><sphereGeometry args={[0.09, 6, 5]} />{mat(skin)}</mesh>
        </group>
        <group ref={armR} position={[0.42, 1.55, 0]}>
          <mesh position={[0, -0.3, 0]} rotation-z={-0.12}><cylinderGeometry args={[0.09, 0.11, 0.62, 6]} />{mat(robe)}</mesh>
          <mesh position={[0.03, -0.64, 0]}><sphereGeometry args={[0.09, 6, 5]} />{mat(skin)}</mesh>
          {look.staff && (
            <mesh position={[0.05, -0.45, 0.12]}>
              <cylinderGeometry args={[0.035, 0.04, 2.1, 5]} />
              {mat('#7a5434')}
            </mesh>
          )}
        </group>
        {look.glow && (
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[1.3, 12, 10]} />
            <meshBasicMaterial color="#fff3c4" transparent opacity={0.16} depthWrite={false} />
          </mesh>
        )}
      </group>
    </group>
  );
}

function Headwear({ look }: { look: Look }) {
  const c = look.headColor ?? '#e9dcc0';
  switch (look.head) {
    case 'wrap':
      return (
        <group position={[0, 2.0, -0.02]}>
          <mesh scale={[1.12, 0.62, 1.12]}><icosahedronGeometry args={[0.3, 1]} />{mat(c)}</mesh>
          <mesh position={[0, -0.25, -0.18]} rotation-x={0.25}><boxGeometry args={[0.5, 0.45, 0.08]} />{mat(c)}</mesh>
        </group>
      );
    case 'hood':
      return (
        <mesh position={[0, 1.95, -0.05]}>
          <coneGeometry args={[0.4, 0.75, 8, 1, true]} />
          {mat(c, { side: THREE.DoubleSide })}
        </mesh>
      );
    case 'veil':
      return (
        <mesh position={[0, 1.78, -0.04]}>
          <coneGeometry args={[0.45, 1.0, 8, 1, true]} />
          {mat(c, { side: THREE.DoubleSide })}
        </mesh>
      );
    case 'crown':
      return (
        <mesh position={[0, 2.1, 0]}>
          <cylinderGeometry args={[0.24, 0.22, 0.16, 8, 1, true]} />
          {mat('#e8c14f', { side: THREE.DoubleSide, emissive: '#5a4310' })}
        </mesh>
      );
    case 'helmet':
      return (
        <group position={[0, 1.98, 0]}>
          <mesh scale={[1.1, 0.9, 1.1]}><sphereGeometry args={[0.3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat('#b08a3e')}</mesh>
          <mesh position={[0, 0.27, 0]}><boxGeometry args={[0.07, 0.22, 0.5]} />{mat('#a33b2b')}</mesh>
        </group>
      );
    default:
      return null;
  }
}
