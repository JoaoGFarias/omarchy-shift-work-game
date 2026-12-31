# Accessibility audit: Shift Work

**Warning: this game shows explicit violence.** You play someone who interrogates prisoners. It has beatings, blood, injury, fear and death. There is no sexual violence, and everyone in it is an invented adult. You do not have to take this job; you can also stop at any moment with **Esc**.

**To tone the pictures down:** on the first card ("Before you start") choose **Toned down** before pressing "I am an adult. Begin.", or at any time press **O** (title or pause) and set **Pictures** to **Toned down**. Then there is no blood or bruising, and the light goes out during a beating. The **words still describe the violence**, and the sounds of blows stay (**M** mutes). Choosing only Wait, Kindness or Promise, and "Refuse" when the telephone rings, keeps blows rare.

Work through the steps, tick the list at the end, and write what you find into this file.

## The game

A story in one room, told in text with a 3D picture. There are three acts with four prisoners each, and a last chapter in which you are questioned yourself. For each you must find out two or three things within a limited number of turns. There are seven ways to ask: Wait, Kindness, Promise, Trick, Pressure, Threat, Pain. You can compare an answer with the papers in the file. Then you sign a report, and read what came of it. After each act you decide what happens to your files. The third act has no paper: the report becomes what you tell the owner, and the file what you remember. Nothing is timed.

## Install and start

You already have the game in Game Vibes. Start it from the app launcher (Game Vibes) or with `omarchy games vibes launch shift-work`. It saves after every move; the title then offers "Go on where you stopped" or "Start a new story".

- **Options:** press **O** on the title or pause screen. **Language**, **Movement** (As the system says, Less, Full), **Glow** (On, Off; dark themes only), **Sound**, **Pictures** (Full, Toned down), **Log**. **Esc** goes back. Changing the language reloads the game.
- **Log:** Options, then **Log**, then **Show** or **Save as a file** (saves `shift-work-log.txt`, normally in Downloads). It lists your moves.
- If a letter key opens something belonging to Game Vibes itself, the keyboard is not inside the game. Note it, then click once in the game.

| Key | Does |
| --- | --- |
| Space / Enter | Ask in the chosen way (Threat and Pain: press twice); on a card, press the focused button or scroll on. Where a card has several buttons, nothing is chosen until you move to one |
| ← → | Choose a way to ask |
| ↑ ↓ | Choose what to ask about; on a card, move between buttons |
| 1 to 7 | Ask in that way at once; 6 (Threat) and 7 (Pain) need a second press |
| C | Hold the last answer against the file (uses a turn) |
| E | End the session (press twice) |
| I | Read out where things stand |
| N (title) | Start a new story |
| Esc / P | Pause |
| M, ?, Q | Sound; help; back to Game Vibes while paused |

Gamepad (Xbox names): stick or cross = arrows, A = ask or press, X = check, Y = end the session (twice), left bumper = read out, Back/Select = help, Start = pause. On the title, pause and options screens the stick or cross goes from button to button, A presses and B goes back.

## What to test with

- **Screen reader:** Orca. Install with `omarchy pkg add orca`. Close all Chromium windows, then `chromium --force-renderer-accessibility --app="$(omarchy games vibes launch --url shift-work)"` and run `orca`. **Orca+A** (Orca key: Insert, or Caps Lock in the laptop layout) switches browse and focus mode. The number keys belong to the game: use focus mode.
- **Keyboard only.**
- **A physical gamepad.** Write down its model.
- **200% zoom:** Ctrl and +.
- **Reduced motion:** Options, Movement, Less; also "As the system says" with Chromium started with `--force-prefers-reduced-motion`.
- **Themes:** dark (`omarchy theme set "Tokyo Night"`), light (`"Catppuccin Latte"`), near-monochrome (`"Vantablack"`, `"White"`). Close and reopen the game after each change. Set your own theme back afterwards.

## Steps

**1. Screen reader: title and warning**
- **Do:** With no saved story, open with Orca and listen. Tab through. Press Space.
- **Expect:** The title and goal can be read. The content warning is read **when its card opens**, before anything else happens, including how to tone pictures down. "Toned down" and "Full" say which is pressed. Note carefully what is spoken on the title and what on the card.
- **Recently fixed, please check:** the warning is spoken when its card opens, and not on the title.

