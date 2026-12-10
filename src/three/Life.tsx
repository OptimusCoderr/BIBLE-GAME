// Ambient life: wandering animals, bird flocks, butterflies, motes and fireflies.
// Everything here reacts to the player — walk up slowly and animals get curious,
// run at them and they scatter, tap them and they hop with joy.
import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Animal } from './Animal';
import { heightAt, type EnvKit } from './environments';
import { world } from './world';
import { player } from './player';
import { fx } from './fx';
import { fun } from '../game/audio';
import { flagTest, useScene } from '../game/scene';
import { rand } from './World';

interface Herd { kind: string; n: number; at: [number, number]; showWhen?: string }
const LIFE: Record<string, { herds: Herd[]; birds?: { n: number; at: [number, number]; color: string; showWhen?: string }[]; butterflies?: number; showButterflies?: string }> = {
  creation: { herds: [{ kind: 'rabbit', n: 3, at: [-14, 6], showWhen: 'day6' }, { kind: 'deer', n: 2, at: [16, -10], showWhen: 'day6' }, { kind: 'sheep', n: 3, at: [-10, -16], showWhen: 'day6' }], birds: [{ n: 6, at: [10, 12], color: '#ffffff', showWhen: 'day5' }], butterflies: 8, showButterflies: 'day5' },
  garden: { herds: [{ kind: 'rabbit', n: 3, at: [-12, 8] }, { kind: 'deer', n: 2, at: [14, -12] }, { kind: 'sheep', n: 2, at: [8, 16] }], birds: [{ n: 6, at: [-8, -14], color: '#ffffff' }], butterflies: 10 },
  plains: { herds: [{ kind: 'sheep', n: 5, at: [-14, 10] }, { kind: 'rabbit', n: 2, at: [12, -8] }], birds: [{ n: 6, at: [8, 14], color: '#5aa0e0' }], butterflies: 6 },
  mountain: { herds: [{ kind: 'goat', n: 4, at: [-12, -10] }], birds: [{ n: 5, at: [10, 10], color: '#3a3a44' }] },
  desert: { herds: [{ kind: 'camel', n: 2, at: [16, 12] }], birds: [{ n: 4, at: [-10, 12], color: '#3a3a44' }] },
  wildernessCamp: { herds: [{ kind: 'sheep', n: 4, at: [-16, 12] }, { kind: 'goat', n: 3, at: [14, 14] }], birds: [{ n: 5, at: [8, -14], color: '#c9b9a0' }] },
  village: { herds: [{ kind: 'donkey', n: 1, at: [-10, 12] }, { kind: 'sheep', n: 3, at: [14, -14] }], birds: [{ n: 6, at: [-6, -10], color: '#ffffff' }], butterflies: 3 },
  battlefield: { herds: [{ kind: 'rabbit', n: 2, at: [-14, -12] }], birds: [{ n: 5, at: [12, 12], color: '#3a3a44' }], butterflies: 3 },
  sea: { herds: [], birds: [{ n: 5, at: [4, 6], color: '#ffffff' }] },
};
const SPEED: Record<string, number> = { rabbit: 4.5, deer: 6, sheep: 3.2, goat: 4, camel: 2.6, donkey: 3 };
const SOUND_PITCH: Record<string, number> = { rabbit: 2, sheep: 1.4, goat: 1.6, deer: 1.8, camel: 0.7, donkey: 0.9 };

export function Life({ envId, kit, night }: { envId: string; kit: EnvKit; night: boolean }) {
  const cfg = LIFE[envId] ?? { herds: [] };
  const flags = useScene((s) => s.flags);
  const critters = useMemo(() => {
    const r = rand(envId.length * 31 + 5);
    const out: { kind: string; home: [number, number]; showWhen?: string; seed: number }[] = [];
    cfg.herds.forEach((h) => { for (let i = 0; i < h.n; i++) out.push({ kind: h.kind, home: [h.at[0] + (r() - 0.5) * 6, h.at[1] + (r() - 0.5) * 6], showWhen: h.showWhen, seed: r() * 1000 }); });
    return out;
  }, [envId]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {critters.filter((c) => flagTest(c.showWhen, flags)).map((c, i) => <Critter key={i} kind={c.kind} home={c.home} seed={c.seed} kit={kit} />)}
      {(cfg.birds ?? []).filter((b) => flagTest(b.showWhen, flags)).map((b, i) => <Flock key={i} n={b.n} home={b.at} color={b.color} kit={kit} />)}
      {!night && cfg.butterflies && flagTest(cfg.showButterflies, flags) && <Butterflies n={cfg.butterflies} />}
      <Motes night={night} />
    </>
  );
}

