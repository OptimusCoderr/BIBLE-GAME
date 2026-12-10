import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, kitFor, type EnvKit, type ScatterDef } from './environments';
import { world } from './world';
import { flagTest, useScene } from '../game/scene';

export interface Look { skyTop: string; skyBottom: string; fog: string; fogFar: number; sun: number; ambient: number; sunColor: string; stars: number; dark: boolean }

function lookFor(kit: EnvKit, envId: string, tod: string, flags: string[]): Look {
  const base: Look = { skyTop: kit.sky[0], skyBottom: kit.sky[1], fog: kit.fog, fogFar: kit.fogFar, sun: kit.sun, ambient: kit.ambient, sunColor: '#fff1d6', stars: 0, dark: false };
  if (envId === 'creation') {
    const has = (f: string) => flags.includes(f);
    if (!has('day1')) return { ...base, skyTop: '#05040a', skyBottom: '#0b0a14', fog: '#07060d', fogFar: 60, sun: 0.1, ambient: 0.22, stars: 0, dark: true };
    if (!has('day2')) return { ...base, skyTop: '#3a3360', skyBottom: '#f6d9a8', fog: '#8e7fa0', fogFar: 70, sun: 0.7, ambient: 0.35, sunColor: '#ffe7b8' };
    if (has('day7')) return { ...base, skyTop: '#f2b46a', skyBottom: '#ffe9b8', fog: '#f7dcb0', sun: 1.3, ambient: 0.7, sunColor: '#ffd38a', stars: 0 };
    return { ...base, stars: has('day4') ? 0 : 0 };
  }
  if (tod === 'night') return { ...base, skyTop: '#0a1030', skyBottom: '#2b2e5a', fog: '#1a1d3a', fogFar: 110, sun: 0.5, ambient: 0.5, sunColor: '#9fb3ff', stars: 1 };
  if (tod === 'dusk') return { ...base, skyTop: '#3d4a8a', skyBottom: '#ffb37a', fog: '#e8a985', sun: 1.1, ambient: 0.5, sunColor: '#ffc08a', stars: 0.4 };
  if (tod === 'dawn') return { ...base, skyTop: '#7aa6d8', skyBottom: '#ffd0a8', fog: '#f2d6c0', sun: 1.2, ambient: 0.55, sunColor: '#ffd9b0' };
  return base;
}

export function World({ envId, tod }: { envId: string; tod: string }) {
  const kit = kitFor(envId);
  const flags = useScene((s) => s.flags);
  const look = lookFor(kit, envId, tod, flags);
  const isCreation = envId === 'creation';
  const landUp = !isCreation || flags.includes('day3');
  const waterOn = true; // in Creation the waters of the deep are there from the start (Gen 1:2)

  useEffect(() => {
    world.waterLevel = kit.water && waterOn ? kit.water.level : -999;
  }, [kit, waterOn]);

  return (
    <>
      <SkyDome look={look} />
      <Lights look={look} />
      <Terrain kit={kit} landUp={landUp} creation={isCreation} dark={look.dark} />
      {kit.water && waterOn && <Water level={kit.water.level} color={look.dark ? '#0b0b16' : isCreation && !flags.includes('day2') ? '#4a4f78' : kit.water.color} />}
      {kit.mountains && (!isCreation || landUp) && <Mountains color={kit.mountains} fog={look.fog} />}
      {kit.scatter.map((d, i) => (
        <Scatter key={envId + i} kit={kit} def={d} seed={i * 101 + envId.length} visible={flagTest(d.showWhen, flags)} />
      ))}
      {look.stars > 0 && <Stars opacity={look.stars} />}
    </>
  );
}

function SkyDome({ look }: { look: Look }) {
  const { scene } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0); }',
      }),
    [],
  );
  const target = useRef({ top: new THREE.Color(look.skyTop), bottom: new THREE.Color(look.skyBottom), fog: new THREE.Color(look.fog), far: look.fogFar });
  target.current.top.set(look.skyTop);
  target.current.bottom.set(look.skyBottom);
  target.current.fog.set(look.fog);
  target.current.far = look.fogFar;
  useEffect(() => {
    scene.fog = new THREE.Fog(look.fog, 20, look.fogFar);
    mat.uniforms.top.value.set(look.skyTop);
    mat.uniforms.bottom.value.set(look.skyBottom);
    return () => { scene.fog = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 1.2);
    mat.uniforms.top.value.lerp(target.current.top, k);
    mat.uniforms.bottom.value.lerp(target.current.bottom, k);
    const f = scene.fog as THREE.Fog | null;
    if (f) { f.color.lerp(target.current.fog, k); f.far += (target.current.far - f.far) * k; }
  });
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[400, 24, 12]} />
    </mesh>
  );
}

