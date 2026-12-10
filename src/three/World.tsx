import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, kitFor, type EnvKit, type ScatterDef } from './environments';
import { world, type Collider } from './world';
import { flagTest, useScene } from '../game/scene';
import { player } from './player';
import { windUniforms, windify } from './wind';
import { fx } from './fx';
import { fun } from '../game/audio';

export interface Look { skyTop: string; skyBottom: string; fog: string; fogFar: number; sun: number; ambient: number; sunColor: string; stars: number; dark: boolean; sunDir: [number, number, number]; sunVis: number; clouds: number }

const SUN_DIR: Record<string, [number, number, number]> = {
  day: [0.6, 0.62, 0.48], dawn: [-0.8, 0.28, 0.5], dusk: [0.8, 0.26, 0.5], night: [0.4, 0.66, 0.6],
};

function lookFor(kit: EnvKit, envId: string, tod: string, flags: string[]): Look {
  const base: Look = { skyTop: kit.sky[0], skyBottom: kit.sky[1], fog: kit.fog, fogFar: kit.fogFar, sun: kit.sun, ambient: kit.ambient, sunColor: '#fff1d6', stars: 0, dark: false, sunDir: SUN_DIR[tod] ?? SUN_DIR.day, sunVis: 1, clouds: 1 };
  if (envId === 'creation') {
    const has = (f: string) => flags.includes(f);
    // no sun or moon until the fourth day (Gen 1:14-19); no sky until the second
    const lum = has('day4') ? 1 : 0;
    if (!has('day1')) return { ...base, skyTop: '#05040a', skyBottom: '#0b0a14', fog: '#07060d', fogFar: 60, sun: 0.1, ambient: 0.22, stars: 0, dark: true, sunVis: 0, clouds: 0 };
    if (!has('day2')) return { ...base, skyTop: '#3a3360', skyBottom: '#f6d9a8', fog: '#8e7fa0', fogFar: 70, sun: 0.7, ambient: 0.35, sunColor: '#ffe7b8', sunVis: 0, clouds: 0 };
    if (has('day7')) return { ...base, skyTop: '#f2b46a', skyBottom: '#ffe9b8', fog: '#f7dcb0', sun: 1.3, ambient: 0.7, sunColor: '#ffd38a', stars: 0, sunDir: SUN_DIR.dusk };
    return { ...base, sunVis: lum };
  }
  if (tod === 'night') return { ...base, skyTop: '#0a1030', skyBottom: '#2b2e5a', fog: '#1a1d3a', fogFar: 110, sun: 0.5, ambient: 0.5, sunColor: '#9fb3ff', stars: 1, sunVis: 0.7, clouds: 0.5 };
  if (tod === 'dusk') return { ...base, skyTop: '#3d4a8a', skyBottom: '#ffb37a', fog: '#e8a985', sun: 1.1, ambient: 0.5, sunColor: '#ffc08a', stars: 0.4 };
  if (tod === 'dawn') return { ...base, skyTop: '#7aa6d8', skyBottom: '#ffd0a8', fog: '#f2d6c0', sun: 1.2, ambient: 0.55, sunColor: '#ffd9b0' };
  return base;
}

