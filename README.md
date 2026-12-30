# Shift Work

A dark story game for adults, for Omarchy's Game Vibes. One building, three owners in ten years. You ask the questions there, whoever owns it. Act one, with four cases, can be played from start to end. The other acts are planned in [PLAN.md](PLAN.md).

**Content warning.** Beatings, blood, injury, fear and death are shown, and people are harmed by lies. There is no sexual violence. The country, the organisations and the people are invented, and everyone is an adult. It is not a guide to anything: the choices are abstract, and hurting people here mostly gets you lies. The pictures can be toned down, before the start or in the options.

## Playing
`← →` choose a way to ask, `↑ ↓` what to ask about, `Space` asks. `1`–`7` ask in one way at once. `C` holds the last answer against the file, `E` ends the session. `I` reads out where things stand, `Esc` pauses. Mouse and gamepad work too: A asks, X checks, Y ends, LB reads out. The story is saved after every move.

Six languages: English, Portuguese, Spanish, French, German and Simplified Chinese. The translations were made by a machine and no native speaker has reviewed them. Corrections are welcome.

## Working on it
Node 24 or newer, nothing to install. Edit `src/`, then `npm run build`; `index.html` is the result.

- `src/session.js`: the rules of one session. `src/story.js`: people, cases and chapters as data, the story as a list of moves, saving, and the record of a finished story.
- `src/room.js`, `src/prisoner.js`, `src/game.js`: the picture, the sound and the desk. `src/words.js`: every word.
- `npm test`, `npm run coverage`, `npm run browser` (needs `playwright-cli`). `testlib/bots.js` plays the act in ten ways; the tests hold the game to its claim that patience finds more truth and cruelty does not.

It keeps your story and a log on your computer and sends nothing anywhere.

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
