# 🌹 Asteroid J-320: Jie's portfolio universe

**Live:** https://jiecver1.github.io

This is my personal portfolio, designed as a tiny pixel-art universe you can fly through. The design is inspired by
*Le Petit Prince* (*The Little Prince*) by Antoine de Saint-Exupéry: a small home planet with a rose under a glass
dome, a few buildings that each keep one part of my story, a moonlet close by, and a sky full of stars that seem to laugh.

Drag to look around, click a building to step inside, click an item to read about it, and press **Esc** to go back.
The **☰ List** button shows everything as a plain list, and the **season** button (🌸 ☀️ 🍂 ❄️ 🎄) changes the time of year.

> This is a fan-inspired homage. It is not affiliated with the book, its author or its publishers. The story and its
> characters belong to their respective rights holders. Every 3D model on this site is an original low-poly
> creation built in code.

---

## ✨ What you'll find in the universe

**On J-320 (home)**
- the rose under its glass dome: click it to read *About me*
- a little traveller sitting beside the rose
- a fox trotting around the planet
- three tiny volcanoes (two active and smoking, one extinct)
- baobab trees, low-poly forests, glowing mushrooms and crystals on the twilight side
- the lamplighter's street lamp, lighting up and going out again and again
- a small chair facing the sunrise, for watching sunsets
- a sheep next to its box with air holes
- sky lanterns floating up like wishes
- 🛠️ 🔭 📚 🏮 🌠 one landmark for each part of the portfolio (see below), each in its own style and facing the rose

**The village round the rose**
- a ring of flagstones round the rose, and a winding stepping-stone path to every door
- lamp posts along the paths, with bushes on the verges
- a wooden signpost with one arrow per landmark, painted in that landmark's colour
- benches and round flower beds between the paths
- small touches by the doors: a mailbox and vegetable patch by the hobbit house, a woodpile by the cottage,
  a stack of books by the card book, a star-chart easel by the stargazing hill

**In orbit and in the sky**
- stars that pulse as if laughing, crystals, potions, rune rings and spell books
- two small asteroids: one with a lamp post, one with a king's throne
- the aviator's red biplane looping around the planet (and a second one parked by the hobbit house)
- ✨ Everlight, a floating lighthouse rock with a sweeping light beam and a constellation of fireflies
- 🌙 a cratered moon with a little flag, a sparkling dust ring, shooting stars, and a nebula whose colours change with the seasons