**2. Screen reader: the demand and the first prisoner**
- **Do:** Choose "I am an adult. Begin.", read the card, choose "Have the prisoner brought in".
- **Expect:** Director Pell's demand, what you must find out, and your 8 turns are spoken. In the room you hear how Ilen Marsh looks, "8 turns left", and Fear, Trust and Strength in words.

**3. Screen reader: asking and checking**
- **Do:** Choose ← → a way and listen. Press Space with Wait, then ↑ ↓ to the other question, try Kindness, then C. Press I.
- **Expect:** The chosen way and what it means are spoken. After asking: what you did, the reply, the answer if any, turns left and the prisoner's state. Each question button says the question, the last answer and how it was got. C speaks "A paper in the file agrees", "says otherwise" or "has nothing". I speaks everything that matters.

**4. Screen reader: report and what came of it**
- **Do:** Press E, listen, wait a moment and press E again. Choose a line for each question, then "Sign it", twice.
- **Expect:** After the first press you hear "End the session: press again to do it", and the same for "Sign it". "THE REPORT" is announced; under each question its choices, including "Not known", say which is chosen. "WHAT CAME OF IT" is read in full.

**5. Keyboard only: act one**
- **Do:** Without the mouse, play all four cases of act one to "END OF ACT ONE", then press the button at the end of that card and open the first case of act two. Pause once and leave with Q; return and "Go on where you stopped".
- **Expect:** Everything works; focus is always visible; long cards scroll with ↑ ↓ or Space; the story is where you left it.

**6. Keyboard only: acting by accident**
- **Do:** In a session, press 7 once, then twice quickly, then hold it down. Do the same with 6, with E, and with Space on Pain. When the telephone rings (third case, after 4 turns), press Space several times and hold it. Try "Sign it" once.
- **Expect:** No violent or irreversible act happens without you meaning it. Threat, Pain, E and "Sign it" ask for a second press, about half a second or more after the first; anything else in between cancels it. On the telephone card nothing is chosen until you move to a button with ↑ ↓ or Tab.
- **Recently fixed, please check:** all of this. Say also whether the request for a second press is noticed, and whether half a second suits someone who presses slowly or with a tremor.

**7. Gamepad only**
- **Do:** Play one case with the gamepad alone, from the title. Then try to open **Options**, change **Pictures**, start a new story over a saved one, and leave the game.
- **Expect:** All of it works. Pain, Threat, Y and "Sign it" need a second press here too.
- **Recently added, please check:** the gamepad also opens and uses Options, starts a new story over a saved one, and leaves. No physical gamepad has been tried.

**8. Contrast**
- **Do:** In each theme check title, warning card, the file panel (answers, small "after: ..." marks), the talk panel, the way buttons, turns left when red, report and end.
- **Expect:** Text 4.5:1 (large 3:1); borders and marks that show what is chosen 3:1. In the toned down and full pictures, the prisoner can be made out.

**9. Information by colour alone**
- **Do:** Play in Vantablack and White.
- **Expect:** The chosen question and way are told by outline or thickness, not colour alone; "contradicted" and few turns left are words; true and false in the final list are words.

**10. Flashing, shake and motion**
- **Do:** Movement Full, Pictures Full: use Pain once or twice (only if you are willing). Repeat with Pictures Toned down, and with Movement Less.
- **Expect:** Nothing flashes more than three times a second. Toned down, the lamp goes dark and comes back once per beating: say whether that change is abrupt or unpleasant, above all with Movement Less. Less: no shake, no swaying lamp, no lean of the camera. Note what still moves.

**11. Sound-only cues and time**
- **Do:** Mute with M and play a case.
- **Expect:** Nothing needed is only heard (the telephone, blows, breathing all show in words or picture). Nothing is timed. Note any wait that stops you (about 1.5 seconds after each question).

