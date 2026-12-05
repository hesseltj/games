# Brainy Town (working title)

Learning games for kids, Pre-K through 5th grade, in one installable app for tablets and phones.
Kids play short games in six subjects, earn a different currency for each, and spend it in a shop
to dress up their character and decorate their house.

- 📋 [Project plan](docs/PLAN.md)
- 🎨 [Game design doc](docs/DESIGN.md)
- 🚀 [Hosting & installing on tablets](docs/HOSTING.md)
- ☁️ [Turning on cloud backup](docs/CLOUD_SETUP.md)
- 📲 [Putting the app on the kids' tablets](docs/INSTALL_ON_TABLETS.md)

## Status

**Phase 1 (foundation):** done.
- Installable offline web app (PWA)
- Kid profiles: name, grade, favorite theme, custom character
- Hub with house, character, wallets and subject buttons
- Shared game framework: adaptive difficulty, spoken prompts, hints, payouts, reward screen
- **Number Pop** math game with 23 skills from Pre-K through 3rd grade

**Phase 2 (core loop + cloud):** done.
- Shop: 230 items across 6 themes plus basics, daily deal, "save up for this" goals
- Closet: hats, outfits and a buddy pet shown on the character
- House: bedroom and yard, plus 3 unlockable rooms; drag, flip and put away items; walls and floors
- Cloud backup with Supabase: one family login, offline-first sync, works across devices

**Phase 3 (all subjects):** done.
- Reading ⭐: Letter Lagoon, Word Builder, Story Spot
- Spelling 💎: Picture Words, Spelling Bee Garden
- Science 🍃: Sort It!, Science Safari
- Logic 🧩: Pattern Train, Memory Flip, Robot Path
- Every subject has games at Pre-K, K and 2nd grade. Games meant only for older grades stay
  hidden until a kid reaches them.

**Phase 4 (make it sticky):** done.
- Player levels (the same XP per round at every grade), with a present at every level and a new creature at levels 5, 10, 15…
- Daily streaks (one missed day a week is forgiven), presents at 3, 7, 14 and 30 days
- A daily quest with a present when it's done
- 21+ badges, including mastery badges per subject and grade
- Creature Book: 6 original creatures, each evolving twice as a buddy (after 15 and 40 rounds)
- Background music, more sounds, the kid's character cheering in games, "3 in a row!" combos
- Rooms now unlock for 300 coins plus 75 of another currency

**Phase 5 (progress report & polish):** done.
- Every game finished: Bake Shop (coins, clocks, rulers, orders) and Picture Sudoku join, and
  shape-building is in Pattern Train. Every skill in the skill map has a game.
- Grown-ups → 📊 Progress report: level, streak, time played, "needs a little help", charts for
  minutes per day, rounds per week and first-try accuracy, and a skill-by-skill table per subject
  with a starting grade you can set per subject
- Soft daily play-time limit per kid (the round in progress finishes; house and shop stay open),
  plus "+15 min today"
- Accessibility: bigger text, slower voice, less motion, stronger contrast
- Checked on 9 screen sizes (Android tablets both ways, Fire HD 10, iPad, iPhone SE/14, Pixel 7)
  and on a slowed-down CPU

**Phase 6 (grow with them):** done.
- Content for every grade from Pre-K through 5th in all subjects
- New subject: **World** 🌎 (social studies), earning 🧭 Compass Shards: Helpers & Me, Map Explorer,
  Time Travelers
- Story Spot has stories for grades 1–5; Word Builder grows from blends to syllables to Greek and Latin
  word parts; 6×6 sudoku, bigger robot mazes and memory boards, logic puzzles
- Seasonal shop items (fall, winter, spring, summer) and explorer decor bought with Compass Shards
- Holiday shop items that appear for a few weeks around Halloween, Thanksgiving, Hanukkah, Christmas,
  New Year's, Valentine's Day, St. Patrick's Day, Easter and the Fourth of July, with holiday hats
  (Santa, elf, party, leprechaun, pilgrim, star-spangled top hat)

**Polish round:** done.
- Upbeat generated music with drums and bass, a song per screen, game music that ducks under the voice
- Livelier voice: best natural voice picked automatically, voice picker for grown-ups, excited praise and
  streak lines (sometimes using the kid's name) shown in the character's speech bubble
- 10 more games, for 4–6 per subject: Math Racer, Number Line Hop, Fraction Pizza, Sentence Scramble,
  Missing Letter Monster, Word Search, Life Cycle Line-Up, Fact or Fib?, Tic-Tac-Toe Challenge, Treasure Map

**Graphics, sound & offline round:** done.
- 3D artwork: every picture is a Fluent 3D emoji image (Microsoft, MIT), so all tablets and phones show
  the same art instead of their own emoji font
- Illustrated scenery: a town with drifting clouds, hills and trees behind the hub, a meadow behind the
  games and a starry night at break time; a shaded house with a smoking chimney; a shaded character
- Recorded narrator: every prompt is spoken by a natural-sounding neural voice (Kokoro-82M, Apache-2.0),
  recorded ahead of time (about 7,300 clips). Prompts with numbers are stitched from recorded phrases and numbers in the
  right intonation. The tablet's own voice is still there as an option, and reads anything without a
  recording (like a kid's name)
- Music played by a small orchestra (FluidSynth with the MuseScore General soundfont, MIT): a bouncy
  town theme, a jazzy shop, a cozy house, a light game groove and a lullaby for break time, all seamless loops
- New sound effects made from real instrument samples (marimba, glockenspiel, harp, brass) and shaped noise
- Everything downloads the first time the app opens (about 45 MB) and works without internet after that.
  The first screen shows the progress; Grown-ups → Settings shows "Offline play: Ready ✓"
- The app asks the browser to protect its storage so saved progress isn't cleared when a tablet runs low on space

## Development

```bash
npm install
npm run dev        # local dev server (open the printed URL on a tablet on the same Wi-Fi)
npm test           # unit tests
npm run build      # production build into dist/
```

Making the art and audio (only needed when changing them; the results are committed):

```bash
# 3D pictures: copies every emoji the code uses into public/img/obj
npm i --no-save @lobehub/fluent-emoji-3d@1.1.0 && node tools/copy-obj.mjs node_modules/@lobehub/fluent-emoji-3d/assets

# Music and sound effects (needs fluidsynth, sox, ffmpeg and the MuseScore General soundfont)
pip install numpy scipy soundfile mido
python tools/music/compose.py      # public/audio/music + src/audio/music-manifest.json
python tools/sfx/make_sfx.py       # public/audio/sfx

# Narrator (needs sox, ffmpeg; Kokoro model files from the kokoro-onnx releases)
npm run vo:lines                   # lists every phrase the app says → tools/vo/lines.json
pip install kokoro-onnx soundfile numpy
python tools/make_vo.py --models <folder with kokoro-v1.0.onnx and voices-v1.0.bin>
```

After changing what a game says, run the last two steps again; `src/audio/voiceCoverage.test.ts` fails
if the recordings no longer cover the games. Only new lines are recorded, and they go into a new bundle
while the existing bundles stay unchanged, so tablets only download what's new.

Code layout:

| Path | What's there |
|---|---|
| `src/core/` | Pure game logic: skills, adaptive difficulty, economy, subjects, themes, round runner |
| `src/data/` | On-device storage (IndexedDB), app state and cloud sync |
| `src/shop/` | Item catalog, purchase rules and shop actions |
| `supabase/` | Database schema for cloud backup |
| `src/audio/` | Audio engine, music, sound effects, the recorded narrator (`voice.ts`, `phrases.ts`) and device-voice fallback (`speech.ts`) |
| `tools/` | Scripts that make the music, sound effects, narration and 3D pictures |
| `src/games/` | Mini-games. Each one plugs into `useRound`; `registry.tsx` lists them, `content/` holds word lists, stories and science facts |
| `src/screens/` | Profiles, new player, hub, subject menu, reward |
| `src/ui/` | Avatar, house, scenery, 3D pictures (`Obj.tsx`), shapes, confetti, wallet |
| `src/offline.ts` | Tracks the first-time download for offline play |
