import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FxLayer } from './fx';
import { Life } from './Life';
import { useEffect, useRef } from 'react';
import { World } from './World';
import { Props } from './Props';
import { Player } from './Player';
import { Npcs, Items, Followers, Secrets, ObjectiveMarker, Director } from './Actors';
import { kitFor } from './environments';
import { world } from './world';
import { useScene } from '../game/scene';
import { player } from './player';
import { useGame } from '../game/store';
import { doEmote, input, isTouch } from '../game/input';

export default function GameCanvas() {
  const content = useScene((s) => s.content)!;
  const quality = useGame((s) => s.settings.quality);
  const kit = kitFor(content.environment);
  const low = quality === 'low' || (quality === 'auto' && isTouch());
  const shadows = !low;
  const density = low ? 0.45 : 1;
  const tod = content.timeOfDay ?? 'day';
  world.radius = content.worldRadius ?? 55;

  useEffect(() => {
    player.pos.set(content.spawn[0], 0, content.spawn[1]);
    player.yaw = Math.PI;
    input.camYaw = 0;
    world.colliders = [];
    world.propColliders = [];
    world.lift = 1;
    const down = (e: KeyboardEvent) => {
      input.keys.add(e.code);
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      if (e.repeat) return;
      if (e.code === 'KeyE' || e.code === 'Enter') { input.interact++; e.preventDefault(); }
      if (e.code === 'Space') { input.jump++; e.preventDefault(); }
      if (e.code === 'Digit1') doEmote('wave');
      if (e.code === 'Digit2') doEmote('pray');
      if (e.code === 'Digit3') doEmote('cheer');
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.code);
    const blur = () => input.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); input.keys.clear(); };
  }, [content]);

  return (
    <Canvas
      shadows={shadows ? 'soft' : false}
      dpr={low ? [1, 1.25] : [1, 2]}
      gl={{ antialias: !low, powerPreference: 'high-performance' }}
      camera={{ fov: 55, near: 0.1, far: 900, position: [0, 8, 12] }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <World envId={content.environment} tod={tod} shadows={shadows} density={density} rise={content.waterRise} />
      <Life envId={content.environment} kit={kit} night={tod === 'night'} />
      <FxLayer />
      <ShadowSetup on={shadows} />
      <Props defs={content.props ?? []} kit={kit} />
      <Npcs npcs={content.npcs ?? []} kit={kit} />
      <Items kit={kit} />
      <Followers kit={kit} />
      <Secrets secrets={content.secrets ?? []} kit={kit} />
      <ObjectiveMarker kit={kit} />
      <Player kit={kit} />
      <Director />
    </Canvas>
  );
}

/** Turns on shadow casting for solid meshes as they appear (cheap periodic sweep). */
function ShadowSetup({ on }: { on: boolean }) {
  const { scene } = useThree();
  const t = useRef(1);
  useFrame((_, dt) => {
    t.current += dt;
    if (t.current < 0.5) return;
    t.current = 0;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material & { isMeshBasicMaterial?: boolean; isShaderMaterial?: boolean };
      const solid = !mat.transparent && !mat.isMeshBasicMaterial && !mat.isShaderMaterial;
      m.castShadow = on && solid && !m.userData.noCast;
      m.receiveShadow = on && solid;
    });
  });
  return null;
}
