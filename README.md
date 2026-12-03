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
- Shop: 81 items across 6 themes plus basics, daily deal, "save up for this" goals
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
- Seasonal shop items (fall, Halloween, winter, Valentine's, spring, summer) and explorer decor
  bought with Compass Shards

**Polish round:** done.
- Upbeat generated music with drums and bass, a song per screen, game music that ducks under the voice
- Livelier voice: best natural voice picked automatically, voice picker for grown-ups, excited praise and
  streak lines (sometimes using the kid's name) shown in the character's speech bubble
- 10 more games, for 4–6 per subject: Math Racer, Number Line Hop, Fraction Pizza, Sentence Scramble,
  Missing Letter Monster, Word Search, Life Cycle Line-Up, Fact or Fib?, Tic-Tac-Toe Challenge, Treasure Map

**Space Chase 🚀 (story adventure):** done.
- A story adventure through the solar system, opened from the 🚀 Space Chase sign on the hub.
  Captain *(the kid's name)* and Cosmo the robot chase a bubbly alien ship that dropped a singing seashell.
  They nearly fall into the Sun, chase it back out past every planet, lose it at Jupiter, fly all the
  way to Pluto, then work out that the wet, salty shell came from Europa's hidden ocean, where they meet
  the Bloops: Zib the pilot and Pip, the little brother who lost his shell.
- 12 animated story chapters (one before every mission, plus the ending), read aloud with a typewriter
  dialog box, tap to go on, skip any time
- 11 missions, each a different game shaped by its world:
  Earth *Blast Off!* (climb through the sky layers), Sun *Solar Escape* (thrust against gravity, dodge
  flares), Mercury *Twilight Drive* (stay between the scorching day side and the freezing night side),
  Venus *Cloud Radar* (ping through the clouds, hot/cold hints), Mars *Rover Rock Hunt* (dust devils and
  dust storms), Jupiter *Storm Crossing* (hop across the bands, avoid the Great Red Spot), Saturn
  *Ring Runner* (race on the rings), Uranus *Ice Slide* (sliding-ice puzzles that roll sideways like
  Uranus), Neptune *Diamond Rain* (catch diamonds in the fastest winds), Pluto *Photo Flyby* (snap photos
  like New Horizons), Europa *Deep Dive* (drill the ice shell, then steer a submarine to the glowing city)
- Learning: briefing facts before each mission, spoken facts while playing, a planet card with real
  numbers (US units first, metric too) and a size-vs-Earth picture, a bonus quiz question for younger and
  older kids, and a real-science note at the end (Europa Clipper)
- Never-fail games with 1–3 stars and three difficulty tiers from the kid's science grade
- Each mission counts as a science round (XP, streak, quests, daily time limit) and pays 🍃 leaves; the
  first clear of each planet gives a prize for the house or closet (space suit, helmet, Saturn lamp…,
  and Pip the Bloop as a pet), plus 3 new badges
- Loaded on demand, so the rest of the app stays as fast as before

## Development

```bash
npm install
npm run dev        # local dev server (open the printed URL on a tablet on the same Wi-Fi)
npm test           # unit tests
npm run build      # production build into dist/
```

Code layout:

| Path | What's there |
|---|---|
| `src/core/` | Pure game logic: skills, adaptive difficulty, economy, subjects, themes, round runner |
| `src/data/` | On-device storage (IndexedDB), app state and cloud sync |
| `src/shop/` | Item catalog, purchase rules and shop actions |
| `supabase/` | Database schema for cloud backup |
| `src/audio/` | Text-to-speech and synthesized sound effects |
| `src/games/` | Mini-games. Each one plugs into `useRound`; `registry.tsx` lists them, `content/` holds word lists, stories and science facts |
| `src/screens/` | Profiles, new player, hub, subject menu, reward |
| `src/ui/` | Avatar, house, shapes, confetti, wallet |
| `src/space/` | Space Chase: `levels.ts` (missions, facts, planet cards, quizzes), `story.ts` (chapters), `games/` (one game per world), `engine/` (game loop, HUD, countdown), `art/` (planets, rocket, Cosmo, Bloops), `screens/` (map, story player, briefing, report, cards, finale) |

In development, `?space=mars` opens a Space Chase mission straight away (also `?space=story-3`,
`?space=brief-mars`, `map`, `cards`, `finale`), and pressing W during a mission wins it.
