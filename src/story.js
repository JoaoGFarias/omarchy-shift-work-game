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

// Later add-ons put another chapter here, with its own cases and rooms. `needs`: a chapter whose finished story it reads.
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
};

const chapterOf = t => CHAPTERS.find(c => c.id === t.chapter);
const casesOf = t => chapterOf(t).acts.flatMap(a => a.cases);
export const caseOf = t => CASES[casesOf(t)[t.at]];
export const personOf = t => PEOPLE[caseOf(t).who];
export const actOf = t => chapterOf(t).acts.findIndex(a => a.cases.includes(caseOf(t).id));
export const actNow = t => chapterOf(t).acts[actOf(t)];
export const actFiles = (t, act = actOf(t)) => t.files.filter(f => chapterOf(t).acts[act].cases.includes(f.id));
// What someone you met before thinks of you: fair, hurt, broken or dead. And how many turns a case has because of that.
export const memoryOf = (t, who) => t.files.find(f => f.who === who)?.memory;
export const turnsOf = t => caseOf(t).turns + ({ fair: 1, hurt: -1 }[memoryOf(t, caseOf(t).back)] ?? 0);
// You hurt someone the owner had told you to spare, and not because the owner rang.
export const disobeyed = (def, s) => !!def.spare && s.blows > 0 && s.order !== 'obey';
// Whether anyone was harmed by something untrue that you signed.
export const lied = t => t.files.some(f => f.report.some((a, q) => a > 0 && CASES[f.id].asks[q].hit[a] > 0));

// phase: brief (the demand), room (the session), report (what to sign), after (what came of it), night (what to do with the files), dawn (the next owner), chair (you are asked), end.
export const newTale = (seed, chapter = 'base') => ({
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
});

