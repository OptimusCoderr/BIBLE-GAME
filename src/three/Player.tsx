import { useEffect, useMemo, useRef } from 'react';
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
import { fx } from './fx';
import { fun, sfx } from '../game/audio';

const tmp = new THREE.Vector3();

export function Player({ kit }: { kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const profile = useGame((s) => s.profile);
  const outfit = OUTFITS.find((o) => o.id === profile.outfit) ?? OUTFITS[0];
  const look = { ...outfit.look, skin: profile.skin, hair: profile.hair };
  const camPos = useRef(new THREE.Vector3(player.pos.x, 8, player.pos.z + 10));
  const camDist = useRef(input.camDist);
  const shadow = useRef<THREE.Mesh>(null);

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

  const vy = useRef(0);
  const air = useRef(0);
  const lastJump = useRef(input.jump);
  const lastEmote = useRef(input.emote.at);
  const emote = useRef<{ name: '' | 'wave' | 'pray' | 'cheer'; t: number }>({ name: '', t: 0 });
  const dustT = useRef(0);
  const dustCol = useMemo(() => [new THREE.Color(kit.ground2).lerp(new THREE.Color('#f3e6cc'), 0.5).getStyle(), new THREE.Color(kit.ground).lerp(new THREE.Color('#f3e6cc'), 0.3).getStyle()], [kit]);
  const pose = useMemo(() => () => ({ emote: emote.current.name, emoteT: emote.current.t, air: air.current }), []);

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
      if (emote.current.name && emote.current.t > 0.3) emote.current.name = '';
      const yaw = input.camYaw;
      // camera-relative movement
      const fx0 = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const dx = (fx0 * my + rx * mx) / (mag || 1), dz = (fz * my + rz * mx) / (mag || 1);
      let nx = player.pos.x + dx * speed * dt, nz = player.pos.z + dz * speed * dt;
      // collisions (circle push-out); bumping into trees gives them a shake
      const now = performance.now();
      for (const c of world.colliders.concat(world.propColliders)) {
        const ox = nx - c.x, oz = nz - c.z, d = Math.hypot(ox, oz), min = c.r + 0.35;
        if (d < min && d > 0.0001) {
          nx = c.x + (ox / d) * min; nz = c.z + (oz / d) * min;
          if (c.onBump && now - (c.bumpAt ?? 0) > 900) { c.bumpAt = now; c.onBump(); }
        }
      }
      const r = Math.hypot(nx, nz);
      if (r > world.radius) { nx *= world.radius / r; nz *= world.radius / r; }
      if (heightAt(kit, nx, nz) * world.lift < world.waterLevel - 0.35 && heightAt(kit, player.pos.x, player.pos.z) * world.lift >= world.waterLevel - 0.35) { nx = player.pos.x; nz = player.pos.z; }
      player.pos.x = nx; player.pos.z = nz;
      const targetYaw = Math.atan2(dx, dz);
      let dy = targetYaw - player.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      player.yaw += dy * Math.min(1, dt * 12);
    }
    player.speed = speed;
    const groundH = heightAt(kit, player.pos.x, player.pos.z) * world.lift;
    const floor = Math.max(groundH, world.waterLevel - 0.3);
    const wading = groundH < world.waterLevel - 0.05;

    // jump
    if (input.jump !== lastJump.current) {
      lastJump.current = input.jump;
      if (air.current === 0 && !blocked) {
        vy.current = 7.2;
        air.current = 0.001;
        emote.current.name = '';
        fun('boing', 0.9 + Math.random() * 0.2);
        if (wading) { fx.burst(player.pos.x, floor + 0.2, player.pos.z, { count: 12, color: ['#cfeaff', '#ffffff', '#8cc8ec'], speed: 1.8, up: 3, life: 0.8, size: 0.08 }); fun('splash'); }
      }
    }
    if (air.current > 0) {
      vy.current -= 20 * dt;
      air.current += vy.current * dt;
      if (air.current <= 0) {
        air.current = 0;
        vy.current = 0;
        fun(wading ? 'splash' : 'land');
        fx.burst(player.pos.x, floor + 0.1, player.pos.z, wading
          ? { count: 16, color: ['#cfeaff', '#ffffff', '#8cc8ec'], speed: 2.4, up: 3.2, life: 0.9, size: 0.09 }
          : { count: 12, color: dustCol, speed: 2.2, up: 1.2, gravity: 2, life: 0.7, size: 0.12 });
      }
    }
    player.pos.y = floor + air.current;

    // emotes
    if (input.emote.at !== lastEmote.current) {
      lastEmote.current = input.emote.at;
      if (!blocked && air.current === 0) {
        const name = input.emote.name;
        emote.current = { name, t: 0 };
        const hy = player.pos.y + 2.7;
        if (name === 'wave') { fx.emoji('👋', player.pos.x, hy, player.pos.z); fun('pop'); }
        if (name === 'pray') {
          fx.emoji('🙏', player.pos.x, hy, player.pos.z, 2.4);
          fx.burst(player.pos.x, player.pos.y + 1, player.pos.z, { count: 24, color: ['#fff3b0', '#ffe27a', '#ffffff'], speed: 0.9, up: 1.8, gravity: -0.6, life: 2.2, size: 0.06, spread: 1.4 });
          sfx('secret');
        }
        if (name === 'cheer') {
          fx.emoji('🎉', player.pos.x, hy, player.pos.z);
          fx.burst(player.pos.x, player.pos.y + 2.2, player.pos.z, { count: 40, color: ['#ff5a6e', '#ffd34d', '#5ac8e0', '#8be07a', '#b58cff'], speed: 3, up: 5, gravity: 7, life: 1.6, size: 0.09 });
          fun('boing', 1.4);
        }
      }
    }
    if (emote.current.name) {
      emote.current.t += dt;
      if (emote.current.t > (emote.current.name === 'pray' ? 3 : 2)) emote.current.name = '';
    }

    // footstep dust / water splashes
    dustT.current += dt;
    if (speed > 1 && air.current === 0 && dustT.current > (wading ? 0.18 : run ? 0.1 : 0.22)) {
      dustT.current = 0;
      if (wading) {
        fx.burst(player.pos.x, world.waterLevel, player.pos.z, { count: 4, color: ['#d8f0ff', '#ffffff'], speed: 1.2, up: 2, life: 0.6, size: 0.07 });
        if (Math.random() < 0.3) fun('splash', 1.4);
      } else if (run) {
        fx.burst(player.pos.x - Math.sin(player.yaw) * 0.3, player.pos.y + 0.05, player.pos.z - Math.cos(player.yaw) * 0.3, { count: 2, color: dustCol, speed: 0.6, up: 0.8, gravity: 0.5, life: 0.8, size: 0.13 });
      }
    }

    if (g.current) { g.current.position.copy(player.pos); g.current.rotation.y = player.yaw; }
    if (shadow.current) { shadow.current.position.y = floor - player.pos.y + 0.03; shadow.current.scale.setScalar(1 / (1 + air.current * 0.4)); }

    // follow camera, pulled in when trees or buildings would block the view
    const cp = Math.cos(input.camPitch), sp = Math.sin(input.camPitch);
    const dirX = Math.sin(input.camYaw) * cp, dirY = sp, dirZ = Math.cos(input.camYaw) * cp;
    let dist = input.camDist;
    const all = world.colliders.concat(world.propColliders);
    for (const c of all) {
      // project collider centre onto the horizontal camera ray
      const hx = dirX, hz = dirZ, hl = Math.hypot(hx, hz) || 1;
      const ox = c.x - player.pos.x, oz = c.z - player.pos.z;
      const along = (ox * hx + oz * hz) / hl;
      if (along <= 0.5) continue;
      const perp = Math.abs(ox * hz - oz * hx) / hl;
      if (perp < c.r + 0.6) {
        const tdist = along / hl - c.r - 0.4;
        if (tdist < dist) dist = Math.max(2.6, tdist);
      }
    }
    camDist.current += (dist - camDist.current) * Math.min(1, dt * (dist < camDist.current ? 10 : 2.5));
    tmp.set(dirX, dirY, dirZ).multiplyScalar(camDist.current).add(player.pos);
    tmp.y = Math.max(tmp.y, heightAt(kit, tmp.x, tmp.z) * world.lift + 1, world.waterLevel + 0.6);
    camPos.current.lerp(tmp, Math.min(1, dt * 6));
    camera.position.copy(camPos.current);
    camera.lookAt(player.pos.x, player.pos.y + 1.6, player.pos.z);
    const cam = camera as THREE.PerspectiveCamera;
    const wantFov = 55 + (speed > 6 ? 6 : 0);
    if (Math.abs(cam.fov - wantFov) > 0.05) { cam.fov += (wantFov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  });

  return (
    <group ref={g}>
      <Character look={look} speed={() => (air.current > 0 ? 0 : player.speed)} pose={pose} />
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.03} userData={{ noCast: true }}>
        <circleGeometry args={[0.55, 12]} />
        <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
}
