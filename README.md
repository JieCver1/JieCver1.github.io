# 🌹 Asteroid B-612 — Jie Chen's portfolio universe

**Live:** https://jiecver1.github.io

This is my personal portfolio, designed as a tiny pixel-art universe you can fly through. The design is inspired by
*Le Petit Prince* (*The Little Prince*) by Antoine de Saint-Exupéry: a small home planet with a rose under a glass
dome, little neighbouring worlds that each have one keeper, and a sky full of stars that seem to laugh.

Drag to look around, click a planet to visit it, click a building to read about it, and press **Esc** to go back.
The **☰ List** button shows everything as a plain list.

> This is a fan-inspired homage. It is not affiliated with the book, its author or its publishers. The story and its
> characters belong to their respective rights holders. Every 3D model on this site is an original low-poly
> creation built in code.

---

## ✨ What you'll find in the universe

**On B-612 (home)**
- 🌹 the rose under its glass dome: click it to read *About me*
- a little traveller sitting beside the rose
- 🦊 a fox trotting around the planet
- 🌋 three tiny volcanoes (two active and smoking, one extinct)
- 🌳 baobab trees, low-poly forests, glowing mushrooms and crystals on the twilight side
- 🏮 the lamplighter's street lamp, lighting up and going out again and again
- 🪑 a small chair facing the sunrise, for watching sunsets
- 🐑 a sheep next to its box with air holes
- 🏮 sky lanterns floating up like wishes

**In orbit and in the sky**
- ⭐ stars that pulse as if laughing, crystals, potions, rune rings and spell books
- 🪨 two small asteroids: one with a lamp post, one with a king's throne
- ✈️ the aviator's red biplane looping around the planet
- 🌙 a cratered moon with a little flag, a sparkling dust ring, shooting stars, and a warm dusk nebula with a distant sunrise

**Atmosphere**
- crisp pixel-art rendering with a soft retro dither
- 🎵 original ambient background music, generated live in the browser (toggle with the **Music** button)
- one shared warm colour palette for every planet

---

## 🗺️ How the portfolio is organised

B-612 is home: it's about *who I am*. Each other kind of content gets its own small world on a shared orbit around it.
A world only appears once it has at least one entry.

| World | What lives there | Rule of thumb |
|---|---|---|
| 🌹 **B-612** (home) | About me, skills, languages, links | *Is it about me?* |
| 🛠️ **The Workshop** | personal, course and competition projects | *Is it something I built?* |
| 🏮 **The Lamplighter's planet** | jobs, internships, research-assistant roles | *Was I employed to do it?* |
| 📚 **The Geographer's planet** | course note collections, study guides, thesis and research | *Is it knowledge I collected?* |
| ✨ **The Constellation** | hackathons, conferences, talks, competitions (one star per event) | *Did it happen on a date?* |
| 🏮 **Everlight** | the Discord community I run | *Is it about people I bring together?* |

**How it grows:** each entry becomes one building. Featured entries get a big building and the rest get small ones.
They are placed automatically: featured first, then newest first. A planet grows as entries are added. Past 24
buildings, the oldest small entries float in a belt around their planet, and they always stay in the List view.

---

## 📁 Repository structure

```
index.html                page shell (header, panels, list view)
styles/main.css           all UI styling
img/                      cover images for project panels
js/
  main.js                 scene, camera, render loop, clicking and hovering
  data/                   ← all the content lives here
    categories.js         the universe map: which worlds exist and where they orbit
    home.js               B-612: About me
    projects.js           the Workshop
    experience.js         the Lamplighter's planet (empty for now)
    notes.js              the Geographer's planet
    events.js             the Constellation (empty for now)
    community.js          Everlight
  world/
    palette.js            the single shared colour palette
    planet.js             B-612 terrain and the story props
    miniPlanet.js         the builder for the small category planets + automatic layout
    buildings.js          building models and placement
    system.js             puts the category planets on their shared orbit
    everlight.js          the Everlight lighthouse sanctuary
    constellation.js      event stars
    space.js              nebula, stars, orbits, moon, biplane
    postfx.js             pixel-art dithering pass
    utils.js              maths helpers
  ui/panel.js             navigation bar, entry panel, list view
  audio/synth.js          the generated background music
```

### Adding something new
Open the matching file in `js/data/` and add an object. Each file has a commented template at the top. For example,
a new job goes in `experience.js`:

```js
{
  id: 'job-acme', featured: true, kind: 'internship', date: { start: '2026-02', end: '2026-07' },
  short: 'Acme', title: 'ML Engineer Intern · Acme', meta: 'Milan · Feb – Jul 2026', icon: '💼',
  desc: ['What I worked on and the impact.'], points: ['Result one'], tech: ['Python'],
  links: [{ label: 'Company site', url: 'https://…' }]
}
```

The planet, building, label, navigation button and list item are all created automatically.

### Run it locally
It is a static site with no build step. Serve the folder with any static server, for example:

```bash
python -m http.server 5173
```

Then open http://localhost:5173. Opening `index.html` directly as a file won't work, because ES modules need a server.

---

## 🚧 Status: what's still in progress

- [x] B-612 home planet with the story props, orbits, music and pixel-art look
- [x] Workshop planet with my projects
- [x] Geographer's planet with my thesis research and interview-prep notes
- [x] Everlight community planet in the shared palette
- [x] Automatic layout, a navigation bar for each world, and a List view
- [ ] **Work experience:** add my jobs and internships (the Lamplighter's planet appears once there's one)
- [ ] **Academic notes:** add my course note collections to the Geographer's planet
- [ ] **Events:** add the hackathons, conferences and talks I took part in (the Constellation appears once there's one)
- [ ] **More personal projects** on the Workshop
- [ ] **Contact and CV on B-612:** LinkedIn, email and a downloadable CV
- [ ] **Everlight:** replace the placeholder Discord invite link
- [ ] Screenshots and project images for more panels

---

## 🧩 Using this as a template

You're welcome to use this project as the starting point for your own portfolio. 💛

**Please give credit:** say where it comes from in your repository's README or in its description, for example:

> Portfolio design based on [Asteroid B-612 by Jie Chen](https://github.com/JieCver1/JieCver1.github.io).

Please also:
- replace my personal content (`js/data/`), name, links and images with your own
- remember that *Le Petit Prince* and its characters belong to their rights holders; this template gives you no rights to them

---

## 🙏 Credits
- 3D rendering: [three.js](https://threejs.org) (MIT licence)
- Fonts: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and [Inter](https://fonts.google.com/specimen/Inter) (SIL Open Font Licence)
- Inspiration: *Le Petit Prince*, Antoine de Saint-Exupéry (1943)
- Design, models and code: Jie Chen