export function World({ envId, tod, shadows, density, rise }: { envId: string; tod: string; shadows: boolean; density: number; rise?: { flag?: string; level?: number; rain?: string } }) {
  const kit = kitFor(envId);
  const flags = useScene((s) => s.flags);
  const raining = !!rise?.rain && flags.includes(rise.rain);
  const baseLook = lookFor(kit, envId, tod, flags);
  const look = raining ? { ...baseLook, skyTop: '#3e4652', skyBottom: '#7c8590', fog: '#6f7780', fogFar: 80, sun: 0.7, ambient: 0.5, sunVis: 0, clouds: 1, sunColor: '#c8d0dc' } : baseLook;
  const riseTo = rise?.flag && rise.level !== undefined && flags.includes(rise.flag) ? rise.level : undefined;
  const isCreation = envId === 'creation';
  const landUp = !isCreation || flags.includes('day3');
  const waterOn = true; // in Creation the waters of the deep are there from the start (Gen 1:2)

  useEffect(() => {
    world.waterLevel = kit.water && waterOn ? kit.water.level : -999;
  }, [kit, waterOn]);
  const hasWater = !!kit.water || riseTo !== undefined || !!rise?.level;

  return (
    <>
      <WindClock />
      <SkyDome look={look} />
      <Lights look={look} shadows={shadows} />
      {!kit.deck && <Terrain kit={kit} landUp={landUp} creation={isCreation} dark={look.dark} />}
      {hasWater && waterOn && <Water level={kit.water?.level ?? -3} riseTo={riseTo} color={look.dark ? '#0b0b16' : isCreation && !flags.includes('day2') ? '#4a4f78' : raining ? '#4c6a80' : kit.water?.color ?? '#3f7fa8'} night={tod === 'night'} />}
      {raining && <Rain />}
      {kit.mountains && (!isCreation || landUp) && <Mountains color={kit.mountains} fog={look.fog} />}
      {look.clouds > 0 && <Clouds night={tod === 'night'} />}
      {kit.scatter.map((d, i) => (
        <Scatter key={envId + i} kit={kit} def={d} seed={i * 101 + envId.length} visible={flagTest(d.showWhen, flags)} density={density} />
      ))}
      {look.stars > 0 && <Stars opacity={look.stars} />}
    </>
  );
}

function WindClock() {
  useFrame(({ clock }) => {
    windUniforms.uTime.value = clock.elapsedTime;
    windUniforms.uPlayer.value.copy(player.pos);
  });
  return null;
}

function SkyDome({ look }: { look: Look }) {
  const { scene } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(...look.sunDir).normalize() }, sunCol: { value: new THREE.Color(look.sunColor) }, sunVis: { value: look.sunVis } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunVis; varying vec3 vP;
          void main(){
            vec3 n = normalize(vP);
            float h = clamp(n.y*1.6+0.15,0.0,1.0);
            vec3 col = mix(bottom, top, pow(h,0.8));
            float d = max(dot(n, normalize(sunDir)), 0.0);
            vec3 sc = mix(sunCol, vec3(1.0), 0.55);
            col += sc * (smoothstep(0.9975, 0.9985, d) * 1.2 + pow(d, 60.0) * 0.35 + pow(d, 6.0) * 0.12) * sunVis;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const target = useRef({ top: new THREE.Color(look.skyTop), bottom: new THREE.Color(look.skyBottom), fog: new THREE.Color(look.fog), far: look.fogFar, sunDir: new THREE.Vector3(), sunCol: new THREE.Color(), vis: 1 });
  target.current.top.set(look.skyTop);
  target.current.bottom.set(look.skyBottom);
  target.current.fog.set(look.fog);
  target.current.far = look.fogFar;
  target.current.sunDir.set(...look.sunDir).normalize();
  target.current.sunCol.set(look.sunColor);
  target.current.vis = look.sunVis;
  useEffect(() => {
    scene.fog = new THREE.Fog(look.fog, 20, look.fogFar);
    mat.uniforms.top.value.set(look.skyTop);
    mat.uniforms.bottom.value.set(look.skyBottom);
    return () => { scene.fog = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const dome = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 1.2);
    const u = mat.uniforms;
    u.top.value.lerp(target.current.top, k);
    u.bottom.value.lerp(target.current.bottom, k);
    u.sunDir.value.lerp(target.current.sunDir, k).normalize();
    u.sunCol.value.lerp(target.current.sunCol, k);
    u.sunVis.value += (target.current.vis - u.sunVis.value) * k;
    const f = scene.fog as THREE.Fog | null;
    if (f) { f.color.lerp(target.current.fog, k); f.far += (target.current.far - f.far) * k; }
    if (dome.current) dome.current.position.set(player.pos.x, 0, player.pos.z);
  });
  return (
    <mesh ref={dome} material={mat} renderOrder={-1} userData={{ noCast: true }}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  );
}

