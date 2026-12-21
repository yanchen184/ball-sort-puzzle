/**
 * Synthesised sound effects on one WebAudio context. The context is suspended while muted
 * (CrazyGames muteAudio setting, ads, or the in-game toggle).
 */
/** [frequency Hz, duration s, oscillator type (default sine)] */
const NOTES = {
  pick: [[660, 0.06]],
  drop: [[440, 0.07]],
  bad: [[180, 0.09]],
  vial: [[1760, 0.035, 'triangle'], [2637, 0.05, 'triangle'], [784, 0.1], [1175, 0.2]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.22]],
  thaw: [[988, 0.05], [1319, 0.09]],
};

export const createAudio = () => {
  let ctx = null;
  let muted = false;

  const ensure = () => {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    if (muted) ctx.suspend();
    return ctx;
  };

  return {
    /** Call from a user gesture so browsers allow playback. */
    unlock() {
      const c = ensure();
      if (c && !muted && c.state === 'suspended') c.resume();
    },
    setMuted(value) {
      muted = value;
      if (!ctx) return;
      if (muted) ctx.suspend();
      else ctx.resume();
    },
    play(name) {
      const c = ensure();
      if (!c || muted) return;
      let t = c.currentTime;
      (NOTES[name] || []).forEach(([freq, dur, type = 'sine']) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(c.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur * 0.8;
      });
    },
  };
};
