# Shift Work

A dark story game for adults, for Omarchy's Game Vibes. One building, three owners in ten years. You ask the questions there, whoever owns it. Three acts, twelve cases, and a last chapter with five endings. People you meet come back, and remember what you did. Two more chapters come with it: **The Quiet Room**, eleven weeks with three clients and something to sell, and **The Transcript**, where a court asks about the story you played. The design is in [PLAN.md](PLAN.md).

![The interrogation room](screenshot.png)

**Content warning.** Beatings, blood, injury, fear and death are shown, and people are harmed by lies. There is no sexual violence. The country, the organisations and the people are invented, and everyone is an adult. It is not a guide to anything: the choices are abstract, and hurting people here mostly gets you lies. The pictures can be toned down, before the start or in the options.

The [story](docs/STORY.md) and the [walkthrough](docs/WALKTHROUGH.md) give everything away. [TECHNICAL.md](docs/TECHNICAL.md) says how it is built.

## Install

```bash
omarchy games vibes install https://github.com/lantern-row-games/omarchy-shift-work-game.git
```

### Windows, Mac and other Linux

It can't be played on our website, although it would run in any browser: GitHub hosts the site, and its rules limit content that depicts violence. This game shows prisoners being beaten, so it is a download only. [More about that](https://lantern-row-games.github.io/shift-work/#why).

Download [shift-work.zip](https://github.com/lantern-row-games/omarchy-shift-work-game/releases/latest/download/shift-work.zip), unpack the whole folder, and open `index.html` in it with Chrome, Edge, Chromium or Firefox. It needs no internet connection. It has been tried in Chromium on Linux only.

## Playing
`← →` choose a way to ask, `↑ ↓` what to ask about, `Space` asks. `1`–`7` ask in one way at once. A threat, pain, ending a session and signing a report need a second press, and on a card with a choice nothing is chosen until you move to it. `C` holds the last answer against the file, `E` ends the session. `I` reads out where things stand, `Esc` pauses. Mouse and gamepad work too: A asks, X checks, Y ends, LB reads out. On the title, pause and options screens the stick or the cross goes from button to button, A presses and B goes back. The story is saved after every move. A story from the first version, which ended after act one, goes on into act two.

Six languages: English, Portuguese, Spanish, French, German and Simplified Chinese. The translations were made by a machine and no native speaker has reviewed them. Corrections are welcome.

What has been checked for accessibility, and what a person still has to check, is in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md).

Every key and every gamepad button can be changed, in the options (`O`) under Controls: two keys and one button for each action. If something else already had the key, the two swap. Button names follow the gamepad: PlayStation, Xbox, Nintendo, or numbers for any other. `Esc` always pauses.

## Working on it
Node 24 or newer, nothing to install. Edit `src/`, then `npm run build`; `index.html` is the result.

- `src/session.js`: the rules of one session. `src/story.js`: people, cases and acts as data, the story as a list of moves, the endings, saving, and the record of a finished story. `src/quiet.js` and `src/trial.js`: what is different in the two chapters after it.
- `src/room.js`, `src/prisoner.js`, `src/game.js`: the picture, the sound and the desk. `src/words*.js`: every word, one file for act one and what all acts share, and one each for acts two and three, the last chapter, and the two chapters after it.
- `npm test`, `npm run coverage`, `npm run browser` (needs `playwright-cli`). `testlib/bots.js` plays the whole story in ten ways and reaches every ending; the tests hold the game to its claim that patience finds more truth and cruelty does not.

It keeps your story and a log on your computer and sends nothing anywhere.

Help is welcome, also without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
