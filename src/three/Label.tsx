import { useMemo } from 'react';
import * as THREE from 'three';

/** Lightweight text label (canvas texture sprite) — no font downloads needed. */
export function Label({ text, y = 2.6, color = '#fff', bg = 'rgba(40,24,10,0.55)', size = 1 }: { text: string; y?: number; color?: string; bg?: string; size?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    const font = 'bold 44px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 40;
    c.width = w; c.height = 72;
    ctx.font = font;
    ctx.fillStyle = bg;
    const r = 30;
    ctx.beginPath(); ctx.roundRect(0, 0, w, 72, r); ctx.fill();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, 38);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { t, aspect: w / 72 };
  }, [text, color, bg]);
  return (
    <sprite position={[0, y, 0]} scale={[0.45 * tex.aspect * size, 0.45 * size, 1]}>
      <spriteMaterial map={tex.t} transparent depthWrite={false} />
    </sprite>
  );
}