**Seasons** (the header button; the first visit picks the season from today's date)

| Season | On the planet | In the air and sky |
|---|---|---|
| 🌸 Spring | fresh green ground, blossom on the trees, tulips and daisies, butterflies | falling petals, a mint and rose-pink sky |
| ☀️ Summer | lush grass with sun-dried patches, fruit on the trees, sunflowers, poppies, tall grass, butterflies | fireflies, the warm teal and amber sky |
| 🍂 Autumn | golden ground, orange and red trees, fallen leaves, leaf piles, pumpkins, toadstools, hay bales | falling leaves, a plum and burnt-orange sky |
| ❄️ Winter | snow with drifts against every building, bare branches with snow, snowy pines, rocks, lamps and benches, frozen water | snowfall, an icy blue sky with northern lights |
| 🎄 Christmas | everything from winter, plus a big decorated tree with twinkling lights in a snowy clearing, presents, a snowman and a sleigh | 🎅 Santa and his reindeer fly round the planet dropping presents that land on J-320 |

Christmas is shown from 1 December to 6 January.

**Atmosphere**
- crisp pixel-art rendering with a soft retro dither (paintings and the card book are shown at full resolution)
- 🎵 original background music generated live in the browser (toggle with the **Music** button), with its own piece
  for each place: the planet, each building, the stargazing hill, and a sleigh-bell piece outside at Christmas.
  Moving between places crossfades the music.
- one shared warm colour palette for everything, inside and out
- a pixel-dither fade when you step into or out of a building

---

## 🗺️ How the portfolio is organised

J-320 is home. Every part of the portfolio is a landmark on it (or close to it). Click a landmark to step **inside**:
each interior holds that section's items, and clicking an item opens its story.

| Section | Landmark | Inside | Rule of thumb |
|---|---|---|---|
| 🌹 **About me** | the rose under its glass dome | my profile | *Is it about me?* |
| 🛠️ **Projects** | a Ghibli-style hobbit house in a grassy hill, with a round sky-blue door | a cosy painting studio: each project is a painting on an easel | *Is it something I built?* |
| 🔭 **Research** | a sandstone observatory with a coral dome and a brass telescope | each research topic is a glowing star chart on the wall | *Is it research I'm doing?* |
| 📖 **Notes** | a giant magic book of cards (inspired by *Cardcaptor Sakura*) on mossy stone | inside, a pink and gold spellbook lies on the magic circle: turn its pages with the arrows, the dots, ← → or a swipe; each note gets a spread with its own magic card, among butterflies and sigils | *Is it knowledge I collected?* |
| 🏮 **Experience** | the lamplighter's thatched, timber-framed cottage with its tall street lamp | each job is a lantern on a timeline beam, oldest to newest | *Was I employed to do it?* |
| 🌠 **Events** | the stargazing hill: a wooden deck, a lavender picnic blanket and a telescope | look up: each event is a star in a constellation above J-320 | *Did it happen on a date?* |
| ✨ **Everlight** | a floating lighthouse rock orbiting J-320, surrounded by fireflies | the community | *Is it about people I bring together?* |

**How it grows:** J-320 itself never fills up. New items go *inside* the landmarks, and each room gets deeper or
wider as it needs more tables, shelves or lanterns. Every landmark is always visible; a section with nothing yet shows
a "soon" tag and a *Coming soon* sign inside. The **☰ List** view shows everything, whatever the size.

---

## 📁 Repository structure

```
index.html                page shell (header, panels, list view, fade overlay)
styles/main.css           all UI styling
img/                      cover images for project panels
audio/README.md           how to swap in recorded music, with a Suno prompt for every place
js/
  main.js                 scene, cameras, going inside/outside, clicking, render loop
  data/                   ← all the content lives here
    categories.js         the map of J-320: each section, its landmark and its interior
    home.js               About me (the rose)
    projects.js           the painting studio
    notes.js              the observatory (kind: 'research') and the card book (everything else)
    experience.js         the lamplighter's hall (empty for now)
    events.js             the constellation above the stargazing hill (empty for now)
    community.js          Everlight
  world/
    palette.js            the single shared colour palette, and each landmark's own style
    planet.js             J-320 terrain, trees and the story props
    roads.js              the flagstone ring round the rose and the stepping-stone paths
    village.js            lamp posts, signpost, benches, flower beds and bushes
    seasons.js            the season switch: ground, trees, light, weather and the button
    seasonDecor.js        what each season adds: blossom, fruit, flowers, leaves, snow
    christmas.js          the Christmas tree, snowman, sleigh, and Santa's flight
    landmarks.js          the section landmarks on J-320
    rooms.js              the interiors: painting studio, observatory, card book (the desk), lamp hall
    buildings.js          building models (also used for the interior miniatures)
    moonlet.js            Everlight's floating rock, fireflies and orbit
    everlight.js          the Everlight lighthouse sanctuary
    miniPlanet.js         small-planet builder (used by the moonlet) + ordering helpers
    constellation.js      event stars
    space.js              nebula (with a colour palette per season), stars, orbits, moon, orbiting biplane
    biplane.js            the aviator's biplane model
    postfx.js             pixel-art dithering pass
    utils.js              maths helpers
  ui/panel.js             section bar, entry panel, list view, hints
  ui/notebook.js          the book of notes: an HTML spellbook that turns page by page
  audio/synth.js          the generated background music, one mood per place
  audio/tracks.js         optional recorded tracks that replace a mood
```

### Changing the music
The music is generated in the browser, so the site needs no audio files. To use a recorded track for a place instead
(for example one made with [Suno](https://suno.com) from the prompts in [`audio/README.md`](audio/README.md)), put the
MP3 in `audio/` and set its path in `js/audio/tracks.js`, e.g. `projects: 'audio/projects.mp3'`.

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

The item in the right interior, its label, its navigation button and its list entry are all created automatically.

### Run it locally
It is a static site with no build step. Serve the folder with any static server, for example:

```bash
python -m http.server 5173
```

Then open http://localhost:5173. Opening `index.html` directly as a file won't work, because ES modules need a server.

---

## 🚧 Status: what's still in progress

- [x] J-320 home planet with the story props, orbits, music and pixel-art look
- [x] Landmarks for every section, with interiors you can step into
- [x] Painting studio with my projects, observatory with my thesis research, card book with my interview-prep notes
- [x] Everlight moonlet in the shared palette
- [x] Automatic room layouts, a section bar, and a List view
- [x] A village round the rose: stone paths, lamps, signpost, benches, flower beds; a style of its own for each landmark
- [x] Four seasons and Christmas, with Santa's sleigh delivering presents
- [x] Background music for each building, and a Christmas piece
- [ ] **Work experience:** add my jobs and internships (the lamplighter's hall lights a lantern for each)
- [ ] **Academic notes:** add my course note collections to the card book (each one gets its own spread)
- [ ] **Events:** add the hackathons, conferences and talks I took part in (each becomes a star above the hill)
- [ ] **More personal projects** in the painting studio
- [ ] **Contact and CV on J-320:** LinkedIn, email and a downloadable CV
- [ ] **Everlight:** replace the placeholder Discord invite link
- [ ] Screenshots and project images for more panels
- [ ] Snow on the buildings' roofs and lawns in winter
- [ ] Recorded music tracks for each place 

---

## 🧩 Using this as a template

You're welcome to use this project as the starting point for your own portfolio. 💛

**Please give credit:** say where it comes from in your repository's README or in its description, for example:

> Portfolio design based on [Asteroid J-320 by JieCver1](https://github.com/JieCver1/JieCver1.github.io).

Please also:
- replace my personal content (`js/data/`), name, links and images with your own
- remember that *Le Petit Prince* and its characters belong to their rights holders; this template gives you no rights to them

---

## 🙏 Credits
- 3D rendering: [three.js](https://threejs.org) (MIT licence)
- Fonts: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and [Inter](https://fonts.google.com/specimen/Inter) (SIL Open Font Licence)
- Inspiration: *Le Petit Prince*, Antoine de Saint-Exupéry (1943) — J-320 is my own asteroid, named in the spirit of the little prince's B-612
- The card book is a homage to the magic book of cards in *Cardcaptor Sakura* (CLAMP); the book and cards here are original designs