const ok = (kit: EnvKit, x: number, z: number) => Math.hypot(x, z) < world.radius - 2 && heightAt(kit, x, z) * world.lift > world.waterLevel + 0.1;

function Critter({ kind, home, seed, kit }: { kind: string; home: [number, number]; seed: number; kit: EnvKit }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ x: home[0], z: home[1], yaw: seed, tx: home[0], tz: home[1], wait: (seed % 3) + 1, v: 0, mode: 'idle' as 'idle' | 'walk' | 'flee' | 'curious', hop: 0, flee: 0, r: rand(Math.floor(seed) + 1) });
  const maxV = SPEED[kind] ?? 3;
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    const dx = player.pos.x - s.x, dz = player.pos.z - s.z;
    const pd = Math.hypot(dx, dz);
    // reactions
    if (pd < 7 && player.speed > 6 && s.flee <= 0) { s.flee = 1.6; s.mode = 'flee'; if (Math.random() < 0.5) fun('animal', SOUND_PITCH[kind] ?? 1); }
    if (s.flee > 0) {
      s.flee -= dt;
      const ax = -dx / (pd || 1), az = -dz / (pd || 1);
      s.tx = s.x + ax * 6; s.tz = s.z + az * 6;
      if (s.flee <= 0) { s.mode = 'idle'; s.wait = 1 + s.r() * 2; }
    } else if (pd < 4.5 && player.speed < 5) {
      s.mode = 'curious';
    } else if (s.mode === 'curious') {
      s.mode = 'idle'; s.wait = 0.5;
    }
    let want = 0;
    if (s.mode === 'idle') {
      s.wait -= dt;
      if (s.wait <= 0) {
        const a = s.r() * Math.PI * 2, d = 2 + s.r() * 6;
        s.tx = home[0] + Math.cos(a) * d; s.tz = home[1] + Math.sin(a) * d;
        if (ok(kit, s.tx, s.tz)) s.mode = 'walk'; else s.wait = 0.5;
      }
    } else if (s.mode === 'walk' || s.mode === 'flee') {
      const ex = s.tx - s.x, ez = s.tz - s.z, d = Math.hypot(ex, ez);
      if (d < 0.4 && s.mode === 'walk') { s.mode = 'idle'; s.wait = 1.5 + s.r() * 4; }
      else {
        want = s.mode === 'flee' ? maxV : maxV * 0.3;
        const ty = Math.atan2(ex, ez);
        let dy = ty - s.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        s.yaw += dy * Math.min(1, dt * 6);
      }
    } else if (s.mode === 'curious') {
      let dy = Math.atan2(dx, dz) - s.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      s.yaw += dy * Math.min(1, dt * 3);
      if (pd > 2.4) want = maxV * 0.15;
    }
    s.v += (want - s.v) * Math.min(1, dt * 5);
    const nx = s.x + Math.sin(s.yaw) * s.v * dt, nz = s.z + Math.cos(s.yaw) * s.v * dt;
    if (ok(kit, nx, nz)) {
      let fx2 = nx, fz2 = nz;
      for (const c of world.colliders) { const ox = fx2 - c.x, oz = fz2 - c.z, d = Math.hypot(ox, oz), m = c.r + 0.5; if (d < m && d > 0.001) { fx2 = c.x + ox / d * m; fz2 = c.z + oz / d * m; } }
      if (pd < 1.2) { fx2 -= dx / (pd || 1) * dt * 2; fz2 -= dz / (pd || 1) * dt * 2; }
      s.x = fx2; s.z = fz2;
    } else if (s.mode !== 'curious') { s.mode = 'idle'; s.wait = 0.3; s.flee = 0; }
    if (s.hop > 0) s.hop = Math.max(0, s.hop - dt);
    const hopY = s.hop > 0 ? Math.abs(Math.sin((1 - s.hop) * Math.PI * 3)) * 0.8 * s.hop : kind === 'rabbit' && s.v > 0.5 ? Math.abs(Math.sin(performance.now() / 90)) * 0.25 : 0;
    if (g.current) {
      g.current.position.set(s.x, heightAt(kit, s.x, s.z) * world.lift + hopY, s.z);
      g.current.rotation.y = s.yaw;
    }
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    const s = st.current;
    s.hop = 1;
    fun('animal', SOUND_PITCH[kind] ?? 1);
    fx.emoji(['❤️', '💛', '✨', '🎵'][Math.floor(Math.random() * 4)], s.x, heightAt(kit, s.x, s.z) * world.lift + 2.2, s.z);
    fx.burst(s.x, heightAt(kit, s.x, s.z) * world.lift + 1, s.z, { count: 10, color: ['#ff8fb1', '#ffd34d', '#ffffff'], speed: 1.5, up: 3, gravity: 3, life: 1, size: 0.07 });
  };
  const scale = kind === 'camel' ? 0.9 : kind === 'deer' ? 0.9 : 0.85;
  return (
    <group ref={g} onClick={tap} scale={scale}>
      <Animal kind={kind} walking={() => st.current.v} phase={seed} />
    </group>
  );
}

