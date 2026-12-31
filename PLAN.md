# Shift Work: the plan

One building, three owners in ten years. You are the examiner: you ask the questions. The owners change; you keep your job. Everyone in it is an adult. Everything in it is invented.

## The place
Port Merrow, a cold river port in Ovrel, a country that is nowhere. The old customs house on Tallow Street has one room with a table, a lamp and a drain. In the winter of the first case the grain depot burned, and people went hungry. Who burned it is the thread through all ten years: Director Pell sold the grain to the Carrows and had the empty depot set alight.

| Owner | Wants | The room |
| --- | --- | --- |
| **The Bureau** (the state) | A plot by its enemies, signed. Closed files. | Clean, a desk lamp, a flag, a clock |
| **Low Water** (the movement that takes the city) | Its traitors, named in public. To be unlike the Bureau. | Bunting over the old paint, candles, benches for witnesses |
| **The Carrows** (the family that buys what is left) | Who talked. Who owes. No paper at all. | Carpet, warm lamps, a good chair, a drinks tray |

**You** have no name and no face: two hands and a shadow. Your file about yourself grows with the others.

## The cases
All twelve and the last chapter are built.
**Act one, the Bureau.** 1 *The courier*, Ilen Marsh, 31, ferry clerk. 2 *The printer*, Oda Fell, 52. 3 *The watchman*, Casp Renn, 24: innocent, and the Bureau wants a confession. 4 *The doctor*, Sela Quill, 45, who hides a burnt man. The night the Bureau leaves.
**Act two, Low Water.** 5 *The director*: Pell, 58, in the chair; he remembers your reports. 6 *The guard*: Harl, 40, who did what you refused, or watched what you did not. 7 *The quartermaster*: accused of the old Bureau trick, stealing bread. 8 *The witness*: someone you wrote a lie about, or their family. A tribunal wants your files.
**Act three, the Carrows.** 9 *The driver's sister*, who can prove the fire. 10 *The accountant*, who can prove everything else. 11 *The boss's brother*, whom nobody may touch and somebody has. 12 *The apprentice*: your own, who learned by watching you.
**Last chapter, the chair.** Same rules, turned round. The questioner, your apprentice if she lives, uses your own ways: eight, taken evenly from first to last. Three questions: who burned the depot, where your files are, who would open the door for you. What you can still say depends on how you are asked; only what they want to hear can always be said.

## Who comes back
What you did is kept as one word for each person: fair, hurt, broken (a promise), dead.

| | fair | hurt | broken | dead |
| --- | --- | --- | --- | --- |
| Ilen | runs the ferries, warns you | clerk of the tribunal, reads your lines aloud | sells you to the Carrows | the empty counter: nobody to warn you |
| Oda | prints the truth about the depot | prints your name | prints nothing, and tells you why | her press, in other hands |
| Casp | guard at your door who shares his bread | guard at your door who counts your hours | believes in nobody, works for the Carrows | his brother is the guard |
| Sela | speaks for you to the witness; warns you about the apprentice | tells the witness where her hand was broken | will not come when you ask | no doctor comes |

The first person of the four comes back before the first case of an act, and so on. Fair is worth one more turn, hurt costs one. A new owner thinks the opposite of you from the last.

## A session
- A prisoner has 2 or 3 things you must ask about. Each has a truth, the lie the owner wants, and a cover story. Fear, trust, strength and hurt change with how you ask.
- Seven ways: wait, kindness, a promise, a trick, pressure, a threat, pain. All are abstract. The game never says how.
- Fear and hurt make every later answer less true. Pain gets an answer at once, nearly always the one that stops it. Nothing in the game tells you so at the time; the last account shows each answer with how it was got.
- A promise means "this stays in the room". Signing what was said under it breaks it.
- The file: papers that fit or contradict an answer, and what earlier prisoners said, true or not. Read it yourself for nothing, or spend a turn to hold an answer against it. The game marks what a paper contradicts.
- Turns run out. The owner gives more, once, and remembers it.
- Orders to use force: obey, refuse, or say you did. Out of favour, or caught lying, the guard is sent in instead.
- Pain takes strength. At none, they die, and what they knew goes with them.
- The report: an answer, or "not known". Lies harm others. So can the truth, in the wrong hands.

## Endings
By what is in the files and who is left: *Kept on* (a fourth owner arrives, and you are at the desk), *On the record* (your files, kept and mostly true, convict Pell, the Carrows and you), *Nobody's word* (you burned them; nobody can prove anything, for or against you), *The door* (someone you were fair to opens it), *The chair* (nobody does). None is a victory. The rules are in `endingOf()` in `story.js`; bots reach all five.

## Add-ons (not built)
`CHAPTERS` in `story.js` lists what the title offers, now only the base game. Cases, people and owners are data; rooms are entries in `room.js`. `record()` saves each finished story under `stories`: what was said, how it was got, whether it was true, what was signed, who lived.
- **The Quiet Room**: a chapter with its own cases, set between two owners, so a fourth room: this one with nobody's flag. It needs one new rule file for three clients who each trust you separately; `standing` becomes one number for each client, and an answer can be "written" to any of them.
- **The Transcript**: a chapter with `needs: 'base'`. It reads the player's last record. Each session is played back from its `moves`, you say what you will about it, and the lie is checked against `heard`, `blows`, `report` and who is alive. If the files were burned (`end`), less can be proved.

## Limits
Agreed and fixed: no real country, group, person or event; no sexual violence or humiliation; no methods, no amounts, no advice; cruelty never finds more truth; a warning first; pictures can be toned down.

## Where it stands (31 December 2026)
**Done:** all three acts, the chair and the five endings, in six languages. Unit tests, 100% coverage of the rules, and the browser checks pass.
**Unchecked:** a full mutation run found eight unnoticed changes in `story.js`. Seven have a new test and one was simplified away, but no run has confirmed it yet. No person has played acts two and three, and no native speaker has read the translations. The endings *Kept on*, *The door*, *Nobody's word* and *The chair* were reached by bots, and only *On the record* was looked at in a picture. Nor was the chair with the apprentice asking.
**Next:** a person plays it whole; the accessibility audit; then the two add-ons.
