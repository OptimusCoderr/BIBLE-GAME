import { Canvas } from '@react-three/fiber';
import { useEffect } from 'react';
import { World } from './World';
import { Props } from './Props';
import { Player } from './Player';
import { Npcs, Items, Followers, Secrets, ObjectiveMarker, Director } from './Actors';
import { kitFor } from './environments';
import { world } from './world';
import { useScene } from '../game/scene';
import { player } from './player';
import { useGame } from '../game/store';
import { input, isTouch } from '../game/input';

export default function GameCanvas() {
  const content = useScene((s) => s.content)!;
  const quality = useGame((s) => s.settings.quality);
  const kit = kitFor(content.environment);
  const low = quality === 'low' || (quality === 'auto' && isTouch());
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
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { input.interact++; e.preventDefault(); }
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
      dpr={low ? [1, 1.25] : [1, 2]}
      gl={{ antialias: !low, powerPreference: 'high-performance' }}
      camera={{ fov: 55, near: 0.1, far: 900, position: [0, 8, 12] }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <World envId={content.environment} tod={content.timeOfDay ?? 'day'} />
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
