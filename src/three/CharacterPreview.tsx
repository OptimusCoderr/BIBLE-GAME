import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Character } from './Character';
import type { Look } from '../game/types';

function Spin({ look }: { look: Look }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.6; });
  return <group ref={g} position={[0, -1.1, 0]}><Character look={look} /></group>;
}

export default function CharacterPreview({ look }: { look: Look }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0.6, 4.2], fov: 40 }}>
      <hemisphereLight args={['#fff6e0', '#8a6a4a', 2.2]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <Spin look={look} />
      <mesh rotation-x={-Math.PI / 2} position-y={-1.1}><circleGeometry args={[1.3, 24]} /><meshLambertMaterial color="#e8d3a8" /></mesh>
    </Canvas>
  );
}
