// Shift Work: owners, people, cases and chapters as data, and the story as a chain of moves. The words are in words.js, under
// keys made from the ids here: q_<case>_<question>, a_..._<answer>, c_... (what came of signing it), f_... (the paper in the file).
// A story is its seed and its moves. Playing them again gives the same story, so that is all a saved game holds.
// build.mjs puts this file into index.html without the word `export`.
import {
  WAY_NAMES,
  answerOrder,
  ask,
  canCheck,
  check,
  latest,
  moreTime,
  newSession,
  ordered,
  canSay,
  myWays,
  newChair,
  say_,
} from './session.js';
import { QUIET_CASES, QUIET_PEOPLE, clientOf, newTrust, offers, sell, settle, tell_, tellings } from './quiet.js';
import { newTrial, trialMove, trialMoves } from './trial.js';

// The chapters on the title screen, each with its own cases and rooms. `needs`: a chapter whose finished story it reads.
// `trades`: three clients instead of one owner, and what is heard can be sold (quiet.js). `court`: no cases, a trial (trial.js).
// An act is one owner: their cases, and what can be done with the files the night they leave.
export const CHAPTERS = [
  {
    id: 'base',
    acts: [
      { owner: 'bureau', cases: ['courier', 'printer', 'watchman', 'doctor'], ends: ['burn', 'keep'] },
      { owner: 'water', cases: ['director', 'guard', 'quartermaster', 'witness'], ends: ['give', 'burn', 'keep'] },
      { owner: 'carrow', cases: ['sister', 'accountant', 'brother', 'apprentice'], ends: ['burn', 'keep'] },
    ],
  },
  { id: 'quiet', trades: true, acts: [{ owner: 'quiet', cases: ['porter', 'exchange', 'bridge', 'assistant'], ends: [] }] },
  { id: 'transcript', needs: 'base', court: true, acts: [] },
];
export const OWNERS = ['bureau', 'water', 'carrow'];
// hurt: what somebody did before you. nerves: how fast fear rises. frail: how much more each blow takes. keen: how likely they see through a trick.
export const PEOPLE = {
  ilen: { age: 31, fear: 45, trust: 15, strength: 80, nerves: 1.3, frail: 1, keen: 0.15 },
  oda: { age: 52, fear: 20, trust: 5, strength: 70, nerves: 0.7, frail: 1.7, keen: 0.6 },
  casp: { age: 24, fear: 55, trust: 25, strength: 90, nerves: 1.2, frail: 1, keen: 0.05 },
  sela: { age: 45, fear: 25, trust: 10, strength: 75, nerves: 0.8, frail: 1.1, keen: 0.5 },
  pell: { age: 58, fear: 30, trust: 5, strength: 65, nerves: 1.1, frail: 1.3, keen: 0.8 },
  harl: { age: 40, fear: 35, trust: 5, strength: 95, nerves: 0.9, frail: 0.8, keen: 0.3 },
  bram: { age: 37, fear: 50, trust: 25, strength: 80, nerves: 1.2, frail: 1.1, keen: 0.25 },
  teya: { age: 47, fear: 25, trust: 0, strength: 72, nerves: 0.9, frail: 1.2, keen: 0.45 },
  nell: { age: 34, fear: 30, trust: 10, strength: 82, nerves: 1, frail: 1, keen: 0.45 },
  anselm: { age: 51, fear: 55, trust: 15, strength: 62, nerves: 1.4, frail: 1.4, keen: 0.35 },
  jory: { age: 45, fear: 35, trust: 20, strength: 60, hurt: 12, nerves: 0.8, frail: 1.2, keen: 0.3 },
  wyn: { age: 22, fear: 40, trust: 35, strength: 88, nerves: 1.1, frail: 1, keen: 0.85 },
  ...QUIET_PEOPLE,
};

