import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CAPACITY, isComplete, completedCount } from './engine';
import { ORB_COLORS, ORB_GLYPHS } from './themes';

const MAX_ORB = 58;

/** Picks the row count that gives the largest orbs for the available area. */
export const layoutBoard = (count, width, height) => {
  let best = null;
  for (let rows = 1; rows <= 4; rows += 1) {
    const cols = Math.ceil(count / rows);
    const size = Math.min(MAX_ORB, width / (cols * 1.75), height / (rows * 6.1));
    if (!best || size > best.size + 0.5) best = { rows, cols, size };
  }
  const { rows, size } = best;
  const tubeW = size * 1.3;
  const tubeH = size * (CAPACITY * 1.04 + 0.5);
  const cellW = size * 1.75;
  const cellH = size * 6.1;
  const perRow = Array.from({ length: rows }, (_, r) => {
    const base = Math.floor(count / rows);
    return base + (r < count % rows ? 1 : 0);
  });
  const slots = [];
  const top0 = (height - rows * cellH) / 2;
  perRow.forEach((n, r) => {
    const left0 = (width - n * cellW) / 2;
    for (let c = 0; c < n; c += 1) {
      const cx = left0 + c * cellW + cellW / 2;
      const bottom = top0 + r * cellH + cellH - size * 0.35;
      slots.push({ cx, bottom, top: bottom - tubeH, row: r });
    }
  });
  return { size, tubeW, tubeH, slots, cols: Math.max(...perRow) };
};

const TILT_DEG = -6;
const TILT = (TILT_DEG * Math.PI) / 180;

/** Rotates (x, y) about the pivot by the selected-vial tilt angle. */
const tiltPoint = (x, y, px, py) => {
  const dx = x - px;
  const dy = y - py;
  return {
    x: px + dx * Math.cos(TILT) - dy * Math.sin(TILT),
    y: py + dx * Math.sin(TILT) + dy * Math.cos(TILT),
  };
};

const prefersReducedMotion = () => typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const translate = (x, y, size) => `translate3d(${x - size / 2}px, ${y - size / 2}px, 0)`;

/** Duration in ms of a pour arc; time based so it is the same at any refresh rate. */
export const arcDuration = (distance) => Math.round(240 + Math.min(distance, 640) * 0.28);

/**
 * Keyframes for an orb that moves between vials: up from the source mouth, over an apex
 * above both vials, and down into the target.
 */
export const arcKeyframes = (from, to, size) => {
  const apexY = Math.min(from.y, to.y) - size * 1.2;
  const midX = (from.x + to.x) / 2;
  return [
    { transform: translate(from.x, from.y, size), offset: 0, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
    { transform: translate(midX, apexY, size), offset: 0.45, easing: 'cubic-bezier(0.55, 0, 0.75, 0.3)' },
    { transform: translate(to.x, to.y, size), offset: 1 },
  ];
};

const Orb = ({ color, x, y, size, lifted, tube }) => {
  const ref = useRef(null);
  const prev = useRef(null);
  const anim = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const last = prev.current;
    prev.current = { x, y, tube, size };
    if (!el || !last || last.tube === tube || last.size !== size || typeof el.animate !== 'function') return;
    if (prefersReducedMotion()) return;
    if (anim.current) anim.current.cancel();
    el.style.transition = 'none';
    el.classList.add('is-flying');
    const distance = Math.hypot(x - last.x, y - last.y);
    const a = el.animate(arcKeyframes(last, { x, y }, size), { duration: arcDuration(distance) });
    anim.current = a;
    const done = () => {
      if (anim.current !== a) return;
      anim.current = null;
      el.style.transition = '';
      el.classList.remove('is-flying');
    };
    a.onfinish = done;
    a.oncancel = done;
  }, [x, y, tube, size]);

  return (
    <div
      ref={ref}
      className={`vt-orb${lifted ? ' is-lifted' : ''}`}
      style={{
        width: size,
        height: size,
        transform: translate(x, y, size),
        '--orb': ORB_COLORS[color],
      }}
    >
      <svg viewBox="0 0 10 10" className="vt-glyph" aria-hidden="true"><path d={ORB_GLYPHS[color]} /></svg>
    </div>
  );
};

/**
 * @param {{ game: object, onTap: (i: number) => void, showCursor: boolean, highlight: number[] }} props
 */
export default function Board({ game, onTap, showCursor, highlight }) {
  const ref = useRef(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { state, ids, level, selected, hint, cursor } = game;
  const layout = box.width ? layoutBoard(state.tubes.length, box.width, box.height) : null;
  const done = completedCount(state.tubes);

  const orbs = [];
  if (layout) {
    state.tubes.forEach((tube, t) => {
      const slot = layout.slots[t];
      tube.split('').forEach((c, k) => {
        const isTop = k === tube.length - 1;
        const lifted = isTop && selected === t;
        const tilted = selected === t;
        let p;
        if (lifted) {
          const mouth = tiltPoint(slot.cx, slot.top, slot.cx, slot.bottom);
          p = { x: mouth.x, y: mouth.y - layout.size * 0.55 };
        } else {
          const y = slot.bottom - layout.size * (0.62 + k * 1.04);
          p = tilted ? tiltPoint(slot.cx, y, slot.cx, slot.bottom) : { x: slot.cx, y };
        }
        orbs.push({ id: ids[t][k], color: c.charCodeAt(0) - 97, x: p.x, y: p.y, lifted, tube: t });
      });
    });
    orbs.sort((a, b) => a.id - b.id);
  }

  return (
    <div className="vt-board" ref={ref} data-testid="board">
      {layout && state.tubes.map((tube, t) => {
        const slot = layout.slots[t];
        const frozen = state.frozen.includes(t);
        const ice = level.ice.find((x) => x.tube === t);
        const classes = ['vt-tube'];
        if (selected === t) classes.push('is-selected');
        if (isComplete(tube)) classes.push('is-done');
        if (frozen) classes.push('is-frozen');
        if (hint && (hint.from === t || hint.to === t)) classes.push(hint.from === t ? 'is-hint-from' : 'is-hint-to');
        if (highlight.includes(t)) classes.push('is-coach');
        if (showCursor && cursor === t) classes.push('is-cursor');
        return (
          <button
            type="button"
            key={t}
            className={classes.join(' ')}
            data-testid={`tube-${t}`}
            data-frozen={frozen ? 'true' : 'false'}
            aria-label={`Vial ${t + 1}${frozen ? ', frozen' : ''}${isComplete(tube) ? ', sealed' : ''}`}
            style={{ left: slot.cx - layout.tubeW / 2, top: slot.top, width: layout.tubeW, height: layout.tubeH }}
            onPointerDown={(e) => { if (e.button === 0) onTap(t); }}
          >
            {frozen && ice && (
              <span className="vt-ice-badge" style={{ fontSize: Math.max(12, layout.size * 0.34) }}>
                <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .8v8.4M1.4 2.9l7.2 4.2M1.4 7.1l7.2-4.2" /></svg>
                {ice.need - done}
              </span>
            )}
            {isComplete(tube) && <span className="vt-cap" data-testid={`cap-${t}`} aria-hidden="true" />}
            <span className="vt-tube-num">{t + 1}</span>
          </button>
        );
      })}
      {layout && orbs.map((o) => (
        <Orb key={o.id} color={o.color} x={o.x} y={o.y} size={layout.size} lifted={o.lifted} tube={o.tube} />
      ))}
    </div>
  );
}
