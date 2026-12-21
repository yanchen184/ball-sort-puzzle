import React, { useEffect, useState } from 'react';
import { SCENES } from './scenes';

const loadImage = (url, onLoad) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = onLoad;
  img.src = url;
  return img;
};

/**
 * Ocean scene behind the board. The image is fetched only when its chapter is shown; the
 * next chapter's image is fetched after the current one has loaded.
 */
export default function SceneBackdrop({ index, preloadNext }) {
  const [layers, setLayers] = useState({ prev: null, cur: null });

  useEffect(() => {
    let alive = true;
    const scene = SCENES[index];
    if (!scene) return undefined;
    const img = loadImage(scene.url, () => {
      if (!alive) return;
      setLayers((l) => (l.cur === index ? l : { prev: l.cur, cur: index }));
      const next = SCENES[index + 1];
      if (preloadNext && next) loadImage(next.url, () => {});
    });
    return () => { alive = false; img.onload = null; };
  }, [index, preloadNext]);

  return (
    <div className="vt-scene" aria-hidden="true" data-scene={layers.cur !== null ? SCENES[layers.cur].id : ''} data-testid="scene">
      {layers.prev !== null && layers.prev !== layers.cur && (
        <div key={`p${layers.prev}`} className="vt-scene-img" style={{ backgroundImage: `url(${SCENES[layers.prev].url})` }} />
      )}
      {layers.cur !== null && (
        <div key={`c${layers.cur}`} className="vt-scene-img is-in" style={{ backgroundImage: `url(${SCENES[layers.cur].url})` }} />
      )}
      <div className="vt-scene-shade" />
    </div>
  );
}
