/* Without motion a walk becomes a row of walls, one below the other. Each wall has a picture of the sculpture as it stands
   there, a little turned, so the depth stays while nothing moves. Without 3D the same walls show plain words. */
import { stage, picture, tint } from './stage';
import { inkOf } from '../rooms';

/* colors: one per wall. state: how the sculpture stands on wall j. drawn: called right after the picture of wall j. */
export function makeRow({ colors, state, drawn }) {
  const pics = new Map(), own = ['background-color', 'visibility', 'transform', 'opacity', '--back', '--fg']; let up = false;
  const wipe = j => { const e = pics.get(j); pics.delete(j); if (e.parentNode) e.parentNode.classList.remove('posed'); e.width = e.height = 0; e.remove(); }, empty = () => [...pics.keys()].forEach(wipe);
  return {
    on: () => stage.still || stage.failed, get up() { return up; },
    build(c) { empty(); up = true; const g = document.getElementById('c'); c.track.style.height = ''; c.track.style.setProperty('--wh', (!stage.failed && g && g.clientHeight || innerHeight) + 'px'); c.walls.forEach((w, i) => { own.forEach(k => w.style.removeProperty(k)); w.style.backgroundColor = colors[i]; w.style.setProperty('--back', colors[i]); w.style.setProperty('--fg', inkOf(colors[i])); }); },
    clear(c) { empty(); up = false; c.over = null; c.walls.forEach(w => own.forEach(k => w.style.removeProperty(k))); },
    // The bar takes the colour of the wall it lies on. Only the walls near you keep their picture.
    scrolled(c, below) {
      const i = Math.floor((scrollY + 38) / (c.walls[0].offsetHeight || innerHeight)), col = colors[i] || below; c.over = col; if (c.color !== col || !c.live) tint(c, col); if (!stage.S || !stage.still) return i;
      c.walls.forEach((w, j) => { const near = j >= i - 1 && j <= i + 2; if (!near) { if (pics.has(j)) wipe(j); return; } if (pics.has(j)) return; const e = document.createElement('canvas'); e.className = 'poster'; e.setAttribute('aria-hidden', 'true'); picture(e, state(c, j)); w.prepend(e); w.classList.add('posed'); pics.set(j, e); drawn && drawn(c, j); }); return i;
    }
  };
}
