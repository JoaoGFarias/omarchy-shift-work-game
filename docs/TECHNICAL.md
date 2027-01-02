# How it is built

`npm run build` puts the parts named in `src/page.html` together into one `index.html`, without `import` lines and the word `export`. The page loads three.js from the folder above. All names share one scope, and the build fails if two parts use the same one.

## The parts

| File | What it does |
| --- | --- |
| `src/session.js` | One session: the seven ways, answers, checks, orders, and your own turn in the chair |
| `src/story.js` | People, cases, owners and acts as data, the story as a list of moves, the report, endings, saving, the record of a finished story |
| `src/quiet.js` | The Quiet Room: clients, trust, selling, who is told |
| `src/trial.js` | The Transcript: charges, proof, verdicts |
| `src/room.js` | The room in 3D, one look per owner |
| `src/people.js` | What everybody looks like, as data: body, face, hair, clothes, way of sitting |
| `src/closing.js` | The last picture of each ending, as data: light, door, chair, things, people, camera |
| `src/looks.js` | How people grow older, what tells two of them apart, and who is in a last picture |
| `src/prisoner.js` | Makes a figure of a look, and moves the person in the chair |
| `src/ending.js` | Draws the last pictures |
| `src/game.js` | The desk: input, cards, file, report, sound |
| `src/words.js` | Act one and what all acts share |
| `src/words-water.js`, `words-carrow.js`, `words-chair.js` | Acts two and three, and the last chapter |
| `src/words-quiet.js`, `words-trial.js` | The two chapters after the base game |
| `src/page.html` | The page and its styles |

`session.js`, `story.js`, `quiet.js`, `trial.js`, `people.js`, `closing.js` and `looks.js` draw nothing.

When a story ends it is saved at once. Then its last picture is shown, and `update` in `game.js` counts the seconds until the words come. The shared `lastMoment` is not used, because a story has no `endRound`.

## The shared frame

`src/shared/` holds what the Game Vibes games by this author have in common.

| File | What it does |
| --- | --- |
| `kit.js` | What can be tested without a page: picking the language, joining sentences, colour contrast, the log book, lowering sharpness on a slow computer, lines for a screen reader, the gamepad |
| `binds.js` | Changing keys and gamepad buttons |
| `base.js` | The 3D renderer and camera, theme colours, saves, language, keys, gamepad, pointer and sound |
| `aid.js` | Options, the controls screen, screen readers, and what happens when something breaks |
| `effects.js` | Glow, music and slow motion |
| `loop.js` | Screens, rounds and the loop: keys, then the game's steps, then the picture |
| `log.js`, `words.js` | The log, and the texts every game shares |

## State and saves

A story is a seed and a list of moves. Playing the moves again gives the same story. `move` in `story.js` applies one and `moves` lists what is possible now.

Saves are in the browser's storage under `omarchy-game:shift-work:`. `state` is written after every move, `state-quiet` and `state-transcript` for the other two chapters; a save that does not replay is thrown away. `stories` keeps a record of finished stories: what was said, how, whether it was true, what was signed. `pictures` holds the full or toned down choice. The shared frame keeps language, comfort, sound, keys and a log.

## Adding content

- **A case**: an entry in `CASES` and `PEOPLE` in `src/story.js`, listed in an act in `CHAPTERS`. Its words use keys made from the ids: `q_` question, `a_` answers 0 to 2, `c_` outcomes, `f_` paper, `b_` demand, `o_` first sight, `m_` memory. Whoever is new also needs a look in `src/people.js`; a test checks that at least four things tell them from everybody else.
- **A chapter**: another entry in `CHAPTERS`. `needs` names a chapter whose last finished story it reads. Every ending needs a picture in `src/closing.js`.

## Tests

- `npm test`: checks that `index.html` is up to date, then unit tests. `testlib/bots.js` plays the whole story in ten ways and reaches every ending. The tests check that patience finds more truth and cruelty does not.
- `npm run coverage`: 100% of lines, branches and functions of `session.js`, `story.js`, `quiet.js`, `trial.js`, `looks.js` and two shared files.
- `npm run mutation`: fails if a change to the rules goes unnoticed. Needs Node 24 or newer.
- `npm run browser`: plays in a headless browser. Needs `playwright-cli`.

## Known limits

- The translations were made by a machine and no native speaker has reviewed them.
- [PLAN.md](../PLAN.md) says what nobody has checked yet. Accessibility is in [ACCESSIBILITY-AUDIT.md](../ACCESSIBILITY-AUDIT.md).
