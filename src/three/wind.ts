import * as THREE from 'three';

/** Uniforms shared by every wind-blown material (updated once per frame). */
export const windUniforms = {
  uTime: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
};

/**
 * Adds gentle wind sway (and optional "push away from the player") to a
 * standard material. Works with instanced meshes: sway strength grows with
 * the vertex's local height so trunks stay planted.
 */
export function windify<T extends THREE.Material>(mat: T, opts: { amp?: number; height?: number; push?: number; yOffset?: number } = {}): T {
  const amp = opts.amp ?? 0.12, height = opts.height ?? 3, push = opts.push ?? 0, yOff = opts.yOffset ?? 0;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uPlayer = windUniforms.uPlayer;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uPlayer;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          wp = modelMatrix * wp;
          float k = clamp((position.y + ${yOff.toFixed(2)}) / ${height.toFixed(2)}, 0.0, 1.0);
          k *= k;
          float s = sin(uTime * 1.7 + wp.x * 0.35 + wp.z * 0.21) + 0.45 * sin(uTime * 3.1 + wp.z * 0.6);
          transformed.x += s * ${amp.toFixed(3)} * k;
          transformed.z += cos(uTime * 1.3 + wp.x * 0.27) * ${(amp * 0.6).toFixed(3)} * k;
          ${push > 0 ? `
          vec2 d = wp.xz - uPlayer.xz;
          float dist = length(d);
          float f = (1.0 - smoothstep(0.0, ${push.toFixed(2)}, dist)) * k;
          vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
          transformed.xz += dir * f * 0.9;
          transformed.y -= f * 0.35;` : ''}
        }`,
      );
  };
  mat.customProgramCacheKey = () => `wind-${amp}-${height}-${push}-${yOff}`;
  return mat;
}