const SUN_DIST = 60;
function Lights({ look, shadows }: { look: Look; shadows: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const amb = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const dir = useRef(new THREE.Vector3(...look.sunDir).normalize());
  const want = useMemo(() => new THREE.Vector3(), []);
  const col = useMemo(() => new THREE.Color(), []);
  useEffect(() => { if (sun.current) sun.current.target = target; }, [target]);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 1.2);
    want.set(...look.sunDir).normalize();
    dir.current.lerp(want, k).normalize();
    if (sun.current) {
      sun.current.intensity += (look.sun * 1.7 - sun.current.intensity) * k;
      sun.current.color.lerp(col.set(look.sunColor), k);
      // keep the shadow frustum centred on the player, snapped to reduce shimmer
      const sx = Math.round(player.pos.x), sz = Math.round(player.pos.z);
      sun.current.position.set(sx + dir.current.x * SUN_DIST, player.pos.y + dir.current.y * SUN_DIST, sz + dir.current.z * SUN_DIST);
      target.position.set(sx, player.pos.y, sz);
      target.updateMatrixWorld();
    }
    if (amb.current) amb.current.intensity += (look.ambient * 1.45 - amb.current.intensity) * k;
  });
  const size = shadows ? 2048 : 512;
  return (
    <>
      <primitive object={target} />
      <hemisphereLight ref={amb} args={['#fff3dc', '#6b5a3a', 0.2]} />
      <directionalLight
        ref={sun}
        intensity={0.1}
        castShadow={shadows}
        shadow-mapSize-width={size}
        shadow-mapSize-height={size}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
      />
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
  return <mesh ref={ref} geometry={geo} material={mat} receiveShadow userData={{ noCast: true }} />;
}

