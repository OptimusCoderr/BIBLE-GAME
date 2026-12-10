import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Look } from '../game/types';

const mat = (c: string, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) => <meshLambertMaterial color={c} flatShading {...extra} />;

/** Stylized low-poly person built from primitives. `speed()` drives the walk cycle. */
export function Character({ look, speed, phase = 0 }: { look: Look; speed?: () => number; phase?: number }) {
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const t = useRef(phase);
  const skin = look.skin ?? '#e0ac85';
  const robe = look.robe ?? '#e9dcc0';
  const sash = look.sash ?? '#a0703c';
  const hair = look.hair ?? '#3b2a1e';
  const s = look.scale ?? 1;

  useFrame((_, dt) => {
    const v = speed ? speed() : 0;
    t.current += dt * (v > 0.1 ? 4 + v * 1.4 : 1.4);
    const swing = v > 0.1 ? Math.sin(t.current) * Math.min(0.8, 0.25 + v * 0.1) : Math.sin(t.current) * 0.05;
    if (armL.current) armL.current.rotation.x = swing;
    if (armR.current) armR.current.rotation.x = look.staff ? -0.2 : -swing;
    if (root.current) root.current.position.y = v > 0.1 ? Math.abs(Math.sin(t.current)) * 0.07 : Math.sin(t.current * 0.8) * 0.015;
  });

  return (
    <group scale={s}>
      <group ref={root}>
        {/* robe */}
        <mesh position={[0, 0.62, 0]} castShadow>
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
        <mesh position={[0.15, 0.05, 0.12]}><boxGeometry args={[0.16, 0.1, 0.3]} />{mat('#6b4a2e')}</mesh>
        <mesh position={[-0.15, 0.05, 0.12]}><boxGeometry args={[0.16, 0.1, 0.3]} />{mat('#6b4a2e')}</mesh>
        {/* head */}
        <mesh position={[0, 1.86, 0]}>
          <icosahedronGeometry args={[0.28, 1]} />
          {mat(skin)}
        </mesh>
        {/* eyes */}
        <mesh position={[0.1, 1.9, 0.24]}><sphereGeometry args={[0.035, 6, 4]} />{mat('#2a1d14')}</mesh>
        <mesh position={[-0.1, 1.9, 0.24]}><sphereGeometry args={[0.035, 6, 4]} />{mat('#2a1d14')}</mesh>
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