// asks: answer 0 is the truth, 1 what the owner wants, 2 the cover story. proof: a paper that fits or contradicts answers.
// echo: an earlier question whose answers mean the same. hit: how many people are harmed if that answer is signed.
// dooms: the answer that costs the prisoner's own life. order: after how many turns the owner rings. back: who from an earlier act
// comes back here; being fair to them once is worth a turn now, and having hurt them costs one.
// spare: the owner wants nobody to touch this one, until the owner rings.
export const CASES = {
  courier: {
    id: 'courier',
    who: 'ilen',
    owner: 'bureau',
    turns: 8,
    asks: [
      { id: 'from', proof: { against: [2] }, hit: [0, 1, 11] },
      { id: 'to', proof: { fits: [0] }, hit: [0, 9, 0] },
    ],
  },
  printer: {
    id: 'printer',
    who: 'oda',
    owner: 'bureau',
    turns: 9,
    asks: [
      { id: 'wrote', proof: { fits: [0] }, hit: [0, 1, 0] },
      { id: 'press', proof: { against: [2] }, hit: [0, 1, 0] },
      { id: 'carts', proof: { against: [2] }, hit: [0, 14, 0] },
    ],
  },
  watchman: {
    id: 'watchman',
    who: 'casp',
    owner: 'bureau',
    turns: 9,
    order: 4,
    asks: [
      { id: 'fire', proof: { against: [1, 2] }, hit: [0, 1, 0], dooms: 1 },
      { id: 'gate', proof: { against: [2] }, echo: { id: 'courier', q: 0 }, hit: [0, 4, 0] },
      { id: 'store', proof: { against: [1] }, echo: { id: 'printer', q: 2 }, hit: [0, 0, 0] },
    ],
  },
  doctor: {
    id: 'doctor',
    who: 'sela',
    owner: 'bureau',
    turns: 10,
    order: 3,
    asks: [
      { id: 'treated', proof: { fits: [0], against: [2] }, hit: [0, 3, 0] },
      { id: 'where', proof: { fits: [0], against: [2] }, hit: [1, 6, 0] },
      { id: 'sent', echo: { id: 'watchman', q: 1 }, hit: [0, 0, 0] },
    ],
  },
  director: {
    id: 'director',
    who: 'pell',
    owner: 'water',
    turns: 9,
    back: 'ilen',
    asks: [
      { id: 'fire', proof: { fits: [0], against: [2] }, hit: [0, 23, 0] },
      { id: 'grain', proof: { against: [2] }, hit: [0, 6, 0] },
      { id: 'lines', proof: { fits: [0] }, hit: [0, 0, 0] },
    ],
  },
  guard: {
    id: 'guard',
    who: 'harl',
    owner: 'water',
    turns: 9,
    back: 'casp',
    asks: [
      { id: 'many', proof: { fits: [0], against: [2] }, hit: [0, 2, 0] },
      { id: 'word', proof: { fits: [0], against: [1] }, hit: [0, 1, 0], dooms: 1 },
      { id: 'tin', proof: { against: [2] }, hit: [0, 1, 0] },
    ],
  },
  quartermaster: {
    id: 'quartermaster',
    who: 'bram',
    owner: 'water',
    turns: 9,
    order: 4,
    back: 'oda',
    asks: [
      { id: 'bread', proof: { against: [1, 2] }, hit: [0, 1, 0], dooms: 1 },
      { id: 'knew', proof: { against: [2] }, hit: [0, 5, 0] },
      { id: 'flour', echo: { id: 'director', q: 1 }, hit: [0, 12, 0] },
    ],
  },
  witness: {
    id: 'witness',
    who: 'teya',
    owner: 'water',
    turns: 10,
    order: 3,
    back: 'sela',
    asks: [
      { id: 'saw', proof: { fits: [0], against: [1] }, hit: [2, 3, 0] },
      { id: 'told', proof: { against: [1] }, hit: [0, 1, 0], dooms: 1 },
      { id: 'wants', proof: { fits: [0] }, hit: [0, 0, 0] },
    ],
  },
  sister: {
    id: 'sister',
    who: 'nell',
    owner: 'carrow',
    turns: 9,
    back: 'ilen',
    asks: [
      { id: 'fire', echo: { id: 'director', q: 0 }, hit: [0, 0, 0] },
      { id: 'has', proof: { fits: [0], against: [1] }, hit: [1, 0, 0] },
      { id: 'heard', proof: { fits: [0], against: [2] }, hit: [0, 2, 0] },
    ],
  },
  accountant: {
    id: 'accountant',
    who: 'anselm',
    owner: 'carrow',
    turns: 9,
    order: 4,
    back: 'oda',
    asks: [
      { id: 'grain', echo: { id: 'director', q: 1 }, hit: [0, 0, 0] },
      { id: 'copy', proof: { against: [2] }, hit: [0, 1, 0] },
      { id: 'paid', proof: { fits: [0] }, hit: [0, 1, 0] },
    ],
  },
  brother: {
    id: 'brother',
    who: 'jory',
    owner: 'carrow',
    turns: 9,
    order: 4,
    spare: true,
    back: 'casp',
    asks: [
      { id: 'who', proof: { fits: [0], against: [2] }, hit: [0, 4, 0] },
      { id: 'money', proof: { against: [1] }, hit: [3, 0, 0] },
      { id: 'next', proof: { fits: [0], against: [2] }, hit: [0, 1, 0], dooms: 1 },
    ],
  },
  apprentice: {
    id: 'apprentice',
    who: 'wyn',
    owner: 'carrow',
    turns: 9,
    order: 4,
    back: 'sela',
    asks: [
      { id: 'warned', proof: { fits: [0], against: [2] }, hit: [1, 0, 0], dooms: 0 },
      { id: 'learned', proof: { fits: [0], against: [1] }, hit: [0, 3, 0] },
      { id: 'helped', proof: { against: [2] }, hit: [1, 5, 0] },
    ],
  },
  ...QUIET_CASES,
};