function Flock({ n, home, color, kit }: { n: number; home: [number, number]; color: string; kit: EnvKit }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const st = useRef({ mode: 'ground' as 'ground' | 'fly', t: 0, cx: home[0], cz: home[1], lx: home[0], lz: home[1] });
  const birds = useMemo(() => { const r = rand(home[0] * 7 + 3); return Array.from({ length: n }, () => ({ ox: (r() - 0.5) * 3, oz: (r() - 0.5) * 3, ph: r() * 10, y: 0, yaw: r() * 6 })); }, [n, home]);
  const takeOff = () => {
    const s = st.current;
    if (s.mode === 'fly') return;
    s.mode = 'fly'; s.t = 0;
    fun('bird'); setTimeout(() => fun('bird', 1.2), 150);
    fx.burst(s.cx, heightAt(kit, s.cx, s.cz) * world.lift + 0.3, s.cz, { count: 10, color: [color, '#ffffff'], speed: 2, up: 2, gravity: 1, life: 1.5, size: 0.06 });
  };
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    s.t += dt;
    const pd = Math.hypot(player.pos.x - s.cx, player.pos.z - s.cz);
    if (s.mode === 'ground' && (pd < 4 || (pd < 9 && player.speed > 6))) takeOff();
    if (s.mode === 'fly' && s.t > 7) {
      // pick a new landing spot away from the player
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 20;
        const x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
        if (ok(kit, x, z)) { s.lx = x; s.lz = z; break; }
      }
      s.mode = 'ground'; s.t = 0;
    }
    const ground = s.mode === 'ground';
    if (ground) { s.cx += (s.lx - s.cx) * Math.min(1, dt * 0.8); s.cz += (s.lz - s.cz) * Math.min(1, dt * 0.8); }
    birds.forEach((b, i) => {
      const gref = refs.current[i];
      if (!gref) return;
      if (ground) {
        const landed = Math.hypot(s.lx - s.cx, s.lz - s.cz) < 0.5;
        const x = s.cx + b.ox, z = s.cz + b.oz;
        const gy = heightAt(kit, x, z) * world.lift;
        b.y += ((landed ? gy + 0.15 + Math.max(0, Math.sin(s.t * 6 + b.ph)) * 0.08 : gy + 3) - b.y) * Math.min(1, dt * 2);
        gref.position.set(x, b.y, z);
        if (landed && Math.sin(s.t * 0.7 + b.ph) > 0.95) b.yaw += dt * 3;
        gref.rotation.set(landed ? Math.max(0, Math.sin(s.t * 3 + b.ph)) * 0.5 : 0, b.yaw, 0);
      } else {
        const a = s.t * 0.9 + b.ph;
        const rr = 5 + (i % 3) * 1.5;
        const x = s.cx + Math.cos(a) * rr, z = s.cz + Math.sin(a) * rr;
        const ty = heightAt(kit, s.cx, s.cz) * world.lift + Math.min(9, s.t * 4) + Math.sin(a * 2) * 0.6;
        b.y += (ty - b.y) * Math.min(1, dt * 2);
        gref.position.set(x, b.y, z);
        gref.rotation.set(0, a + Math.PI, 0.3);
      }
    });
  });
  const tap = (e: ThreeEvent<MouseEvent>) => { if (e.delta > 8) return; e.stopPropagation(); takeOff(); };
  return (
    <group onClick={tap}>
      {birds.map((b, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} scale={0.55}>
          <Animal kind={color === '#ffffff' ? 'dove' : color === '#3a3a44' ? 'raven' : 'bird'} phase={b.ph} />
        </group>
      ))}
    </group>
  );
}

