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

## The two add-ons
Both are built, and part of the game. `CHAPTERS` in `story.js` lists them for the title, each with its own save. A session has the same rules everywhere; each add-on has one small rule file of its own.
- **The Quiet Room** (`quiet.js`): eleven weeks between the Low Water and the Carrows, four cases, no owner. Three clients trust you separately, and all three look for the same informer. What you hear can be sold once to another client, and every sale harms somebody. At the end you decide whom to tell. Five endings: *Paid*, *The wrong name*, *The quiet room*, *Empty*, *Hollow*. Tam, the clerk, is a new person, because the apprentice has to live until act three.
- **The Transcript** (`trial.js`): nine years later, a court reads your last finished base story, so it opens only after one. Up to six counts, the worst things you did. You are shown what happened and choose what to say; what can still be proved decides what it is worth. Five verdicts: *By your own words*, *The liar*, *Orders*, *Not proven*, *The witness*.

## Limits
Agreed and fixed: no real country, group, person or event; no sexual violence or humiliation; no methods, no amounts, no advice; cruelty never finds more truth; a warning first; pictures can be toned down.

## Where it stands (2 January 2027)
**Done:** the base game and both add-ons, in six languages. Unit tests, 100% coverage of the rules, mutation tests and the browser checks pass.
**Unchecked:** no person has played acts two and three or the add-ons, and no native speaker has read the translations. Bots have reached every ending.
**Next:** a person plays it whole.
