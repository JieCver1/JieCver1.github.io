# Music for J-320

## How it works

Every place on the planet has its own background music:
- the planet outside (a Christmas piece in the Christmas season)
- each building you go into
- the stargazing hill

Moving from one place to another crossfades the music over about 2.5 seconds.

By default the music is generated live in the browser by `js/audio/synth.js`, so it needs no files. A recorded track can replace any of these moods:

1. Make the track. For example, use Suno with the prompts below and choose **Instrumental**.
2. Download it as MP3 and save it here as `audio/<mood>.mp3`.
3. In `js/audio/tracks.js`, set that mood's path, e.g. `projects: 'audio/projects.mp3'`.

Tracks loop. A track that ends quietly, or fades back into how it began, loops without a bump. Keep each file under about 4 MB, so the page stays quick on GitHub Pages.

Before you publish them, check your plan's terms for using the tracks on a public site.

## Suno prompts (Custom mode → Instrumental)

For every track:
- paste the **Style** text into *Style of Music*;
- use the title as given;
- leave the lyrics empty.

### `planet`: walking on J-320
- **Title:** Little Planet Morning
- **Style:** gentle instrumental, whimsical storybook ambient, soft felt piano, warm pads, light celesta, slow 70 bpm, F major, dreamy, peaceful, hand-made animation film score, airy reverb, seamless loop

### `christmas`: the planet at Christmas
- **Title:** Snow on J-320
- **Style:** cosy Christmas instrumental, sleigh bells, celesta, glockenspiel, soft strings, warm felt piano, C major, 100 bpm, gentle swing, snowfall on a tiny planet, festive but calm, storybook, seamless loop

### `projects`: the hobbit studio
- **Title:** Paint by the Fire
- **Style:** cosy acoustic instrumental, fingerpicked nylon guitar, soft accordion, light upright bass, crackling fireplace ambience, warm and homely, D major, 85 bpm, countryside cottage, painter's studio, gentle and nostalgic, seamless loop

### `research`: the observatory
- **Title:** Under the Brass Dome
- **Style:** slow cinematic ambient instrumental, glass bells, music-box chimes, soft strings, wide reverb, sense of wonder, Lydian, 60 bpm, looking at the stars through a telescope, calm and curious, seamless loop

### `notes`: the book of cards
- **Title:** The Book Opens
- **Style:** magical waltz instrumental, music box, harp, pizzicato strings, soft clarinet, A minor, 3/4 time, 90 bpm, enchanted library, turning pages, mysterious but gentle, fairy-tale, seamless loop

### `experience`: the lamplighter's hall
- **Title:** Lamps at Dusk
- **Style:** warm nostalgic instrumental, wooden flute, soft cello, gentle nylon guitar, G dorian, 72 bpm, evening village, lanterns being lit one by one, reflective, folk film score, seamless loop

### `events`: the stargazing hill
- **Title:** Shooting Stars Picnic
- **Style:** bright dreamy instrumental, twinkling celesta, glockenspiel, soft synth pads, light shimmering arpeggios, E major, 100 bpm, night picnic under shooting stars, hopeful and sparkling, seamless loop