function Lights({ look }: { look: Look }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const amb = useRef<THREE.HemisphereLight>(null);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 1.2);
    if (sun.current) { sun.current.intensity += (look.sun * 1.6 - sun.current.intensity) * k; sun.current.color.lerp(new THREE.Color(look.sunColor), k); }
    if (amb.current) amb.current.intensity += (look.ambient * 1.5 - amb.current.intensity) * k;
  });
  return (
    <>
      <hemisphereLight ref={amb} args={['#fff6e0', '#6b5a3a', 0.2]} />
      <directionalLight ref={sun} position={[30, 50, 20]} intensity={0.1} castShadow={false} />
    </>
  );
}

function Terrain({ kit, landUp, creation, dark }: { kit: EnvKit; landUp: boolean; creation: boolean; dark: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 260, 90, 90);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors: number[] = [];
    const c1 = new THREE.Color(kit.ground), c2 = new THREE.Color(kit.ground2), c = new THREE.Color();
    const sand = new THREE.Color('#d9c38f');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(kit, x, z);
      pos.setY(i, h);
      const t = (Math.sin(x * 0.21) * Math.cos(z * 0.19) + 1) / 2;
      c.copy(c1).lerp(c2, t * 0.8);
      if (kit.water && h < kit.water.level + 0.5) c.lerp(sand, 0.7);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g.toNonIndexed();
  }, [kit]);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), []);
  useEffect(() => { world.lift = landUp ? 1 : 0.02; }, [landUp]);
  const lift = useRef(landUp ? 1 : 0.02);
  useFrame((_, dt) => {
    const target = landUp ? 1 : 0.02;
    lift.current += (target - lift.current) * Math.min(1, dt * 0.8);
    if (ref.current) ref.current.scale.y = lift.current;
    world.lift = lift.current;
    mat.color.set(creation && !landUp ? (dark ? '#0d0c14' : '#3b4a6a') : '#ffffff');
  });
  return <mesh ref={ref} geometry={geo} material={mat} receiveShadow />;
}

function Water({ level, color }: { level: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = level + Math.sin(clock.elapsedTime * 0.8) * 0.05; });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position-y={level}>
      <planeGeometry args={[600, 600, 1, 1]} />
      <meshLambertMaterial color={color} transparent opacity={0.82} />
    </mesh>
  );
}

