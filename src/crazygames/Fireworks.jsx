import React, { useEffect, useRef } from 'react';
import { ORB_COLORS } from './themes';

const GRAVITY = 260; // px per second squared
const BURSTS = 5;
const BURST_GAP = 0.32; // seconds between bursts
const LIFE = 1.4; // seconds a spark lives
const SPARKS = 34;
const MAX_DT = 0.05;

/** Builds the sparks of one burst at (x, y). Pure so it can be unit tested. */
export const makeBurst = (x, y, born, color, rand = Math.random) => Array.from({ length: SPARKS }, (_, i) => {
  const angle = (i / SPARKS) * Math.PI * 2 + rand() * 0.2;
  const speed = 140 + rand() * 150;
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born, color };
});

/** Advances sparks by dt seconds (time based, independent of frame rate). */
export const stepSparks = (sparks, dt, now) => sparks
  .filter((s) => now - s.born < LIFE)
  .map((s) => ({
    ...s,
    x: s.x + s.vx * dt,
    y: s.y + s.vy * dt,
    vx: s.vx * (1 - 0.9 * dt),
    vy: s.vy * (1 - 0.9 * dt) + GRAVITY * dt,
  }));

/** Short canvas fireworks shown over the level-clear dialog. Skipped under reduced motion. */
export default function Fireworks() {
  const ref = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = ref.current;
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (reduce || !ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    let sparks = [];
    let fired = 0;
    let elapsed = 0;
    let last = null;
    let raf = 0;

    const frame = (ts) => {
      const dt = last === null ? 0 : Math.min(MAX_DT, (ts - last) / 1000);
      last = ts;
      elapsed += dt;
      while (fired < BURSTS && elapsed >= fired * BURST_GAP) {
        const x = w * (0.2 + Math.random() * 0.6);
        const y = h * (0.18 + Math.random() * 0.3);
        sparks = sparks.concat(makeBurst(x, y, elapsed, ORB_COLORS[(fired * 5) % ORB_COLORS.length]));
        fired += 1;
      }
      sparks = stepSparks(sparks, dt, elapsed);
      ctx.clearRect(0, 0, w, h);
      sparks.forEach((s) => {
        const life = 1 - (elapsed - s.born) / LIFE;
        ctx.globalAlpha = Math.max(0, life);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.5 + 2 * life, 0, Math.PI * 2);
        ctx.fill();
      });
      if (fired < BURSTS || sparks.length) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="vt-fireworks" aria-hidden="true" data-testid="fireworks" />;
}
