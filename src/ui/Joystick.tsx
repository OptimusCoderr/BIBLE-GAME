import { useRef, useState } from 'react';
import { input } from '../game/input';

/** Virtual thumbstick for touch screens. */
export function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 52;
  const update = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    setKnob({ x: dx, y: dy });
    input.moveX = dx / R;
    input.moveY = -dy / R;
  };
  const end = () => { id.current = null; setKnob({ x: 0, y: 0 }); input.moveX = 0; input.moveY = 0; };
  return (
    <div
      className="joystick" ref={base}
      onPointerDown={(e) => { e.stopPropagation(); id.current = e.pointerId; try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } update(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (id.current === e.pointerId) update(e.clientX, e.clientY); }}
      onPointerUp={end} onPointerCancel={end}
    >
      <div className="knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
