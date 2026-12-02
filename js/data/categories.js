import { HOME } from './home.js';
import { PROJECTS } from './projects.js';
import { EXPERIENCE } from './experience.js';
import { NOTES } from './notes.js';
import { EVENTS } from './events.js';
import { COMMUNITY } from './community.js';

/* =====================================================================
   THE UNIVERSE MAP — one entry per category.
   B-612 is home (who I am). Every other category is its own small planet
   (or the constellation) on a shared orbit around B-612. A category is only
   shown once it has at least one entry.

     type:   'home' | 'planet' | 'everlight' | 'constellation'
     angle:  fixed place on the shared orbit (radians) — new categories never shuffle the old ones
     seed:   terrain noise seed (same palette, different landscape)
     shape:  default building for normal entries; featuredShape for featured ones
   ===================================================================== */
export const CATEGORIES = [
  { id: 'home', type: 'home', name: 'B-612', nav: 'Home', icon: '🌹', entries: HOME },
  { id: 'projects', type: 'planet', name: 'The Workshop', nav: 'Projects', icon: '🛠️', angle: 0.35, seed: 3.1,
    shape: 'hut', featuredShape: 'lab', entries: PROJECTS },
  { id: 'experience', type: 'planet', name: "The Lamplighter's planet", nav: 'Experience', icon: '🏮', angle: 1.9, seed: 5.7,
    shape: 'lamphouse', featuredShape: 'lamphouse', entries: EXPERIENCE },
  { id: 'notes', type: 'planet', name: "The Geographer's planet", nav: 'Notes & research', icon: '📚', angle: 3.3, seed: 8.2,
    shape: 'bookshelf', featuredShape: 'dome', entries: NOTES },
  { id: 'events', type: 'constellation', name: 'The Constellation', nav: 'Events', icon: '✨', angle: 4.35, entries: EVENTS },
  { id: 'community', type: 'everlight', name: 'Everlight', nav: 'Everlight', icon: '🏮', angle: 5.3, seed: 1.7, entries: COMMUNITY }
];

export const visibleCategories = () => CATEGORIES.filter((c) => c.entries.length > 0);