function Mountains({ color, fog }: { color: string; fog: string }) {
  const peaks = useMemo(() => {
    const r = rand(7);
    return Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + r() * 0.2;
      const d = 115 + r() * 30;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: 25 + r() * 35, w: 20 + r() * 18 };
    });
  }, []);
  const c = new THREE.Color(color).lerp(new THREE.Color(fog), 0.35);
  return (
    <group>
      {peaks.map((p, i) => (
        <mesh key={i} position={[p.x, p.h / 2 - 2, p.z]}>
          <coneGeometry args={[p.w, p.h, 5]} />
          <meshLambertMaterial color={c} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Stars({ opacity }: { opacity: number }) {
  const geo = useMemo(() => {
    const r = rand(42);
    const pts: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = r() * Math.PI * 2, y = 0.08 + r() * 0.92;
      const s = Math.sqrt(1 - y * y);
      pts.push(Math.cos(a) * s * 350, y * 350, Math.sin(a) * s * 350);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#fff8dc" size={1.6} sizeAttenuation={false} transparent opacity={opacity} fog={false} />
    </points>
  );
}

export function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- Instanced scatter (trees, rocks, flowers ...) ----------
type Part = { geo: THREE.BufferGeometry; color: string; offset: [number, number, number]; scale?: [number, number, number]; vary?: boolean };

const G = {
  trunk: new THREE.CylinderGeometry(0.18, 0.26, 2, 5),
  canopy: new THREE.IcosahedronGeometry(1.3, 0),
  oakCanopy: new THREE.IcosahedronGeometry(1.6, 0).scale(1.3, 0.75, 1.3),
  palmTrunk: new THREE.CylinderGeometry(0.14, 0.22, 4, 5),
  palmLeaves: new THREE.ConeGeometry(1.8, 0.7, 6),
  bush: new THREE.IcosahedronGeometry(0.7, 0),
  rock: new THREE.DodecahedronGeometry(0.8, 0),
  flower: new THREE.IcosahedronGeometry(0.16, 0),
  fruit: new THREE.IcosahedronGeometry(0.2, 0),
};

const PARTS: Record<string, Part[]> = {
  tree: [{ geo: G.trunk, color: '#7a5434', offset: [0, 1, 0] }, { geo: G.canopy, color: '#4f9a4a', offset: [0, 2.6, 0], vary: true }],
  oak: [{ geo: G.trunk, color: '#6e4a2c', offset: [0, 1, 0], scale: [1.4, 1, 1.4] }, { geo: G.oakCanopy, color: '#6c9a45', offset: [0, 2.5, 0], vary: true }],
  palm: [{ geo: G.palmTrunk, color: '#8a6a44', offset: [0, 2, 0] }, { geo: G.palmLeaves, color: '#5a9a3f', offset: [0, 4.1, 0] }],
  fruitTree: [
    { geo: G.trunk, color: '#7a5434', offset: [0, 1, 0] },
    { geo: G.canopy, color: '#3f8f45', offset: [0, 2.6, 0], vary: true },
    { geo: G.fruit, color: '#e0483a', offset: [0.8, 2.3, 0.7] },
    { geo: G.fruit, color: '#f2a03a', offset: [-0.7, 2.9, 0.5] },
  ],
  bush: [{ geo: G.bush, color: '#5c9b46', offset: [0, 0.35, 0], vary: true }],
  rock: [{ geo: G.rock, color: '#9a938a', offset: [0, 0.3, 0], vary: true }],
  flower: [{ geo: G.flower, color: '#ffffff', offset: [0, 0.18, 0], vary: true }],
};
const FLOWER_COLORS = ['#ff8fb1', '#ffd34d', '#ffffff', '#b58cff', '#ff7a59'];
const COLLIDE: Record<string, number> = { tree: 0.6, oak: 0.8, palm: 0.5, fruitTree: 0.6, rock: 0.7 };

function Scatter({ kit, def, seed, visible }: { kit: EnvKit; def: ScatterDef; seed: number; visible: boolean }) {
  const parts = PARTS[def.type] ?? PARTS.bush;
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const grow = useRef(visible ? 1 : 0);
  const placements = useMemo(() => {
    const r = rand(seed);
    const out: { x: number; z: number; s: number; rot: number }[] = [];
    let guard = 0;
    while (out.length < def.count && guard++ < def.count * 20) {
      const a = r() * Math.PI * 2;
      const d = def.minR + Math.sqrt(r()) * (def.maxR - def.minR);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (kit.water && heightAt(kit, x, z) < kit.water.level + 0.3 && def.type !== 'rock') continue;
      const [s0, s1] = def.scale ?? [0.8, 1.4];
      out.push({ x, z, s: s0 + r() * (s1 - s0), rot: r() * Math.PI * 2 });
    }
    return out;
  }, [kit, def, seed]);

  useEffect(() => {
    const cr = COLLIDE[def.type];
    if (!cr || !visible) return;
    const mine = placements.map((p) => ({ x: p.x, z: p.z, r: cr * p.s }));
    world.colliders.push(...mine);
    return () => { world.colliders = world.colliders.filter((c) => !mine.includes(c)); };
  }, [placements, def.type, visible]);

  const apply = (g: number) => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), o = new THREE.Vector3();
    parts.forEach((part, pi) => {
      const im = refs.current[pi];
      if (!im) return;
      placements.forEach((pl, i) => {
        const y = heightAt(kit, pl.x, pl.z) * world.lift;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pl.rot);
        const s = pl.s * Math.max(0.0001, g);
        o.set(...part.offset).multiplyScalar(s).applyQuaternion(q);
        p.set(pl.x + o.x, y + o.y, pl.z + o.z);
        const ps = part.scale ?? [1, 1, 1];
        sc.set(ps[0] * s, ps[1] * s, ps[2] * s);
        m.compose(p, q, sc);
        im.setMatrixAt(i, m);
      });
      im.instanceMatrix.needsUpdate = true;
    });
  };

  useEffect(() => {
    parts.forEach((part, pi) => {
      const im = refs.current[pi];
      if (!im) return;
      const c = new THREE.Color();
      const r = rand(seed + pi * 13);
      placements.forEach((_, i) => {
        if (def.type === 'flower') c.set(FLOWER_COLORS[Math.floor(r() * FLOWER_COLORS.length)]);
        else { c.set(part.color); if (part.vary) c.offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.12); }
        im.setColorAt(i, c);
      });
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
    apply(grow.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placements]);

  const lastLift = useRef(-1);
  useFrame((_, dt) => {
    const target = visible ? 1 : 0;
    if (Math.abs(grow.current - target) < 0.001 && Math.abs(world.lift - lastLift.current) < 0.0005) return;
    lastLift.current = world.lift;
    grow.current += (target - grow.current) * Math.min(1, dt * 1.5);
    apply(grow.current);
  });

  return (
    <group>
      {parts.map((part, pi) => (
        <instancedMesh key={pi} ref={(el) => { refs.current[pi] = el; }} args={[part.geo, undefined, placements.length]} frustumCulled={false}>
          <meshLambertMaterial flatShading />
        </instancedMesh>
      ))}
    </group>
  );
}
