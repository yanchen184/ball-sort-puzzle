import React, { useEffect, useRef, useState } from 'react';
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

const Orb = ({ color, x, y, size, lifted }) => (
  <div
    className={`vt-orb${lifted ? ' is-lifted' : ''}`}
    style={{
      width: size,
      height: size,
      transform: `translate3d(${x - size / 2}px, ${y - size / 2}px, 0)`,
      '--orb': ORB_COLORS[color],
    }}
  >
    <svg viewBox="0 0 10 10" className="vt-glyph" aria-hidden="true"><path d={ORB_GLYPHS[color]} /></svg>
  </div>
);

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
        const y = lifted
          ? slot.top - layout.size * 0.55
          : slot.bottom - layout.size * (0.62 + k * 1.04);
        orbs.push({ id: ids[t][k], color: c.charCodeAt(0) - 97, x: slot.cx, y, lifted });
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
            aria-label={`Vial ${t + 1}${frozen ? ', frozen' : ''}`}
            style={{ left: slot.cx - layout.tubeW / 2, top: slot.top, width: layout.tubeW, height: layout.tubeH }}
            onPointerDown={(e) => { if (e.button === 0) onTap(t); }}
          >
            {frozen && ice && (
              <span className="vt-ice-badge" style={{ fontSize: Math.max(12, layout.size * 0.34) }}>
                <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .8v8.4M1.4 2.9l7.2 4.2M1.4 7.1l7.2-4.2" /></svg>
                {ice.need - done}
              </span>
            )}
            <span className="vt-tube-num">{t + 1}</span>
          </button>
        );
      })}
      {layout && orbs.map((o) => (
        <Orb key={o.id} color={o.color} x={o.x} y={o.y} size={layout.size} lifted={o.lifted} />
      ))}
    </div>
  );
}
