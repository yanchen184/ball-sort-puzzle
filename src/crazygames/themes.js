/** Visual skins. Orb hues stay the same in every theme so colours never change meaning. */
export const ORB_COLORS = [
  '#e8384f', '#f28c28', '#f6d22e', '#8bd23c', '#1c9e5b', '#22c4c4',
  '#3ba4f0', '#3458d8', '#8b50e2', '#f06ab9', '#8d5b3d', '#eef1f6',
];

// 10×10 glyph paths drawn on each orb so colours can be told apart without colour vision.
export const ORB_GLYPHS = [
  'M5 2.2a2.8 2.8 0 1 0 0.01 0Z',
  'M5 1.8 8.2 7.8H1.8Z',
  'M2.3 2.3h5.4v5.4H2.3Z',
  'M5 1.5 8.5 5 5 8.5 1.5 5Z',
  'M5 1.4l1.1 2.3 2.5.3-1.8 1.7.5 2.5L5 7l-2.3 1.2.5-2.5L1.4 4l2.5-.3Z',
  'M4 1.8h2v2.2h2.2v2H6v2.2H4V6H1.8V4H4Z',
  'M5 1.6 8 3.3v3.4L5 8.4 2 6.7V3.3Z',
  'M5 8.2 1.9 5.1a1.8 1.8 0 0 1 3.1-2.3 1.8 1.8 0 0 1 3.1 2.3Z',
  'M6.4 1.8a3.3 3.3 0 1 0 1.9 5.6A2.8 2.8 0 0 1 6.4 1.8Z',
  'M2 2h1.6v6H2ZM4.2 2h1.6v6H4.2ZM6.4 2H8v6H6.4Z',
  'M1.8 2.2h6.4L5 8.2Z',
  'M5 1.5 6 4 8.5 5 6 6 5 8.5 4 6 1.5 5 4 4Z',
];

export const THEME_STYLE = {
  tide: { bg: 'radial-gradient(120% 90% at 50% 0%, #1d5f7a 0%, #0b2a3f 55%, #061723 100%)', glass: 'rgba(190,235,255,0.14)', rim: 'rgba(200,240,255,0.55)', accent: '#5fe0d0', text: '#eaf8ff', panel: 'rgba(8,32,48,0.92)' },
  ember: { bg: 'radial-gradient(120% 90% at 50% 0%, #7a3420 0%, #3a160f 55%, #1a0906 100%)', glass: 'rgba(255,214,180,0.13)', rim: 'rgba(255,200,160,0.55)', accent: '#ffb347', text: '#fff3e8', panel: 'rgba(48,18,10,0.92)' },
  dusk: { bg: 'linear-gradient(180deg, #3b2a6b 0%, #6b3a72 45%, #c26a5a 100%)', glass: 'rgba(255,230,255,0.13)', rim: 'rgba(255,220,240,0.55)', accent: '#ffc8e0', text: '#fff4fb', panel: 'rgba(40,24,64,0.92)' },
  grove: { bg: 'radial-gradient(120% 90% at 50% 0%, #2f6b3a 0%, #173b20 55%, #0a1d10 100%)', glass: 'rgba(220,255,210,0.13)', rim: 'rgba(210,250,200,0.55)', accent: '#b6f07a', text: '#f0ffe9', panel: 'rgba(14,40,20,0.92)' },
  aurora: { bg: 'linear-gradient(160deg, #06202e 0%, #0d4a4a 35%, #2b2f78 70%, #12122e 100%)', glass: 'rgba(200,255,240,0.13)', rim: 'rgba(170,255,230,0.6)', accent: '#7dffc8', text: '#ecfffa', panel: 'rgba(10,26,44,0.92)' },
  prism: { bg: 'linear-gradient(135deg, #2a1f4f 0%, #1f4f6f 33%, #4f6f2a 66%, #6f2a4f 100%)', glass: 'rgba(255,255,255,0.16)', rim: 'rgba(255,255,255,0.7)', accent: '#ffe066', text: '#ffffff', panel: 'rgba(30,24,60,0.92)' },
  abyss: { bg: 'radial-gradient(100% 80% at 50% 100%, #10245a 0%, #070d24 60%, #02030a 100%)', glass: 'rgba(150,180,255,0.12)', rim: 'rgba(140,170,255,0.55)', accent: '#8fb0ff', text: '#e8eeff', panel: 'rgba(6,10,30,0.94)' },
};