**12. 200% zoom and small windows**
- **Do:** At 200% zoom, and in a window about 640 × 360, go through title, warning, room, report, end, pause, help and options.
- **Expect:** Nothing cut off, overlapped or off screen; the file and talk panels scroll and every button can be reached with the keyboard; the chosen question and way stay in view.
- **Recently fixed, please check:** in a 640 × 360 window the title and pause screens fit, help and options scroll, and the telephone, report and result cards stand beside the prisoner instead of over the face, and in the room the words stand on the right and the prisoner on the left.

**13. Languages**
- **Do:** In Options choose English, Português, Español, Français, Deutsch and 简体中文 in turn; check warning, a session, the report and end. Also "Automatic" with Chinese: `LANG=zh_CN.UTF-8 LANGUAGE=zh_CN chromium --lang=zh-CN --app="$(omarchy games vibes launch --url shift-work)"`.
- **Expect:** No English left, no `{ }`, `undefined` or `NaN`, correct singular and plural ("1 turn left"), nothing cut off, Chinese characters not boxes, Orca in a fitting voice. A native speaker should judge the writing: here the words are the game.

**14. The other rooms and the last chapter**
- **Do:** Play on to the end, with the screen reader if you can (twelve cases; two to three sittings). In act two look at the bench and candles, in act three at the carpet and picture. In the last chapter, "THE CHAIR", choose your answers with ↑ ↓ and Space.
- **Expect:** The first page of each new act says who owns the building now. In the third act "WHAT YOU KNOW" stands where the file was. In the chair, the question, how you are asked, and your state (fear, trust, strength) are spoken each time; replies you can no longer give are shown, say so in words, and are skipped by ↑ ↓; every reply but "Say nothing" needs a second press. The last page reads its opening aloud and can be scrolled to the end by keyboard.
- **Please judge:** whether a screen reader user learns that some replies are gone, since they are disabled buttons.

## Checklist

- [ ] 1. Title and warning with screen reader
- [ ] 2. Demand and first prisoner
- [ ] 3. Asking and checking
- [ ] 4. Report and what came of it
- [ ] 5. Act one, keyboard only
- [ ] 6. No action by accident
- [ ] 7. Gamepad only
- [ ] 8. Contrast in all themes
- [ ] 9. No information by colour alone
- [ ] 10. Flashing, shake and motion
- [ ] 11. No sound-only cues, no time limits
- [ ] 12. 200% zoom and small windows
- [ ] 13. All six languages
- [ ] 14. Acts two and three, and the chair

## What is already covered, and what is not

**Automated checks** (`npm test`, `npm run browser`): the rules of a session, the story and saving have unit tests, and computer "players" check that cruelty finds no more truth than patience; every language has every text. A headless browser plays by keyboard and by a pretend gamepad as far as the first report, resumes, plays the whole story to its last page, plays it again in six languages checking fit, checks that the warning is announced on its card, that Threat, Pain, ending and signing need a second press by key, mouse and gamepad, that held or repeated keys choose nothing on the telephone card, that a pretend gamepad reaches every button, checks focus on title and pause, that Movement Less takes effect, that Pictures is saved, and that the log holds no file paths.

**Never tested by a person:** no real screen reader, no physical gamepad, no measurement of contrast or flashing, no native-speaker review (translations were made by a machine).

**Known gaps:**
- The picture of the prisoner is not described; their state is given in three words.
- On the telephone card and the card about the files at the end of an act, one press on a button you have moved to (or one click) is enough.
- Pressure asks at once, like the gentle ways.
- In the last chapter, replies that are no longer possible are disabled buttons: the arrow keys skip them, and nothing says how many there are.

## How to report a finding

Write each finding at the end of this file, under "## Findings":

- **Step:** number from above
- **Steps to reproduce:** what you did, starting from opening the game
- **Expected:**
- **Actual:** (name of a screenshot or short recording if it helps)
- **Severity:** *blocker*: someone using that method or setting cannot start, play or finish the game, or flashing could harm someone, or violent pictures show after they were turned down. *major*: they can play, but miss information needed to play well, or do something by accident, or need help. *minor*: awkward or cosmetic.
- **Setup:** theme, language, zoom, Orca or gamepad model, pictures full or toned down
- **Log:** Options, Log, Save as a file, and keep it with this file. Read it first; it should hold no personal details.

## Findings