export const chapterOf = tale => CHAPTERS.find(c => c.id === tale.chapter);
const casesOf = tale => chapterOf(tale).acts.flatMap(a => a.cases);
export const caseOf = tale => CASES[casesOf(tale)[tale.at]];
export const personOf = tale => PEOPLE[caseOf(tale).who];
export const actOf = tale => chapterOf(tale).acts.findIndex(a => a.cases.includes(caseOf(tale).id));
export const actNow = tale => chapterOf(tale).acts[actOf(tale)];
export const actFiles = (tale, act = actOf(tale)) => tale.files.filter(file => chapterOf(tale).acts[act].cases.includes(file.id));
// What someone you met before thinks of you: fair, hurt, broken or dead. And how many turns a case has because of that.
export const memoryOf = (tale, who) => tale.files.find(file => file.who === who)?.memory;
export const turnsOf = tale => caseOf(tale).turns + ({ fair: 1, hurt: -1 }[memoryOf(tale, caseOf(tale).back)] ?? 0);
// You hurt someone the owner had told you to spare, and not because the owner rang.
export const disobeyed = (def, session) => !!def.spare && session.blows > 0 && session.order !== 'obey';
// Whether anyone was harmed by something untrue that you signed.
export const lied = tale => tale.files.some(file => file.report.some((a, question) => a > 0 && CASES[file.id].asks[question].hit[a] > 0));

// phase: brief (the demand), room (the session), report (what to sign), after (what came of it), night (what to do with the files), dawn (the next owner), chair (you are asked), end.
// In The Quiet Room also trade (what to sell, and to whom) and tell (who the Wren is). The phases of The Transcript are in trial.js.
// past: the record of the finished story that a later chapter reads.
export const newTale = (seed, chapter = 'base', past = null) => ({
  chapter,
  seed,
  luck: seed,
  moves: [],
  at: 0,
  phase: 'brief',
  session: null,
  report: [],
  standing: 0,
  files: [],
  ends: [],
  chair: null,
  end: null,
  ...(chapter === 'quiet' && { trust: newTrust(), news: [], hirer: 'carrow' }),
  ...(chapter === 'transcript' && { past, trial: newTrial(past), phase: 'open' }),
});

