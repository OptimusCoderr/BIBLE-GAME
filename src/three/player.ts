import * as THREE from 'three';

/** Live player transform, mutated every frame (kept out of React state). */
export const player = { pos: new THREE.Vector3(), yaw: 0, speed: 0 };
