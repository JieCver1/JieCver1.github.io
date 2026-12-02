import { V3, UP } from '../world/utils.js';
import { sortEntries } from '../world/miniPlanet.js';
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

const SUB_LIMIT = 10; // entry buttons shown per planet; the rest are one click away in the list view

/* =====================================================================
   Three levels: home view → a category planet → one entry's panel.
   Esc (or ✕) always goes back one level.
   ===================================================================== */
export function createUI({ categories, entryObjs, planets, controls, isMobile, HOME_POS, HOME_TARGET, flyTo, planetCenter }) {
  let activeId = null;   // open entry
  let focusId = null;    // focused category planet (null = home view)

  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));

  /* ---------- camera views ---------- */
  function planetView(catId) {
    const r = planets[catId].ctx.radius;
    const out = planetCenter(catId).setY(0).normalize();
    const dir = out.multiplyScalar(0.7).addScaledVector(UP, 0.75).normalize();
    return { pos: dir.multiplyScalar((r * 2.6 + 9) * (isMobile ? 1.6 : 1)), target: new V3(0, r * 0.45, 0) };
  }

  function focusCategory(catId) {
    hidePanel();
    if (!planets[catId]) { // home
      focusId = null;
      flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 1.6);
    } else {
      focusId = catId;
      controls.autoRotate = false;
      const v = planetView(catId);
      flyTo(v.pos, v.target, 1.8, () => planetCenter(catId));
    }
    renderSub(catId);
  }

  /* ---------- entry panel ---------- */
  function openEntry(id) {
    const o = entryObjs[id];
    if (!o) return;
    const p = o.data;
    activeId = id;
    controls.autoRotate = false;
    Music.chime();
    const onPlanet = o.planetId !== 'home';
    if ((onPlanet ? o.planetId : null) !== focusId || !$('nav').dataset.cat) {
      focusId = onPlanet ? o.planetId : null;
      renderSub(o.planetId);
    }

    const target = o.basePos.clone().addScaledVector(o.wN, o.height * 0.45);
    const dir = o.wN.clone().multiplyScalar(0.8).addScaledVector(o.wFwd, 0.6).normalize();
    const dist = o.planetId === 'events' ? 8 : (o.minor ? 10 : 15);
    const camPos = target.clone().addScaledVector(dir, dist);
    if (!isMobile) { // keep the building left of the panel
      const right = new V3().crossVectors(dir, o.wN).normalize();
      const shift = o.minor ? 2.2 : 3.0;
      target.addScaledVector(right, -shift);
      camPos.addScaledVector(right, -shift);
    }
    if (onPlanet) {
      const c = planetCenter(o.planetId);
      flyTo(camPos.sub(c), target.sub(c), 1.4, () => planetCenter(o.planetId));
    } else {
      flyTo(camPos, target);
    }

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
    fill($('pLinks'), [...(p.links || []), ...(p.related || []).filter((r) => entryObjs[r]).map((r) => ({ label: `Related: ${entryObjs[r].data.short}`, related: r }))], l => {
      const a = elt('a', l.label, l.ghost || l.related ? 'ghost' : '');
      if (l.related) { a.href = '#'; a.addEventListener('click', (e) => { e.preventDefault(); openEntry(l.related); }); }
      else {
        a.href = l.url;
        if (/^https?:/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
      }
      return a;
    });
    $('panel').scrollTop = 0;
    $('panel').classList.add('open');
    document.body.classList.add('panel-open');
    $('panel').setAttribute('aria-hidden', 'false');
    markActive();
    o.hop = 0;
  }

  function hidePanel() {
    activeId = null;
    $('panel').classList.remove('open');
    document.body.classList.remove('panel-open');
    $('panel').setAttribute('aria-hidden', 'true');
    markActive();
  }

  function closeEntry() {
    if (!activeId) return;
    hidePanel();
    focusCategory(focusId || 'home');
  }

  function back() {
    if (listOpen()) closeList();
    else if (activeId) closeEntry();
    else if (focusId) focusCategory('home');
  }

  $('close').addEventListener('click', closeEntry);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });

  /* ---------- bottom bar: categories, then the focused category's entries ---------- */
  const nav = $('nav');
  const catsRow = elt('div', null, 'row cats');
  const subRow = elt('div', null, 'row subs');
  nav.append(subRow, catsRow);

  for (const c of categories) {
    const b = elt('button');
    b.dataset.cat = c.id;
    b.append(elt('span', c.icon, 'ico'), c.nav);
    b.addEventListener('click', () => focusCategory(c.id));
    catsRow.appendChild(b);
  }

  function renderSub(catId) {
    nav.dataset.cat = catId;
    const c = catById[catId];
    subRow.innerHTML = '';
    if (!c) return;
    const entries = sortEntries(c.entries);
    for (const e of entries.slice(0, SUB_LIMIT)) {
      const b = elt('button', null, e.featured || catId === 'home' ? '' : 'minor');
      b.dataset.id = e.id;
      const dot = elt('span', null, 'dot');
      dot.style.background = e.color || 'var(--accent)';
      b.append(dot, e.short);
      b.addEventListener('click', () => openEntry(e.id));
      subRow.appendChild(b);
    }
    if (entries.length > SUB_LIMIT) {
      const more = elt('button', `+ ${entries.length - SUB_LIMIT} more`, 'more');
      more.addEventListener('click', () => openList(catId));
      subRow.appendChild(more);
    }
    markActive();
  }

  function markActive() {
    const cat = nav.dataset.cat;
    catsRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
    subRow.querySelectorAll('button[data-id]').forEach((b) => b.classList.toggle('active', b.dataset.id === activeId));
  }

  /* ---------- list view: everything, grouped and dated (works at any scale) ---------- */
  const list = $('list');
  const listOpen = () => list.classList.contains('open');
  function openList(scrollToCat) {
    const body = $('listBody');
    body.innerHTML = '';
    for (const c of categories) {
      const sec = elt('section');
      sec.id = `list-${c.id}`;
      const h = elt('h3');
      h.append(elt('span', `${c.icon} ${c.nav}`), elt('small', `${c.entries.length}`));
      sec.appendChild(h);
      for (const e of sortEntries(c.entries)) {
        const b = elt('button', null, 'item');
        const dot = elt('span', null, 'dot');
        dot.style.background = e.color || 'var(--accent)';
        const txt = elt('span', null, 'txt');
        txt.append(elt('b', e.title), elt('small', e.meta || ''));
        b.append(dot, txt);
        b.addEventListener('click', () => { closeList(); openEntry(e.id); });
        sec.appendChild(b);
      }
      body.appendChild(sec);
    }
    list.classList.add('open');
    list.setAttribute('aria-hidden', 'false');
    if (scrollToCat) $(`list-${scrollToCat}`)?.scrollIntoView();
  }
  function closeList() {
    list.classList.remove('open');
    list.setAttribute('aria-hidden', 'true');
  }
  $('listBtn').addEventListener('click', () => (listOpen() ? closeList() : openList()));
  $('listClose').addEventListener('click', closeList);

  renderSub('home');

  return {
    get activeId() { return activeId; },
    get focusId() { return focusId; },
    openEntry,
    closeEntry,
    focusCategory,
    back
  };
}
