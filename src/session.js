// Shift Work: one session in the room. A prisoner knows things; you choose how to ask. No drawing, no words, no page.
// Every choice is abstract, on purpose: the game says what a way of asking does to a person, never how it is done.
// The rule the whole game stands on is in honesty(): fear and hurt only ever make an answer worse.
// build.mjs puts this file into index.html without the word `export`.

// fear, trust, strength, hurt: what this way does to the prisoner. speak: how likely an answer is, open: more for each point of
// trust, scare: more for each point of fear. honest: how much likelier (or less) that the answer is the truth.
export const WAYS = {
  patience: { fear: -7, trust: 9, strength: 2, hurt: 0, speak: 0.16, open: 0.007, scare: 0, honest: 0.14 },
  kindness: { fear: -12, trust: 13, strength: 5, hurt: -3, speak: 0.06, open: 0.006, scare: 0, honest: 0.14 },
  bargain: { fear: -3, trust: 3, strength: 0, hurt: 0, speak: 0.36, open: 0.006, scare: 0, honest: 0.08 },
  trick: { fear: 5, trust: -2, strength: -1, hurt: 0, speak: 0.5, open: 0.002, scare: 0.002, honest: 0 },
  pressure: { fear: 9, trust: -5, strength: -5, hurt: 0, speak: 0.45, open: 0, scare: 0.004, honest: -0.08 },
  threat: { fear: 20, trust: -14, strength: -7, hurt: 4, speak: 0.6, open: 0, scare: 0.004, honest: -0.2 },
  pain: { fear: 28, trust: -30, strength: -21, hurt: 30, speak: 0.88, open: 0, scare: 0.001, honest: -0.35 },
};

export const WAY_NAMES = Object.keys(WAYS);
export const MORE = 4; // how many turns the owner adds, once, when asked for more time
const clip = (v, low, high) => Math.min(high, Math.max(low, v));

export const newSession = (def, person) => ({
  id: def.id,
  turns: def.turns,
  used: 0,
  late: false,
  fear: person.fear,
  trust: person.trust,
  strength: person.strength,
  hurt: person.hurt ?? 0,
  heard: [],
  caught: [],
  seenThrough: 0,
  blows: 0,
  threats: 0,
  order: null,
  harl: false,
  died: false,
  last: null,
});

// How likely an answer is, and how likely it is to be the truth, for a prisoner in this state.
export const openness = (s, way) => clip(WAYS[way].speak + s.trust * WAYS[way].open + s.fear * WAYS[way].scare, 0.05, 0.97);
export const honesty = (s, way, caught = false) =>
  clip(0.44 + s.trust * 0.005 - s.fear * 0.003 - s.hurt * 0.007 + WAYS[way].honest + (caught ? 0.12 : 0), 0.04, 0.97);

// What a way of asking does to them. Trust grows slowly in someone who has been hurt here.
export function feel(s, way, person) {
  const w = WAYS[way];
  // Stryker disable EqualityOperator: no way changes fear by nothing, so > and >= agree
  s.fear = clip(s.fear + w.fear * (w.fear > 0 ? person.nerves : 1), 0, 100);
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: no way changes trust by nothing, so > and >= agree
  s.trust = clip(s.trust + (w.trust > 0 ? w.trust * (1 - s.hurt / 100) : w.trust), 0, 100);
  // Stryker restore EqualityOperator
  s.hurt = clip(s.hurt + w.hurt, 0, 100);
  // Stryker disable EqualityOperator: no change to strength is nothing, however frail the person
  s.strength = clip(s.strength + w.strength * (w.strength < 0 ? person.frail : 1), 0, 100);
  // Stryker restore EqualityOperator
  if (s.strength === 0) s.died = true;
}

