import { HOME } from './home.js';
import { PROJECTS } from './projects.js';
import { EXPERIENCE } from './experience.js';
import { NOTES } from './notes.js';
import { EVENTS } from './events.js';
import { COMMUNITY } from './community.js';

/* =====================================================================
   THE MAP OF B-612 — one entry per section.
   Each section is a landmark on B-612 (or close to it). Clicking it shows
   that section's items:

     view: 'rose'    → the rose at the centre of B-612 (About me)
           'room'    → go inside the landmark; `room` picks the interior
           'sky'     → look up at the constellation above B-612 (one star per event)
           'moonlet' → fly to the small moon that orbits B-612 (Everlight)
     landmark: { shape, pos: [x, z] } — building model and its spot on B-612 (0,0 = north pole)

   Sections always show, even when empty: their interior says "coming soon".
   ===================================================================== */
export const CATEGORIES = [
  { id: 'home', view: 'rose', name: 'B-612', nav: 'About me', icon: '🌹', entries: HOME },
  { id: 'projects', view: 'room', room: 'workshop', name: "The aviator's workshop", nav: 'Projects', icon: '🛠️',
    color: '#86b6d6', landmark: { shape: 'hangar', pos: [7, -4.5] }, entries: PROJECTS },
  { id: 'research', view: 'room', room: 'observatory', name: 'The observatory', nav: 'Research', icon: '🔭',
    color: '#e8907e', landmark: { shape: 'dome', pos: [0, 8.5] }, entries: NOTES.filter((e) => e.kind === 'research') },
  { id: 'notes', view: 'room', room: 'library', name: "The geographer's library", nav: 'Notes', icon: '📚',
    color: '#8cc7a6', landmark: { shape: 'library', pos: [-7.5, 4.5] }, entries: NOTES.filter((e) => e.kind !== 'research') },
  { id: 'experience', view: 'room', room: 'lamphall', name: "The lamplighter's hall", nav: 'Experience', icon: '🏮',
    color: '#f2c46d', landmark: { shape: 'lamphouse', pos: [-7, -4.5] }, entries: EXPERIENCE },
  { id: 'events', view: 'sky', name: 'The stargazing hill', nav: 'Events', icon: '✨',
    color: '#e8a87c', landmark: { shape: 'hill', pos: [7.5, 4.5] }, entries: EVENTS },
  { id: 'community', view: 'moonlet', name: 'Everlight', nav: 'Everlight', icon: '🏮', entries: COMMUNITY }
];

// which section an entry belongs to
export const SECTION_OF = Object.fromEntries(CATEGORIES.flatMap((c) => c.entries.map((e) => [e.id, c.id])));
