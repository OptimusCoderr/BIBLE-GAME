// Mutable world data shared between environment, props and player controller.
export interface Collider { x: number; z: number; r: number; onBump?: () => void; bumpAt?: number }
export const world = {
  colliders: [] as Collider[],
  propColliders: [] as Collider[],
  lift: 1,            // terrain height multiplier (Creation raises the land)
  waterLevel: -999,
  radius: 60,
};
