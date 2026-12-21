import shallows from './scenes/shallows.webp';
import reef from './scenes/reef.webp';
import kelp from './scenes/kelp.webp';
import tidepools from './scenes/tidepools.webp';
import lighthouse from './scenes/lighthouse.webp';
import wreck from './scenes/wreck.webp';
import glacier from './scenes/glacier.webp';
import glow from './scenes/glow.webp';
import vents from './scenes/vents.webp';
import trench from './scenes/trench.webp';

/** Ocean scene backgrounds. Campaign chapter n (20 levels each) uses SCENES[n - 1]. */
export const SCENES = [
  { id: 'shallows', url: shallows },
  { id: 'reef', url: reef },
  { id: 'kelp', url: kelp },
  { id: 'tidepools', url: tidepools },
  { id: 'lighthouse', url: lighthouse },
  { id: 'wreck', url: wreck },
  { id: 'glacier', url: glacier },
  { id: 'glow', url: glow },
  { id: 'vents', url: vents },
  { id: 'trench', url: trench },
];

export const LEVELS_PER_CHAPTER = 20;

/** 1-based chapter number of a campaign level id. */
export const chapterOf = (levelId) => Math.min(SCENES.length, Math.ceil(levelId / LEVELS_PER_CHAPTER));

/** Scene index for the current mode: campaign by chapter, daily by the date's pool index. */
export const sceneIndexFor = (mode, levelId, dailyPoolIndex) => (mode === 'daily'
  ? dailyPoolIndex % SCENES.length
  : chapterOf(levelId) - 1);