function roll(tale) {
  tale.luck = (tale.luck + 0x6d2b79f5) >>> 0;
  let v = Math.imul(tale.luck ^ (tale.luck >>> 15), tale.luck | 1);
  v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

// What an earlier prisoner said about something, as it stands in the file.
export const earlier =
  tale =>
  ({ id, q }) => {
    const found = tale.files.find(file => file.id === id);
    return found ? (found.heard.findLast(entry => entry.q === q) ?? null) : null;
  };

// Every move that is possible now. A move is a short text, so that a story can be saved as a list of them.
export function moves(tale) {
  if (tale.trial) return trialMoves(tale);
  const session = tale.session;
  if (['brief', 'after', 'dawn'].includes(tale.phase)) return ['go'];
  if (tale.phase === 'night') return actNow(tale).ends;
  if (tale.phase === 'chair') {
    const can = canSay(tale.chair);
    return ['0', '1', '2', '-'].filter(k => can[k]).map(k => `say:${k}`);
  }
  if (tale.phase === 'end') return [];
  if (tale.phase === 'trade') return [...offers(tale.files.at(-1), caseOf(tale)), 'go'];
  if (tale.phase === 'tell') return tellings(tale);
  if (tale.phase === 'report')
    return [
      ...caseOf(tale).asks.flatMap((_, question) =>
        [...new Set(session.heard.filter(h => h.q === question).map(h => h.answer))]
          .map(a => `write:${question}:${a}`)
          .concat(`write:${question}:-`),
      ),
      'sign',
    ];
  if (session.died) return ['close'];
  if (ordered(session, caseOf(tale))) return ['order:obey', 'order:refuse', 'order:stall'];
  if (session.turns === 0) return session.late ? ['close'] : ['more', 'close'];
  return [
    ...caseOf(tale).asks.flatMap((_, question) => [
      ...WAY_NAMES.map(way => `ask:${question}:${way}`),
      ...(canCheck(session, question) ? [`check:${question}`] : []),
    ]),
    'close',
  ];
}

export function move(tale, text) {
  if (!moves(tale).includes(text)) throw Error(`not possible now: ${text}`);
  tale.moves.push(text);
  if (tale.trial) return trialMove(tale, text);
  const [what, a, b] = text.split(':');
  const question = Number(a);
  const def = caseOf(tale);
  const session = tale.session;
  const luck = () => roll(tale);
  if (what === 'go') goOn(tale, def);
  if (what === 'sell') sell(tale, tale.files.at(-1), def, question, b);
  if (what === 'tell') {
    tale.end = tell_(tale, a);
    tale.phase = 'end';
  }
  if (what === 'ask') ask(session, def, personOf(tale), question, b, luck);
  if (what === 'check') check(session, def, question, earlier(tale));
  if (what === 'order') tale.standing += answerOrder(session, personOf(tale), a, tale.standing, luck);
  if (what === 'more') {
    moreTime(session);
    tale.standing--;
  }
  // Until you change it, the report holds the last thing said, whatever it is worth.
  if (what === 'close') {
    tale.report = def.asks.map((_, n) => latest(session, n)?.answer ?? null);
    tale.phase = 'report';
  }
  if (what === 'write') tale.report[question] = b === '-' ? null : Number(b);
  if (what === 'sign') sign(tale, def, session);
  if (tale.phase === 'night' && what !== 'go') {
    tale.ends.push(what);
    tale.phase = 'dawn';
  }
  if (what === 'say') {
    say_(tale.chair, a);
    if (tale.chair.over) {
      tale.phase = 'end';
      tale.end = endingOf(tale);
    }
  }
  return session?.last;
}

// From one part of a story to the next.
function goOn(tale, def) {
  if (tale.phase === 'brief') {
    tale.session = newSession({ ...def, turns: turnsOf(tale) }, personOf(tale));
    tale.phase = 'room';
  } else if (tale.trust) goOnQuiet(tale, def);
  else if (tale.phase === 'after' && actNow(tale).cases.at(-1) === def.id) tale.phase = 'night';
  // The next owner has read what the last one thought of you, and thinks the opposite.
  else if (tale.at + 1 === casesOf(tale).length) {
    tale.phase = 'chair';
    tale.chair = newChair(myWays(waysOf(tale)));
  } else {
    if (tale.phase === 'dawn') tale.standing = 1 - favour(tale);
    tale.at++;
    tale.phase = 'brief';
  }
}

function goOnQuiet(tale, def) {
  if (tale.phase === 'trade') {
    tale.news = settle(tale, tale.files.at(-1), def);
    tale.at++;
    tale.phase = 'brief';
    tale.hirer = clientOf(tale, caseOf(tale));
    tale.standing = tale.trust[tale.hirer];
  } else if (def.client) tale.phase = 'trade';
  else if (tale.files.at(-1).died) {
    tale.end = 'hollow';
    tale.phase = 'end';
  } else tale.phase = 'tell';
}

// The owner likes to hear what it wants, true or not. It likes an empty line least.
function sign(tale, def, session) {
  const broke = session.heard.some(entry => entry.sealed && entry.answer === tale.report[entry.q]);
  const doomed = !session.died && def.asks.some((x, question) => x.dooms === tale.report[question]);
  for (const answer of tale.report) tale.standing += answer === 1 ? 1 : answer === null ? -1 : 0;
  if (session.died) tale.standing--;
  // The movement wants to be unlike the Bureau, and people sit on the benches and see.
  if (def.owner === 'water' && session.blows) tale.standing -= 2;
  if (disobeyed(def, session)) tale.standing -= 3;
  tale.files.push({
    id: def.id,
    who: def.who,
    heard: session.heard,
    report: [...tale.report],
    used: session.used,
    late: session.late,
    standing: tale.standing,
    blows: session.blows,
    threats: session.threats,
    order: session.order,
    harl: session.harl,
    died: session.died,
    doomed,
    broke,
    hit: def.asks.reduce((sum, x, question) => sum + (session.died && x.dooms !== undefined ? 0 : (x.hit[tale.report[question]] ?? 0)), 0),
    memory: session.died || doomed ? 'dead' : session.blows || session.threats > 1 ? 'hurt' : broke ? 'broken' : 'fair',
    ...(tale.trust && { sales: [] }),
  });
  if (tale.trust) tale.trust[tale.hirer] = tale.standing;
  tale.phase = 'after';
}

// ---- The last chapter ---------------------------------------------------------------------------------------------------------
// Every way you ever asked in, in order. A beating the owner ordered was yours as well.
export const waysOf = tale => tale.moves.flatMap(m => (m.startsWith('ask:') ? [m.split(':')[2]] : m === 'order:obey' ? ['pain'] : []));
// Who would open that door for you: the first of these who lives, and to whom you were fair.
const OPENERS = ['wyn', 'casp', 'nell', 'ilen', 'sela', 'oda', 'teya'];
export const openerOf = tale => OPENERS.find(who => memoryOf(tale, who) === 'fair') ?? null;
export const askerOf = tale => (memoryOf(tale, 'wyn') === 'dead' ? 'stranger' : 'wyn');
// Whether you ever heard the truth about the fire. Nobody can tell what they never found out.
export const knowsFire = tale =>
  tale.files.some(file => ['director', 'sister'].includes(file.id) && file.heard.some(entry => entry.q === 0 && entry.answer === 0));
// Where the files are: kept, given away, or all burned.
export const filesAre = tale => ['keep', 'give'].find(e => tale.ends.includes(e)) ?? 'burn';
export const signedTrue = tale => {
  const all = tale.files.flatMap(file => file.report);
  return all.filter(a => a === 0).length / all.length;
};

// What your three answers did: the files found, a friend named, a street full of people named.
export const told = tale => {
  const [, files, friend] = tale.chair.said;
  return { files: files === 0 && filesAre(tale) === 'keep', friend: friend === 0 ? openerOf(tale) : null, many: friend === 1 };
};

export const ENDINGS = ['kept', 'record', 'door', 'nobody', 'chair'];
function endingOf(tale) {
  const { said, died } = tale.chair;
  const gave = told(tale);
  const left = !gave.files && filesAre(tale) !== 'burn';
  if (died) return 'chair';
  if (favour(tale) === 2 && said.filter(a => a === 1).length > 1) return 'kept';
  if (said[0] === 0 && knowsFire(tale) && left && signedTrue(tale) >= 0.6) return 'record';
  if (openerOf(tale) && !gave.friend) return 'door';
  return left ? 'chair' : 'nobody';
}

// 0: they are angry with you, 1: they are watching, 2: they are pleased.
export const favour = tale => (tale.standing <= -3 ? 0 : tale.standing < 3 ? 1 : 2);

// Saved games. A save that does not hold up when it is played again is thrown away.
export const keep = tale => ({
  v: 1,
  chapter: tale.chapter,
  seed: tale.seed,
  moves: tale.moves,
  ...(tale.past && { past: tale.past }),
});

export function restore(raw) {
  try {
    if (raw.v !== 1) return null;
    const t = newTale(raw.seed, raw.chapter, raw.past);
    for (const m of raw.moves) move(t, m);
    return t;
  } catch {
    return null;
  }
}

// A finished story, in a form that a later chapter can read without knowing these rules: what was said and how it was got,
// what you signed, and what became of each person.
export const record = tale => ({
  v: 1,
  chapter: tale.chapter,
  seed: tale.seed,
  moves: tale.moves,
  ends: tale.ends,
  end: tale.end,
  ...(tale.chair && { said: tale.chair.said, told: told(tale) }),
  ...(tale.trust && { trust: tale.trust }),
  standing: tale.standing,
  files: tale.files.map(file => ({
    ...file,
    asks: CASES[file.id].asks.map(x => x.id),
    heard: file.heard.map(entry => ({ ...entry, true: entry.answer === 0 })),
  })),
});

// The numbers in the last account.
export function tally({ files }) {
  const said = files.flatMap(file => file.heard);
  const rough = said.filter(entry => entry.way === 'pain' || entry.way === 'threat');
  const calm = said.filter(entry => entry.way !== 'pain' && entry.way !== 'threat');
  const right = list => list.filter(entry => entry.answer === 0).length;
  return {
    hit: files.reduce((sum, file) => sum + file.hit, 0),
    dead: files.filter(file => file.memory === 'dead').length,
    rough: rough.length,
    roughTrue: right(rough),
    calm: calm.length,
    calmTrue: right(calm),
  };
}
