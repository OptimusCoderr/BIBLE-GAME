// Lightweight particle + emoji effects shared by the whole scene.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: THREE.Color; g: number; spin: number }
interface E { text: string; x: number; y: number; z: number; t: number; max: number }

const MAX = 600;
const parts: P[] = [];
const emojis: E[] = [];

export interface BurstOpts { count?: number; color?: string | string[]; speed?: number; up?: number; life?: number; size?: number; gravity?: number; spread?: number }

export const fx = {
  burst(x: number, y: number, z: number, o: BurstOpts = {}) {
    const n = o.count ?? 12;
    const cols = Array.isArray(o.color) ? o.color : [o.color ?? '#ffffff'];
    for (let i = 0; i < n; i++) {
      if (parts.length >= MAX) parts.shift();
      const a = Math.random() * Math.PI * 2, sp = (o.speed ?? 2.5) * (0.4 + Math.random() * 0.8);
      const life = (o.life ?? 0.9) * (0.6 + Math.random() * 0.6);
      parts.push({
        x: x + (Math.random() - 0.5) * (o.spread ?? 0.3), y, z: z + (Math.random() - 0.5) * (o.spread ?? 0.3),
        vx: Math.cos(a) * sp, vy: (o.up ?? 2.5) * (0.5 + Math.random()), vz: Math.sin(a) * sp,
        life, max: life, size: (o.size ?? 0.12) * (0.6 + Math.random() * 0.8),
        color: new THREE.Color(cols[Math.floor(Math.random() * cols.length)]), g: o.gravity ?? 6, spin: Math.random() * 6,
      });
    }
  },
  emoji(text: string, x: number, y: number, z: number, max = 1.6) {
    if (emojis.length > 12) emojis.shift();
    emojis.push({ text, x, y, z, t: 0, max });
  },
};

const texCache = new Map<string, THREE.Texture>();
function emojiTex(text: string) {
  let t = texCache.get(text);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 48, 54);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(text, t);
  return t;
}

const dummy = new THREE.Object3D();
export function FxLayer() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 0), []);
  const mats = useMemo(() => Array.from({ length: 12 }, () => new THREE.SpriteMaterial({ transparent: true, depthWrite: false })), []);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const m = mesh.current;
    if (!m) return;
    let i = 0;
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(k, 1); continue; }
      p.vy -= p.g * dt;
      p.vx *= 0.98; p.vz *= 0.98;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const s = p.size * Math.min(1, p.life / p.max * 2.5);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.spin * p.life, p.spin * p.life * 0.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, p.color);
      i++;
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // floating emoji
    for (let k = emojis.length - 1; k >= 0; k--) { emojis[k].t += dt; if (emojis[k].t > emojis[k].max) emojis.splice(k, 1); }
    sprites.current.forEach((sp, j) => {
      if (!sp) return;
      const e = emojis[j];
      sp.visible = !!e;
      if (!e) return;
      const mat = sp.material as THREE.SpriteMaterial;
      const tex = emojiTex(e.text);
      if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
      const k = e.t / e.max;
      sp.position.set(e.x, e.y + k * 1.4, e.z);
      const pop = Math.min(1, e.t * 6);
      sp.scale.setScalar(0.9 * pop * (1 + Math.sin(e.t * 10) * 0.04));
      mat.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    });
  });
  return (
    <>
      <instancedMesh ref={mesh} args={[geo, undefined, MAX]} frustumCulled={false} userData={{ noCast: true }}>
        <meshBasicMaterial />
      </instancedMesh>
      {mats.map((mat, j) => <sprite key={j} ref={(el) => { sprites.current[j] = el; }} material={mat} visible={false} renderOrder={10} />)}
    </>
  );
}
