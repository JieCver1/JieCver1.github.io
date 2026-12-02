import { HOME } from './home.js';
import { PROJECTS } from './projects.js';
import { EXPERIENCE } from './experience.js';
import { NOTES } from './notes.js';
import { EVENTS } from './events.js';
import { COMMUNITY } from './community.js';

/* =====================================================================
   THE MAP OF J-320 — one entry per section.
   Each section is a landmark on J-320 (or close to it). Clicking it shows
   that section's items:

     view: 'rose'    → the rose at the centre of J-320 (About me)
           'room'    → go inside the landmark; `room` picks the interior
           'sky'     → look up at the constellation above J-320 (one star per event)
           'moonlet' → fly to the small moon that orbits J-320 (Everlight)
     landmark: { shape, pos: [x, z] } — building model and its spot on J-320 (0,0 = north pole)

   Sections always show, even when empty: their interior says "coming soon".
   ===================================================================== */
export const CATEGORIES = [
  { id: 'home', view: 'rose', name: 'J-320', nav: 'About me', icon: '🌹', entries: HOME },
  { id: 'projects', view: 'room', room: 'atelier', name: "The aviator's atelier", nav: 'Projects', icon: '🛠️',
    color: '#86b6d6', landmark: { shape: 'hobbit', pos: [8, -5.4] }, entries: PROJECTS },
  { id: 'research', view: 'room', room: 'observatory', name: 'The observatory', nav: 'Research', icon: '🔭',
    color: '#e8907e', landmark: { shape: 'observatory', pos: [0, 8.5] }, entries: NOTES.filter((e) => e.kind === 'research') },
  { id: 'notes', view: 'room', room: 'cardbook', name: 'The book of cards', nav: 'Notes', icon: '📖',
    color: '#9e3b3b', landmark: { shape: 'cardbook', pos: [-7.5, 4.5] }, entries: NOTES.filter((e) => e.kind !== 'research') },
  { id: 'experience', view: 'room', room: 'lamphall', name: "The lamplighter's hall", nav: 'Experience', icon: '🏮',
    color: '#f2c46d', landmark: { shape: 'cottage', pos: [-7, -4.5] }, entries: EXPERIENCE },
  { id: 'events', view: 'sky', name: 'The stargazing hill', nav: 'Events', icon: '🌠',
    color: '#a99bd6', landmark: { shape: 'stargaze', pos: [7.5, 4.5] }, entries: EVENTS },
  { id: 'community', view: 'moonlet', name: 'Everlight', nav: 'Everlight', icon: '✨', entries: COMMUNITY }
];

// which section an entry belongs to
export const SECTION_OF = Object.fromEntries(CATEGORIES.flatMap((c) => c.entries.map((e) => [e.id, c.id])));
