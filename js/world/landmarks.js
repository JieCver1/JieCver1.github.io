import { createBuildings } from './buildings.js';
import { makeBiplane } from './biplane.js';
import { buildIn } from './utils.js';

/* =====================================================================
   One landmark per section on J-320 (workshop, observatory, library,
   lamplighter's hall, stargazing hill). Clicking a landmark opens its section.
   ===================================================================== */
export function landmarkEntries(sections) {
  return sections.filter((s) => s.landmark).map((s) => ({
    id: `lm-${s.id}`,
    section: s.id,
    short: `${s.icon} ${s.nav}${s.entries.length ? '' : ' · soon'}`,
    title: s.name,
    shape: s.landmark.shape,
    pos: s.landmark.pos,
    yaw: Math.PI, // every door faces the plaza at the pole, where the roads come in
    color: s.color
  }));
}

export function createLandmarks(homeCtx, sections, { startTime = 2.2 } = {}) {
  const entries = landmarkEntries(sections);
  const res = createBuildings(homeCtx, entries, { startTime });
  for (const o of Object.values(res.objs)) {
    o.isLandmark = true;
    o.labelEl.classList.add('landmark-label');
  }

  // the aviator's biplane, parked beside the workshop
  const ws = res.objs['lm-projects'];
  if (ws) {
    const { group } = makeBiplane();
    group.scale.setScalar(0.75);
    group.position.set(-2.4, 0.5, 1.3);
    group.rotation.y = -0.7;
    ws.group.add(group);
    buildIn(group, startTime + 1.2, { dur: 0.7, drop: 2 });
  }
  return { ...res, entries };
}