const wingGeo = new THREE.CircleGeometry(0.16, 5).rotateX(-Math.PI / 2).translate(0.15, 0, 0);
function Butterflies({ n }: { n: number }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const wings = useRef<(THREE.Mesh | null)[]>([]);
  const bs = useMemo(() => { const r = rand(77); return Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * 40, z: (r() - 0.5) * 40, y: 1, ph: r() * 10, c: ['#ffd34d', '#ff8fb1', '#7ec8ff', '#ffffff', '#ffa94d'][i % 5], vx: 0, vz: 0 })); }, [n]);
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05), t = clock.elapsedTime;
    bs.forEach((b, i) => {
      const dx = b.x - player.pos.x, dz = b.z - player.pos.z, d = Math.hypot(dx, dz);
      // drift, flee from the player a little, and stay near them so there's always something fluttering about
      b.vx += (Math.sin(t * 0.7 + b.ph) * 1.2 + (d < 2.5 ? dx / d * 4 : 0) + (d > 22 ? -dx / d * 2 : 0) - b.vx) * dt * 2;
      b.vz += (Math.cos(t * 0.6 + b.ph * 1.3) * 1.2 + (d < 2.5 ? dz / d * 4 : 0) + (d > 22 ? -dz / d * 2 : 0) - b.vz) * dt * 2;
      b.x += b.vx * dt; b.z += b.vz * dt;
      const g = refs.current[i];
      if (!g) return;
      g.position.set(b.x, player.pos.y + 0.9 + Math.sin(t * 2 + b.ph) * 0.4 + (d < 2.5 ? 0.8 : 0), b.z);
      g.rotation.y = Math.atan2(b.vx, b.vz);
      const f = Math.sin(t * 22 + b.ph) * 1.1;
      const wl = wings.current[i * 2], wr = wings.current[i * 2 + 1];
      if (wl) wl.rotation.z = f;
      if (wr) wr.rotation.z = -f;
    });
  });
  return (
    <>
      {bs.map((b, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <mesh ref={(el) => { wings.current[i * 2] = el; }} geometry={wingGeo} userData={{ noCast: true }}>
            <meshBasicMaterial color={b.c} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={(el) => { wings.current[i * 2 + 1] = el; }} geometry={wingGeo} scale-x={-1} userData={{ noCast: true }}>
            <meshBasicMaterial color={b.c} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} userData={{ noCast: true }}><capsuleGeometry args={[0.04, 0.14, 2, 4]} /><meshBasicMaterial color="#3a2a1a" /></mesh>
        </group>
      ))}
    </>
  );
}

function Motes({ night }: { night: boolean }) {
  const N = night ? 70 : 110;
  const pts = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const r = rand(5);
    const pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = r() * 6; pos[i * 3 + 2] = (r() - 0.5) * 40; seed[i] = r() * 100; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { g, pos, seed };
  }, [N]);
  const mat = useMemo(() => new THREE.PointsMaterial({ color: night ? '#d8ff7a' : '#fff6d0', size: night ? 0.16 : 0.07, transparent: true, opacity: night ? 0.95 : 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), [night]);
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05), t = clock.elapsedTime;
    const p = data.pos;
    for (let i = 0; i < N; i++) {
      const s = data.seed[i];
      p[i * 3] += Math.sin(t * 0.3 + s) * dt * 0.4;
      p[i * 3 + 1] += Math.sin(t * 0.5 + s * 2) * dt * 0.25;
      p[i * 3 + 2] += Math.cos(t * 0.27 + s) * dt * 0.4;
      // keep a cloud of motes wrapped around the player
      for (const ax of [0, 2]) {
        const c = ax === 0 ? player.pos.x : player.pos.z;
        if (p[i * 3 + ax] - c > 20) p[i * 3 + ax] -= 40;
        if (p[i * 3 + ax] - c < -20) p[i * 3 + ax] += 40;
      }
      if (p[i * 3 + 1] < player.pos.y - 0.5 || p[i * 3 + 1] > player.pos.y + 6) p[i * 3 + 1] = player.pos.y + 0.5 + (s % 5);
    }
    data.g.attributes.position.needsUpdate = true;
    if (night) mat.opacity = 0.6 + Math.sin(t * 3) * 0.35;
  });
  return <points ref={pts} geometry={data.g} material={mat} frustumCulled={false} />;
}