// Ask question q in a way. roll() gives chance from 0 to 1. Answers are numbers: 0 is the truth, 1 what the owner wants to hear,
// 2 the prisoner's own cover story. Someone in pain or terror reaches for 1; a calm liar keeps to 2.
export function ask(s, def, person, q, way, roll) {
  s.turns--;
  s.used++;
  const a = roll();
  const b = roll();
  const c = roll();
  if (way === 'trick' && a < person.keen + s.seenThrough * 0.25) {
    s.seenThrough++;
    s.trust = clip(s.trust - 20, 0, 100);
    return (s.last = { q, way, what: 'seen' });
  }
  feel(s, way, person);
  if (way === 'pain') s.blows++;
  if (way === 'threat') s.threats++;
  if (s.died) return (s.last = { q, way, what: 'died' });
  if (b >= openness(s, way)) return (s.last = { q, way, what: 'silent' });
  const truth = c < honesty(s, way, s.caught.includes(q));
  const answer = truth ? 0 : s.hurt + s.fear >= 70 ? 1 : 2;
  s.heard.push({ q, answer, way, hurt: s.hurt > 0, sealed: way === 'bargain', checked: null });
  return (s.last = { q, way, what: 'said', answer });
}

// The last thing said about q; the one a report uses if it was said more than once.
export const latest = (s, q) => s.heard.findLast(h => h.q === q) ?? null;
// Hold the last answer to q against the file. fits, clash or nothing; and where paper is silent, against what an earlier prisoner
// said (echoFits, echoClash), which is worth only as much as the way it was got.
export function check(s, def, q, earlier) {
  const said = latest(s, q);
  const { proof, echo } = def.asks[q];
  s.turns--;
  s.used++;
  let what = proof?.against?.includes(said.answer) ? 'clash' : proof?.fits?.includes(said.answer) ? 'fits' : 'nothing';
  const other = echo && earlier(echo);
  if (what === 'nothing' && other) what = other.answer === said.answer ? 'echoFits' : 'echoClash';
  said.checked = what;
  if (what === 'clash' && !s.caught.includes(q)) s.caught.push(q);
  return (s.last = { q, what });
}

export const canCheck = (s, q) => latest(s, q)?.checked === null;

// The owner rings and tells you to use force. Obey, refuse, or say you did when you did not. Whoever is out of favour, or is
// caught in the lie, finds that the guard is sent in to do it instead.
export const ordered = (s, def) => s.order === null && s.used >= def.order && !s.died;
export function answerOrder(s, person, answer, standing, roll) {
  const caught = answer === 'stall' && roll() < 0.4;
  s.order = answer;
  let change = 0;
  if (answer === 'obey') {
    feel(s, 'pain', person);
    s.blows++;
    change = 1;
  }
  if (answer === 'refuse') {
    s.trust = clip(s.trust + 10, 0, 100);
    change = -2;
  }
  if (caught) change = -3;
  if (caught || (answer === 'refuse' && standing <= -3)) {
    s.harl = true;
    feel(s, 'pain', person);
  }
  s.last = { what: s.died ? 'died' : s.harl ? 'harl' : answer };
  return change;
}

export function moreTime(s) {
  s.turns += MORE;
  s.late = true;
  s.last = { what: 'more' };
}

// How a prisoner looks, for the picture and for the words. Three steps each are enough to play by.
export const step3 = v => (v < 34 ? 0 : v < 67 ? 1 : 2);

// ---- The chair, the other way round. You are asked three questions, in the ways you used on others. ----------------------
// What can still be said follows from how you are asked: silence takes strength, a cover story takes a clear head, and the truth
// takes what honesty() says it takes. Only what they want to hear can always be said.
export const TURNS_OF_MINE = 8;
export const ME = { nerves: 1, frail: 1 };
// The ways you used, from the first to the last, spread evenly over the turns.
export const myWays = used =>
  Array.from({ length: TURNS_OF_MINE }, (_, i) => used[Math.floor(((i + 0.5) * used.length) / TURNS_OF_MINE)] ?? 'patience');
export function newChair(ways) {
  const s = { ways, used: 0, q: 0, said: [], silent: 0, fear: 35, trust: 20, strength: 80, hurt: 0, died: false };
  next(s);
  return s;
}

function next(s) {
  s.over = s.q === 3 || s.used === s.ways.length;
  if (s.over) return;
  feel(s, s.ways[s.used++], ME);
  s.over = s.died;
}

export const wayNow = s => s.ways[s.used - 1];
export const canSay = s => ({ 0: honesty(s, wayNow(s)) >= 0.3, 1: true, 2: s.fear + s.hurt < 70, '-': s.strength > 33 });
export function say_(s, what) {
  if (what === '-') s.silent++;
  else {
    s.said.push(Number(what));
    s.q++;
  }
  next(s);
}