function Water({ level, color, night, riseTo }: { level: number; color: string; night: boolean; riseTo?: number }) {
  const grp = useRef<THREE.Group>(null);
  const cur = useRef(level);
  useEffect(() => { cur.current = level; world.waterLevel = level; }, [level]);
  useFrame((_, dt) => {
    const target = riseTo ?? level;
    if (Math.abs(cur.current - target) > 0.001) {
      cur.current += Math.sign(target - cur.current) * Math.min(Math.abs(target - cur.current), dt * 0.35);
      world.waterLevel = cur.current;
    }
    if (grp.current) grp.current.position.y = cur.current - level;
  });
  const mat = useMemo(() => {
    const m = new THREE.MeshPhongMaterial({ color, flatShading: true, transparent: true, opacity: 0.86, shininess: 90, specular: new THREE.Color('#d8f0ff') });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = windUniforms.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 wq = modelMatrix * vec4(position, 1.0);
          float w = sin(wq.x * 0.32 + uTime * 1.2) * 0.5 + cos(wq.z * 0.27 - uTime * 0.9) * 0.5 + sin((wq.x - wq.z) * 0.6 + uTime * 2.1) * 0.25;
          transformed.z += w * 0.16;`);
    };
    m.customProgramCacheKey = () => 'water-v1';
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { mat.color.set(color); mat.specular.set(night ? '#6070a0' : '#d8f0ff'); }, [color, night, mat]);
  return (
    <group ref={grp}>
      <mesh rotation-x={-Math.PI / 2} position-y={level} material={mat} userData={{ noCast: true }}>
        <planeGeometry args={[260, 260, 110, 110]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={level - 0.12} userData={{ noCast: true }}>
        <ringGeometry args={[125, 900, 48, 1]} />
        <meshLambertMaterial color={color} />
      </mesh>
    </group>
  );
}

/** Falling rain streaks that follow the player. */
function Rain() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 900;
  const drops = useMemo(() => Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 50, y: Math.random() * 24, z: (Math.random() - 0.5) * 50, v: 18 + Math.random() * 8 })), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  useFrame((_, dt) => {
    const im = ref.current; if (!im) return;
    for (let i = 0; i < N; i++) {
      const d = drops[i];
      d.y -= d.v * Math.min(dt, 0.05);
      if (d.y < -2) { d.y = 22; d.x = (Math.random() - 0.5) * 50; d.z = (Math.random() - 0.5) * 50; }
      m4.makeTranslation(player.pos.x + d.x, (player.pos.y ?? 0) + d.y, player.pos.z + d.z);
      im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} userData={{ noCast: true }}>
      <boxGeometry args={[0.025, 0.7, 0.025]} />
      <meshBasicMaterial color="#c8d8ea" transparent opacity={0.55} />
    </instancedMesh>
  );
}

function Clouds({ night }: { night: boolean }) {
  const g = useRef<THREE.Group>(null);
  const clouds = useMemo(() => {
    const r = rand(99);
    return Array.from({ length: 18 }, () => {
      const a = r() * Math.PI * 2, d = 70 + r() * 140;
      return {
        x: Math.cos(a) * d, z: Math.sin(a) * d, y: 42 + r() * 30, s: 3 + r() * 4,
        puffs: Array.from({ length: 3 + Math.floor(r() * 4) }, (_, i) => [(i - 2) * 1.4 + r() * 0.6, r() * 0.8, (r() - 0.5) * 1.6, 1 + r() * 0.9] as const),
      };
    });
  }, []);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#b8b4c0', flatShading: true, fog: false }), []);
  useEffect(() => { mat.emissive.set(night ? '#141830' : '#c4c0cc'); mat.color.set(night ? '#262c48' : '#ffffff'); }, [night, mat]);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.004; });
  return (
    <group ref={g}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {c.puffs.map((p, j) => (
            <mesh key={j} position={[p[0], p[1], p[2]]} scale={[p[3], p[3] * 0.6, p[3]]} material={mat} userData={{ noCast: true }}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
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

// ---------- Instanced scatter (trees, rocks, flowers, grass ...) ----------
type Wind = { amp: number; height: number; yOffset?: number; push?: number };
type Part = { geo: THREE.BufferGeometry; color: string; offset: [number, number, number]; scale?: [number, number, number]; vary?: boolean; wind?: Wind; side?: boolean };

function grassGeo() {
  // three crossing tapered blades in one geometry, tinted dark at the root
  const pos: number[] = [], col: number[] = [], nor: number[] = [];
  const blades = [[0, 0, 0, 0.5], [2.1, 0.07, 0.04, 0.4], [4.2, -0.06, 0.05, 0.45], [1.0, 0.1, -0.08, 0.35]];
  for (const [a, ox, oz, h] of blades) {
    const cx = Math.cos(a), cz = Math.sin(a), w = 0.055, lean = 0.12;
    const bx = ox + Math.sin(a) * lean, bz = oz - Math.cos(a) * lean;
    const v = [[ox - cx * w, 0, oz - cz * w], [ox + cx * w, 0, oz + cz * w], [bx, h, bz]];
    // both windings with upward normals, so the blade is lit the same from either side
    for (const p of [v[0], v[1], v[2], v[1], v[0], v[2]]) { pos.push(...p); nor.push(0, 1, 0); }
    for (let k = 0; k < 2; k++) col.push(0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.12, 1.12, 1.0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const G = {
  trunk: new THREE.CylinderGeometry(0.18, 0.26, 2, 5),
  canopy: new THREE.IcosahedronGeometry(1.3, 0),
  canopyTop: new THREE.IcosahedronGeometry(0.9, 0),
  oakCanopy: new THREE.IcosahedronGeometry(1.6, 0).scale(1.3, 0.75, 1.3),
  palmTrunk: new THREE.CylinderGeometry(0.14, 0.22, 4, 5),
  palmLeaves: new THREE.ConeGeometry(1.8, 0.7, 6),
  bush: new THREE.IcosahedronGeometry(0.7, 0),
  rock: new THREE.DodecahedronGeometry(0.8, 0),
  flower: new THREE.IcosahedronGeometry(0.16, 0),
  stem: new THREE.CylinderGeometry(0.02, 0.025, 0.32, 3),
  fruit: new THREE.IcosahedronGeometry(0.2, 0),
  grass: grassGeo(),
};

const TREE_TRUNK: Wind = { amp: 0.05, height: 3, yOffset: 1 };
const PARTS: Record<string, Part[]> = {
  tree: [
    { geo: G.trunk, color: '#7a5434', offset: [0, 1, 0], wind: TREE_TRUNK },
    { geo: G.canopy, color: '#4f9a4a', offset: [0, 2.6, 0], vary: true, wind: { amp: 0.13, height: 3.6, yOffset: 2.6 } },
    { geo: G.canopyTop, color: '#5cab52', offset: [0.2, 3.5, 0.1], vary: true, wind: { amp: 0.16, height: 3.6, yOffset: 3.5 } },
  ],
  oak: [
    { geo: G.trunk, color: '#6e4a2c', offset: [0, 1, 0], scale: [1.4, 1, 1.4], wind: TREE_TRUNK },
    { geo: G.oakCanopy, color: '#6c9a45', offset: [0, 2.5, 0], vary: true, wind: { amp: 0.11, height: 3.4, yOffset: 2.5 } },
  ],
  palm: [
    { geo: G.palmTrunk, color: '#8a6a44', offset: [0, 2, 0], wind: { amp: 0.1, height: 4, yOffset: 2 } },
    { geo: G.palmLeaves, color: '#5a9a3f', offset: [0, 4.1, 0], wind: { amp: 0.22, height: 4.1, yOffset: 4.1 } },
  ],
  fruitTree: [
    { geo: G.trunk, color: '#7a5434', offset: [0, 1, 0], wind: TREE_TRUNK },
    { geo: G.canopy, color: '#3f8f45', offset: [0, 2.6, 0], vary: true, wind: { amp: 0.13, height: 3.6, yOffset: 2.6 } },
    { geo: G.fruit, color: '#e0483a', offset: [0.8, 2.3, 0.7], wind: { amp: 0.13, height: 3.6, yOffset: 2.4 } },
    { geo: G.fruit, color: '#f2a03a', offset: [-0.7, 2.9, 0.5], wind: { amp: 0.13, height: 3.6, yOffset: 2.8 } },
  ],
  bush: [{ geo: G.bush, color: '#5c9b46', offset: [0, 0.35, 0], vary: true, wind: { amp: 0.05, height: 0.9, yOffset: 0.6, push: 1.0 } }],
  rock: [{ geo: G.rock, color: '#9a938a', offset: [0, 0.3, 0], vary: true }],
  flower: [
    { geo: G.stem, color: '#4f8a3a', offset: [0, 0.16, 0], wind: { amp: 0.05, height: 0.35, yOffset: 0.16, push: 0.8 } },
    { geo: G.flower, color: '#ffffff', offset: [0, 0.34, 0], vary: true, wind: { amp: 0.06, height: 0.35, yOffset: 0.34, push: 0.8 } },
  ],
  grass: [{ geo: G.grass, color: '#7fb85a', offset: [0, 0, 0], wind: { amp: 0.14, height: 0.5, push: 1.15 } }],
};
const FLOWER_COLORS = ['#ff8fb1', '#ffd34d', '#ffffff', '#b58cff', '#ff7a59'];
const COLLIDE: Record<string, number> = { tree: 0.6, oak: 0.8, palm: 0.5, fruitTree: 0.6, rock: 0.7 };
const TREES = new Set(['tree', 'oak', 'palm', 'fruitTree']);
const NO_ROT = new Set(['grass', 'flower', 'bush']);
const UP = new THREE.Vector3(0, 1, 0);

function Scatter({ kit, def, seed, visible, density }: { kit: EnvKit; def: ScatterDef; seed: number; visible: boolean; density: number }) {
  const parts = PARTS[def.type] ?? PARTS.bush;
  const isGrass = def.type === 'grass';
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const grow = useRef(visible ? 1 : 0);
  const count = isGrass ? Math.round(def.count * density) : def.count;
  const placements = useMemo(() => {
    const r = rand(seed);
    const out: { x: number; z: number; s: number; rot: number; tilt: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 20) {
      const a = r() * Math.PI * 2;
      const d = def.minR + Math.sqrt(r()) * (def.maxR - def.minR);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (kit.water && heightAt(kit, x, z) < kit.water.level + 0.3 && def.type !== 'rock') continue;
      const [s0, s1] = def.scale ?? (isGrass ? [0.6, 1.15] : [0.8, 1.4]);
      out.push({ x, z, s: s0 + r() * (s1 - s0), rot: NO_ROT.has(def.type) ? 0 : r() * Math.PI * 2, tilt: r() * Math.PI * 2 });
    }
    return out;
  }, [kit, def, seed, count, isGrass]);
  const shake = useMemo(() => new Float32Array(placements.length), [placements]);
  const colors = useRef<string[]>([]);
  const mats = useMemo(
    () => parts.map((part) => {
      const m = new THREE.MeshLambertMaterial({ flatShading: !isGrass, vertexColors: isGrass, side: part.side ? THREE.DoubleSide : THREE.FrontSide });
      return part.wind ? windify(m, part.wind) : m;
    }),
    [parts, isGrass],
  );

  const poke = (i: number, strong = 1) => {
    if (i == null || i < 0 || i >= placements.length || shake[i] > 0.5) return;
    shake[i] = strong;
    const p = placements[i];
    const y = heightAt(kit, p.x, p.z) * world.lift;
    switch (def.type) {
      case 'tree': case 'oak': case 'fruitTree':
        fx.burst(p.x, y + 2.6 * p.s, p.z, { count: 16, color: ['#4f9a4a', '#6cb85a', '#8fd46a', '#3f7f3a'], speed: 2.2, up: 1.5, gravity: 1.6, life: 2.2, size: 0.11, spread: 1.6 });
        fun('leaves');
        if (def.type === 'fruitTree' && Math.random() < 0.6) fx.emoji('🍎', p.x, y + 2.2 * p.s, p.z);
        if (Math.random() < 0.25) { fx.emoji('🐦', p.x, y + 3.2 * p.s, p.z); fun('bird'); }
        break;
      case 'palm':
        fx.burst(p.x, y + 4 * p.s, p.z, { count: 10, color: ['#5a9a3f', '#7cbc52'], speed: 2.5, up: 1, gravity: 1.8, life: 2, size: 0.13, spread: 1.5 });
        fun('leaves');
        if (Math.random() < 0.4) fx.emoji('🥥', p.x, y + 3.6 * p.s, p.z);
        break;
      case 'bush':
        fx.burst(p.x, y + 0.6 * p.s, p.z, { count: 8, color: ['#5c9b46', '#7cbc52'], speed: 1.6, up: 2, gravity: 3, life: 1.2, size: 0.08 });
        fun('leaves', 1.3);
        if (Math.random() < 0.2) { fx.emoji('🦋', p.x, y + 1, p.z); }
        break;
      case 'flower':
        fx.burst(p.x, y + 0.35, p.z, { count: 9, color: [colors.current[i] ?? '#ff8fb1', '#ffffff'], speed: 1.3, up: 2.4, gravity: 1.2, life: 1.8, size: 0.06 });
        fun('pop', 1 + Math.random() * 0.4);
        break;
      case 'rock':
        fx.burst(p.x, y + 0.4 * p.s, p.z, { count: 8, color: ['#b9b2a6', '#8a8378'], speed: 2, up: 2.5, gravity: 8, life: 0.7, size: 0.07 });
        fun('pop', 0.5);
        break;
    }
  };

  useEffect(() => {
    const cr = COLLIDE[def.type];
    if (!cr || !visible) return;
    const mine: Collider[] = placements.map((p, i) => ({ x: p.x, z: p.z, r: cr * p.s, onBump: TREES.has(def.type) ? () => poke(i, 0.7) : undefined }));
    world.colliders.push(...mine);
    return () => { world.colliders = world.colliders.filter((c) => !mine.includes(c)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placements, def.type, visible]);

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const qt = useMemo(() => new THREE.Quaternion(), []);
  const p3 = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const o = useMemo(() => new THREE.Vector3(), []);
  const axis = useMemo(() => new THREE.Vector3(), []);
  const time = useRef(0);

  const applyOne = (i: number, g: number) => {
    const pl = placements[i];
    const y = heightAt(kit, pl.x, pl.z) * world.lift;
    q.setFromAxisAngle(UP, pl.rot);
    if (shake[i] > 0) {
      axis.set(Math.cos(pl.tilt), 0, Math.sin(pl.tilt));
      qt.setFromAxisAngle(axis, Math.sin(time.current * 24 + i) * shake[i] * (TREES.has(def.type) ? 0.09 : 0.35));
      q.premultiply(qt);
    }
    const bounce = shake[i] > 0 && !TREES.has(def.type) ? 1 + Math.sin(time.current * 30) * shake[i] * 0.25 : 1;
    const s = pl.s * Math.max(0.0001, g);
    parts.forEach((part, pi) => {
      const im = refs.current[pi];
      if (!im) return;
      o.set(...part.offset).multiplyScalar(s).applyQuaternion(q);
      p3.set(pl.x + o.x, y + o.y, pl.z + o.z);
      const ps = part.scale ?? [1, 1, 1];
      sc.set(ps[0] * s, ps[1] * s * bounce, ps[2] * s);
      m4.compose(p3, q, sc);
      im.setMatrixAt(i, m4);
    });
  };
  const flush = () => refs.current.forEach((im) => { if (im) im.instanceMatrix.needsUpdate = true; });
  const apply = (g: number) => { for (let i = 0; i < placements.length; i++) applyOne(i, g); flush(); };

  useEffect(() => {
    const r0 = rand(seed + 7);
    colors.current = placements.map(() => FLOWER_COLORS[Math.floor(r0() * FLOWER_COLORS.length)]);
    const base = new THREE.Color(isGrass ? kit.ground2 : '#fff');
    parts.forEach((part, pi) => {
      const im = refs.current[pi];
      if (!im) return;
      const c = new THREE.Color();
      const r = rand(seed + pi * 13);
      placements.forEach((_, i) => {
        if (def.type === 'flower' && pi === 1) c.set(colors.current[i]);
        else if (isGrass) { c.copy(base).offsetHSL(0.02 + (r() - 0.5) * 0.05, 0.08, -0.04 + (r() - 0.5) * 0.12); }
        else { c.set(part.color); if (part.vary) c.offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.12); }
        im.setColorAt(i, c);
      });
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
    apply(grow.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placements]);

  const lastLift = useRef(-1);
  const near = useRef(0);
  useFrame((_, dt) => {
    time.current += dt;
    const target = visible ? 1 : 0;
    // walking through flowers and bushes makes them burst and bounce
    if (visible && (def.type === 'flower' || def.type === 'bush') && player.speed > 0.5 && (near.current += dt) > 0.08) {
      near.current = 0;
      const rr = def.type === 'bush' ? 1.0 : 0.6;
      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        const dx = p.x - player.pos.x, dz = p.z - player.pos.z;
        if (dx * dx + dz * dz < rr * rr * p.s * p.s && shake[i] < 0.05) poke(i, 0.8);
      }
    }
    if (Math.abs(grow.current - target) < 0.001 && Math.abs(world.lift - lastLift.current) < 0.0005) {
      // only update instances that are wobbling
      let any = false;
      for (let i = 0; i < shake.length; i++) {
        if (shake[i] > 0) {
          shake[i] = Math.max(0, shake[i] - dt * 1.1);
          applyOne(i, grow.current);
          any = true;
        }
      }
      if (any) flush();
      return;
    }
    lastLift.current = world.lift;
    grow.current += (target - grow.current) * Math.min(1, dt * 1.5);
    apply(grow.current);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (isGrass || e.delta > 8 || e.instanceId == null) return;
    e.stopPropagation();
    poke(e.instanceId, 1);
  };

  return (
    <group>
      {parts.map((part, pi) => (
        <instancedMesh
          key={pi}
          ref={(el) => { refs.current[pi] = el; }}
          args={[part.geo, mats[pi], placements.length]}
          frustumCulled={false}
          userData={isGrass ? { noCast: true } : undefined}
          onClick={isGrass ? undefined : onClick}
        />
      ))}
    </group>
  );
}
