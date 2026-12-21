/**
 * Access to window.CGBridge (crazygames/shared/cg-bridge.js, injected by the CrazyGames
 * build). `npm start` has no bridge script, so a local stand-in is used there.
 */
const localStandIn = () => {
  const lang = /^zh/i.test(navigator.language || '') ? 'zh' : 'en';
  return {
    init: () => Promise.resolve(null),
    available: false,
    environment: 'none',
    lang,
    isMuted: false,
    adActive: false,
    deviceType: matchMedia('(pointer:coarse)').matches ? 'mobile' : 'desktop',
    t: (en, zh) => (lang === 'zh' && zh ? zh : en),
    onMuteChange: (fn) => { fn(false); return () => {}; },
    loadingStart() {},
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    midgame: () => Promise.resolve(false),
    rewarded: () => Promise.resolve(false),
    storage: {
      getItem: (k) => window.localStorage.getItem(k),
      setItem: (k, v) => window.localStorage.setItem(k, String(v)),
      removeItem: (k) => window.localStorage.removeItem(k),
    },
  };
};

let standIn = null;

export const bridge = () => {
  if (window.CGBridge) return window.CGBridge;
  if (!standIn) standIn = localStandIn();
  return standIn;
};
