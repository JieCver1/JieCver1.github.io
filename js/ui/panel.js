import { V3 } from '../world/utils.js';
import { Music } from '../audio/synth.js';

const $ = (id) => document.getElementById(id);

function fill(el, items, make) {
  el.innerHTML = '';
  (items || []).forEach(i => el.appendChild(make(i)));
}

function elt(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

export function createUI({ projects, projectObjs, controls, isMobile, HOME_POS, HOME_TARGET, flyTo }) {
  let activeId = null;

  function openProject(id) {
    const o = projectObjs[id];
    const p = o.data;
    activeId = id;
    controls.autoRotate = false;
    Music.chime();

    const target = o.basePos.clone().addScaledVector(o.n, o.height * 0.45);
    const dir = o.n.clone().multiplyScalar(0.8).addScaledVector(o.fwd, 0.6).normalize();
    const dist = p.minor ? 11 : 16;
    const camPos = target.clone().addScaledVector(dir, dist);
    if (!isMobile) { // keep the building left of the panel
      const right = new V3().crossVectors(dir, o.n).normalize();
      const shift = p.minor ? 2.4 : 3.2;
      target.addScaledVector(right, -shift);
      camPos.addScaledVector(right, -shift);
    }
    flyTo(camPos, target);

    const cover = $('cover');
    cover.innerHTML = '';
    cover.style.background = `radial-gradient(circle at 30% 20%, ${p.color}, ${p.color}55 45%, #0e1220 100%)`;
    if (p.img) {
      const im = elt('img');
      im.src = p.img;
      im.alt = p.imgAlt || '';
      cover.appendChild(im);
    } else {
      cover.appendChild(elt('span', p.icon || '', 'big'));
    }

    $('pMeta').textContent = p.meta || '';
    $('pTitle').textContent = p.title;
    fill($('pDesc'), p.desc, t => elt('p', t));
    fill($('pStats'), p.stats, ([v, l]) => { const d = elt('div'); d.append(elt('b', v), elt('span', l)); return d; });
    $('pStats').style.display = p.stats?.length ? '' : 'none';
    $('pPointsH').textContent = p.pointsTitle || 'Highlights';
    $('pPointsH').style.display = p.points?.length ? '' : 'none';
    fill($('pPoints'), p.points, t => elt('li', t));
    $('pTechH').style.display = p.tech?.length ? '' : 'none';
    fill($('pTech'), p.tech, t => elt('span', t));
    $('pNote').textContent = p.note || '';
    $('pNote').style.display = p.note ? '' : 'none';
    fill($('pLinks'), p.links, l => {
      const a = elt('a', l.label, l.ghost ? 'ghost' : '');
      a.href = l.url;
      if (/^https?:/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    });
    $('panel').scrollTop = 0;
    $('panel').classList.add('open');
    document.body.classList.add('panel-open');
    $('panel').setAttribute('aria-hidden', 'false');
    document.querySelectorAll('nav button[data-id]').forEach(b => b.classList.toggle('active', b.dataset.id === id));
    o.hop = 0;
  }

  function closeProject() {
    activeId = null;
    $('panel').classList.remove('open');
    document.body.classList.remove('panel-open');
    $('panel').setAttribute('aria-hidden', 'true');
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    flyTo(HOME_POS.clone(), HOME_TARGET.clone());
  }

  $('close').addEventListener('click', closeProject);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && activeId) closeProject(); });

  // nav: featured buttons + a "more" toggle for the outer ring
  {
    const nav = $('nav');
    const mk = (p) => {
      const b = document.createElement('button');
      b.dataset.id = p.id;
      if (p.minor) { b.className = 'minor'; b.hidden = true; }
      const dot = elt('span', null, 'dot');
      dot.style.background = p.color;
      b.append(dot, p.short);
      b.addEventListener('click', () => openProject(p.id));
      return b;
    };
    projects.filter(p => !p.minor).forEach(p => nav.appendChild(mk(p)));
    const nMinor = projects.filter(p => p.minor).length;
    const more = elt('button', `+ ${nMinor} more`, 'more');
    more.addEventListener('click', () => {
      const minors = nav.querySelectorAll('button.minor');
      const show = minors[0].hidden;
      minors.forEach(b => { b.hidden = !show; if (show) requestAnimationFrame(() => b.classList.add('in')); });
      more.textContent = show ? '− fewer' : `+ ${nMinor} more`;
    });
    nav.appendChild(more);
    projects.filter(p => p.minor).forEach(p => nav.appendChild(mk(p)));
  }

  return {
    get activeId() { return activeId; },
    openProject,
    closeProject
  };
}