function roll(t) {
  t.luck = (t.luck + 0x6d2b79f5) >>> 0;
  let v = Math.imul(t.luck ^ (t.luck >>> 15), t.luck | 1);
  v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

// What an earlier prisoner said about something, as it stands in the file.
export const earlier =
  t =>
  ({ id, q }) => {
    const f = t.files.find(file => file.id === id);
    return f ? (f.heard.findLast(h => h.q === q) ?? null) : null;
  };

// Every move that is possible now. A move is a short text, so that a story can be saved as a list of them.
export function moves(t) {
  const s = t.session;
  if (['brief', 'after', 'dawn'].includes(t.phase)) return ['go'];
  if (t.phase === 'night') return actNow(t).ends;
  if (t.phase === 'chair') {
    const can = canSay(t.chair);
    return ['0', '1', '2', '-'].filter(k => can[k]).map(k => `say:${k}`);
  }
  if (t.phase === 'end') return [];
  if (t.phase === 'report')
    return [
      ...caseOf(t).asks.flatMap((_, q) =>
        [...new Set(s.heard.filter(h => h.q === q).map(h => h.answer))].map(a => `write:${q}:${a}`).concat(`write:${q}:-`),
      ),
      'sign',
    ];
  if (s.died) return ['close'];
  if (ordered(s, caseOf(t))) return ['order:obey', 'order:refuse', 'order:stall'];
  if (s.turns === 0) return s.late ? ['close'] : ['more', 'close'];
  return [
    ...caseOf(t).asks.flatMap((_, q) => [...WAY_NAMES.map(way => `ask:${q}:${way}`), ...(canCheck(s, q) ? [`check:${q}`] : [])]),
    'close',
  ];
}

export function move(t, text) {
  if (!moves(t).includes(text)) throw Error(`not possible now: ${text}`);
  t.moves.push(text);
  const [what, a, b] = text.split(':');
  const q = Number(a);
  const def = caseOf(t);
  const s = t.session;
  const luck = () => roll(t);
  if (what === 'go') {
    if (t.phase === 'brief') {
      t.session = newSession({ ...def, turns: turnsOf(t) }, personOf(t));
      t.phase = 'room';
    } else if (t.phase === 'after' && actNow(t).cases.at(-1) === def.id) t.phase = 'night';
    // The next owner has read what the last one thought of you, and thinks the opposite.
    else if (t.at + 1 === casesOf(t).length) {
      t.phase = 'chair';
      t.chair = newChair(myWays(waysOf(t)));
    } else {
      if (t.phase === 'dawn') t.standing = 1 - favour(t);
      t.at++;
      t.phase = 'brief';
    }
  }
  if (what === 'ask') ask(s, def, personOf(t), q, b, luck);
  if (what === 'check') check(s, def, q, earlier(t));
  if (what === 'order') t.standing += answerOrder(s, personOf(t), a, t.standing, luck);
  if (what === 'more') {
    moreTime(s);
    t.standing--;
  }
  // Until you change it, the report holds the last thing said, whatever it is worth.
  if (what === 'close') {
    t.report = def.asks.map((_, n) => latest(s, n)?.answer ?? null);
    t.phase = 'report';
  }
  if (what === 'write') t.report[q] = b === '-' ? null : Number(b);
  if (what === 'sign') sign(t, def, s);
  if (t.phase === 'night' && what !== 'go') {
    t.ends.push(what);
    t.phase = 'dawn';
  }
  if (what === 'say') {
    say_(t.chair, a);
    if (t.chair.over) {
      t.phase = 'end';
      t.end = endingOf(t);
    }
  }
  return s?.last;
}

// The owner likes to hear what it wants, true or not. It likes an empty line least.
function sign(t, def, s) {
  const broke = s.heard.some(h => h.sealed && h.answer === t.report[h.q]);
  const doomed = !s.died && def.asks.some((x, q) => x.dooms === t.report[q]);
  for (const answer of t.report) t.standing += answer === 1 ? 1 : answer === null ? -1 : 0;
  if (s.died) t.standing--;
  // The movement wants to be unlike the Bureau, and people sit on the benches and see.
  if (def.owner === 'water' && s.blows) t.standing -= 2;
  if (disobeyed(def, s)) t.standing -= 3;
  t.files.push({
    id: def.id,
    who: def.who,
    heard: s.heard,
    report: [...t.report],
    used: s.used,
    late: s.late,
    standing: t.standing,
    blows: s.blows,
    threats: s.threats,
    order: s.order,
    harl: s.harl,
    died: s.died,
    doomed,
    broke,
    hit: def.asks.reduce((sum, x, q) => sum + (s.died && x.dooms !== undefined ? 0 : (x.hit[t.report[q]] ?? 0)), 0),
    memory: s.died || doomed ? 'dead' : s.blows || s.threats > 1 ? 'hurt' : broke ? 'broken' : 'fair',
  });
  t.phase = 'after';
}

// ---- The last chapter ---------------------------------------------------------------------------------------------------------
// Every way you ever asked in, in order. A beating the owner ordered was yours as well.
export const waysOf = t => t.moves.flatMap(m => (m.startsWith('ask:') ? [m.split(':')[2]] : m === 'order:obey' ? ['pain'] : []));
// Who would open that door for you: the first of these who lives, and to whom you were fair.
const OPENERS = ['wyn', 'casp', 'nell', 'ilen', 'sela', 'oda', 'teya'];
export const openerOf = t => OPENERS.find(who => memoryOf(t, who) === 'fair') ?? null;
export const askerOf = t => (memoryOf(t, 'wyn') === 'dead' ? 'stranger' : 'wyn');
// Whether you ever heard the truth about the fire. Nobody can tell what they never found out.
export const knowsFire = t => t.files.some(f => ['director', 'sister'].includes(f.id) && f.heard.some(h => h.q === 0 && h.answer === 0));
// Where the files are: kept, given away, or all burned.
export const filesAre = t => ['keep', 'give'].find(e => t.ends.includes(e)) ?? 'burn';
export const signedTrue = t => {
  const all = t.files.flatMap(f => f.report);
  return all.filter(a => a === 0).length / all.length;
};

// What your three answers did: the files found, a friend named, a street full of people named.
export const told = t => {
  const [, files, friend] = t.chair.said;
  return { files: files === 0 && filesAre(t) === 'keep', friend: friend === 0 ? openerOf(t) : null, many: friend === 1 };
};

export const ENDINGS = ['kept', 'record', 'door', 'nobody', 'chair'];
function endingOf(t) {
  const { said, died } = t.chair;
  const gave = told(t);
  const left = !gave.files && filesAre(t) !== 'burn';
  if (died) return 'chair';
  if (favour(t) === 2 && said.filter(a => a === 1).length > 1) return 'kept';
  if (said[0] === 0 && knowsFire(t) && left && signedTrue(t) >= 0.6) return 'record';
  if (openerOf(t) && !gave.friend) return 'door';
  return left ? 'chair' : 'nobody';
}

// 0: they are angry with you, 1: they are watching, 2: they are pleased.
export const favour = t => (t.standing <= -3 ? 0 : t.standing < 3 ? 1 : 2);

// Saved games. A save that does not hold up when it is played again is thrown away.
export const keep = t => ({ v: 1, chapter: t.chapter, seed: t.seed, moves: t.moves });
export function restore(raw) {
  try {
    if (raw.v !== 1) return null;
    const t = newTale(raw.seed, raw.chapter);
    for (const m of raw.moves) move(t, m);
    return t;
  } catch {
    return null;
  }
}

// A finished story, in a form that a later chapter can read without knowing these rules: what was said and how it was got,
// what you signed, and what became of each person.
export const record = t => ({
  v: 1,
  chapter: t.chapter,
  seed: t.seed,
  moves: t.moves,
  ends: t.ends,
  end: t.end,
  said: t.chair.said,
  told: told(t),
  standing: t.standing,
  files: t.files.map(f => ({ ...f, asks: CASES[f.id].asks.map(x => x.id), heard: f.heard.map(h => ({ ...h, true: h.answer === 0 })) })),
});

// The numbers in the last account.
export function tally({ files }) {
  const said = files.flatMap(f => f.heard);
  const rough = said.filter(h => h.way === 'pain' || h.way === 'threat');
  const calm = said.filter(h => h.way !== 'pain' && h.way !== 'threat');
  const right = list => list.filter(h => h.answer === 0).length;
  return {
    hit: files.reduce((sum, f) => sum + f.hit, 0),
    dead: files.filter(f => f.memory === 'dead').length,
    rough: rough.length,
    roughTrue: right(rough),
    calm: calm.length,
    calmTrue: right(calm),
  };
}
