import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Character } from './Character';
import { heightAt, type EnvKit } from './environments';
import { world } from './world';
import { input, keyAxis } from '../game/input';
import {useScene} from '../game/scene';
import { player } from './player';
import { useGame } from '../game/store';
import { OUTFITS } from '../game/outfits';

const tmp = new THREE.Vector3();

export function Player({ kit }: { kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const profile = useGame((s) => s.profile);
  const outfit = OUTFITS.find((o) => o.id === profile.outfit) ?? OUTFITS[0];
  const look = { ...outfit.look, skin: profile.skin, hair: profile.hair };
  const camPos = useRef(new THREE.Vector3(player.pos.x, 8, player.pos.z + 10));

  // mouse / touch camera orbit (drag anywhere on the 3D view)
  useEffect(() => {
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;
    const down = (e: PointerEvent) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      input.camYaw -= (e.clientX - drag.x) * 0.006;
      input.camPitch = Math.min(1.2, Math.max(0.12, input.camPitch + (e.clientY - drag.y) * 0.004));
      drag.x = e.clientX; drag.y = e.clientY;
    };
    const up = (e: PointerEvent) => { if (drag?.id === e.pointerId) drag = null; };
    const wheel = (e: WheelEvent) => { input.camDist = Math.min(16, Math.max(4, input.camDist + e.deltaY * 0.01)); };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const blocked = !!useScene.getState().overlay;
    const k = keyAxis();
    let mx = k.x || input.moveX, my = k.y || input.moveY;
    if (blocked) { mx = 0; my = 0; }
    const mag = Math.min(1, Math.hypot(mx, my));
    const run = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || mag > 0.95;
    const speed = mag * (run ? 7.5 : 4.5);
    if (mag > 0.05) {
      const yaw = input.camYaw;
      // camera-relative movement
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const dx = (fx * my + rx * mx) / (mag || 1), dz = (fz * my + rz * mx) / (mag || 1);
      let nx = player.pos.x + dx * speed * dt, nz = player.pos.z + dz * speed * dt;
      // collisions (circle push-out)
      for (const c of world.colliders.concat(world.propColliders)) {
        const ox = nx - c.x, oz = nz - c.z, d = Math.hypot(ox, oz), min = c.r + 0.35;
        if (d < min && d > 0.0001) { nx = c.x + (ox / d) * min; nz = c.z + (oz / d) * min; }
      }
      const r = Math.hypot(nx, nz);
      if (r > world.radius) { nx *= world.radius / r; nz *= world.radius / r; }
      if (heightAt(kit, nx, nz) * world.lift < world.waterLevel - 0.35) { nx = player.pos.x; nz = player.pos.z; }
      player.pos.x = nx; player.pos.z = nz;
      const targetYaw = Math.atan2(dx, dz);
      let dy = targetYaw - player.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      player.yaw += dy * Math.min(1, dt * 12);
    }
    player.speed = speed;
    player.pos.y = Math.max(heightAt(kit, player.pos.x, player.pos.z) * world.lift, world.waterLevel - 0.3);
    if (g.current) { g.current.position.copy(player.pos); g.current.rotation.y = player.yaw; }

    // follow camera
    const cp = Math.cos(input.camPitch), sp = Math.sin(input.camPitch);
    tmp.set(Math.sin(input.camYaw) * cp, sp, Math.cos(input.camYaw) * cp).multiplyScalar(input.camDist).add(player.pos);
    tmp.y = Math.max(tmp.y, heightAt(kit, tmp.x, tmp.z) * world.lift + 1);
    camPos.current.lerp(tmp, Math.min(1, dt * 6));
    camera.position.copy(camPos.current);
    camera.lookAt(player.pos.x, player.pos.y + 1.6, player.pos.z);
  });

  return (
    <group ref={g}>
      <Character look={look} speed={() => player.speed} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <circleGeometry args={[0.55, 12]} />
        <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
}
