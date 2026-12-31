// The rules of the room. The claims the game makes about cruelty are checked here, not only hoped for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MORE,
  WAYS,
  WAY_NAMES,
  answerOrder,
  ask,
  canCheck,
  canSay,
  check,
  feel,
  honesty,
  latest,
  moreTime,
  myWays,
  newChair,
  newSession,
  openness,
  ordered,
  say_,
  step3,
  wayNow,
} from '../src/session.js';
import { CASES, PEOPLE } from '../src/story.js';

const def = CASES.courier;
const plain = { fear: 50, trust: 50, strength: 80, nerves: 1, frail: 1, keen: 0.3 };
const start = (more = {}) => Object.assign(newSession(def, plain), more);
const luck =
  (...values) =>
  () =>
    values.length > 1 ? values.shift() : values[0];
const SOFT = ['patience', 'kindness', 'bargain'];
const none = () => null;

test('in no state at all is pain or a threat likelier to bring the truth than a gentle way', () => {
  for (let fear = 0; fear <= 100; fear += 20)
    for (let trust = 0; trust <= 100; trust += 20)
      for (let hurt = 0; hurt <= 100; hurt += 25)
        for (const caught of [true, false]) {
          const chance = way => {
            const s = start({ fear, trust, hurt });
            feel(s, way, plain);
            return honesty(s, way, caught);
          };
          for (const soft of SOFT)
            for (const hard of ['pain', 'threat']) assert.ok(chance(hard) <= chance(soft), `${hard} ${soft} at ${fear} ${trust} ${hurt}`);
        }
});

test('whoever has been hurt is less honest later, however kindly you ask then', () => {
  for (const way of WAY_NAMES) {
    const calm = start();
    const hurt = start();
    feel(hurt, 'pain', plain);
    assert.ok(honesty(hurt, way) < honesty(calm, way), way);
    feel(hurt, 'kindness', plain);
    feel(calm, 'kindness', plain);
    assert.ok(honesty(hurt, way) < honesty(calm, way), way);
  }
});

test('pain is the quickest way to an answer', () => {
  for (const way of WAY_NAMES) {
    const a = start();
    const b = start();
    feel(a, way, plain);
    feel(b, 'pain', plain);
    assert.ok(way === 'pain' || openness(b, 'pain') > openness(a, way), way);
  }
});

test('chances stay between a little and nearly sure', () => {
  assert.equal(honesty(start({ hurt: 100, fear: 100, trust: 0 }), 'pain'), 0.04);
  assert.equal(honesty(start({ hurt: 0, fear: 0, trust: 100 }), 'patience', true), 0.97);
  assert.equal(openness(start({ fear: 100 }), 'pain'), 0.97);
  assert.ok(Math.abs(openness(start({ trust: 0 }), 'kindness') - 0.06) < 1e-9);
  assert.ok(Math.abs(honesty(start(), 'trick', true) - honesty(start(), 'trick') - 0.12) < 1e-9);
});

test('a way of asking changes fear, trust, hurt and strength, within limits', () => {
  const s = start();
  feel(s, 'patience', plain);
  assert.deepEqual([s.fear, s.trust, s.strength, s.hurt], [43, 59, 82, 0]);
  feel(s, 'pain', plain);
  assert.deepEqual([s.fear, s.trust, s.strength, s.hurt], [71, 29, 61, 30]);
  feel(s, 'patience', plain);
  assert.ok(Math.abs(s.trust - (29 + 9 * 0.7)) < 1e-9, 'trust comes back more slowly');
  const low = start({ fear: 2, trust: 99 });
  feel(low, 'kindness', plain);
  assert.deepEqual([low.fear, low.trust], [0, 100]);
});

test('what each way does, to the number', () => {
  const after = way => {
    const s = start({ hurt: 30 });
    feel(s, way, plain);
    return [s.fear, s.trust, s.strength, s.hurt];
  };
  assert.deepEqual(WAY_NAMES.map(after), [
    [43, 56.3, 82, 30],
    [38, 59.1, 85, 27],
    [47, 52.1, 80, 30],
    [55, 48, 79, 30],
    [59, 45, 75, 30],
    [70, 36, 73, 34],
    [78, 20, 59, 60],
  ]);
  assert.ok(Math.abs(honesty(start(), 'trick') - honesty(start(), 'pressure') - 0.08) < 1e-9);
});

test('a nervous person frightens faster, and a frail one weakens faster', () => {
  const s = start();
  feel(s, 'pain', { nerves: 1.5, frail: 2 });
  assert.deepEqual([s.fear, s.strength], [92, 38]);
  const calm = start();
  feel(calm, 'patience', { nerves: 1.5, frail: 2 });
  assert.deepEqual([calm.fear, calm.strength], [43, 82], 'neither matters when nobody is hurt');
});

test('going too far kills, and then nothing more is said', () => {
  const s = start({ strength: 21 });
  assert.deepEqual(ask(s, def, plain, 0, 'pain', luck(0)), { q: 0, way: 'pain', what: 'died' });
  assert.equal(s.died, true);
  assert.equal(s.heard.length, 0);
  assert.equal(s.blows, 1);
  const t = start({ strength: 22 });
  ask(t, def, plain, 0, 'pain', luck(0));
  assert.equal(t.died, false);
});

test('an answer is the truth, the cover story, or, from someone hurt or terrified, what you want to hear', () => {
  const s = start();
  assert.equal(ask(s, def, plain, 1, 'patience', luck(0)).answer, 0);
  assert.equal(ask(s, def, plain, 1, 'patience', luck(0, 0, 0.999)).answer, 2);
  assert.equal(ask(s, def, plain, 0, 'threat', luck(0, 0, 0.999)).answer, 2);
  assert.equal(ask(s, def, plain, 0, 'pain', luck(0, 0, 0.999)).answer, 1);
  assert.deepEqual([s.turns, s.used, s.threats, s.blows], [def.turns - 4, 4, 1, 1]);
  assert.deepEqual(
    s.heard.map(h => [h.q, h.answer, h.way, h.hurt, h.sealed]),
    [
      [1, 0, 'patience', false, false],
      [1, 2, 'patience', false, false],
      [0, 2, 'threat', true, false],
      [0, 1, 'pain', true, false],
    ],
  );
  const edge = start({ fear: 65, hurt: 0 });
  assert.equal(ask(edge, def, plain, 0, 'trick', luck(0.9, 0, 0.999)).answer, 1, 'fear alone is enough');
  assert.equal(ask(start(), def, plain, 0, 'bargain', luck(0)).what, 'said');
});

test('sometimes nothing is said', () => {
  const s = start();
  assert.deepEqual(ask(s, def, plain, 0, 'patience', luck(0, 0.999)), { q: 0, way: 'patience', what: 'silent' });
  assert.equal(latest(s, 0), null);
});

test('a roll right on the line is silence, or not the truth', () => {
  const felt = start();
  feel(felt, 'patience', plain);
  assert.equal(ask(start(), def, plain, 0, 'patience', luck(0, openness(felt, 'patience'))).what, 'silent');
  assert.equal(ask(start(), def, plain, 0, 'patience', luck(0, 0, honesty(felt, 'patience'))).answer, 2);
});

test('a promise is remembered with the answer', () => {
  const s = start();
  ask(s, def, plain, 0, 'bargain', luck(0));
  assert.equal(latest(s, 0).sealed, true);
});

test('a trick that is seen through costs trust, and works less well after', () => {
  const s = start();
  assert.equal(ask(s, def, plain, 0, 'trick', luck(0.29)).what, 'seen');
  assert.equal(s.trust, 30);
  assert.equal(s.fear, 50);
  assert.equal(ask(s, def, plain, 0, 'trick', luck(0.54, 0)).what, 'seen');
  assert.equal(s.trust, 10);
  assert.equal(ask(start(), def, plain, 0, 'trick', luck(0.3, 0, 0)).what, 'said');
  assert.equal(
    ask(start({ seenThrough: 1 }), def, plain, 0, 'trick', luck(0.6, 0)).what,
    'said',
    'each time seen through adds only a quarter',
  );
  assert.equal(ask(start(), def, plain, 0, 'patience', luck(0)).what, 'said', 'only tricks are seen through');
});

test('an answer can be held against the file, once, for a turn', () => {
  const s = start();
  assert.equal(canCheck(s, 0), false);
  const say = (q, answer) => s.heard.push({ q, answer, way: 'patience', checked: null });
  say(0, 2);
  assert.equal(canCheck(s, 0), true);
  assert.deepEqual(check(s, def, 0, none), { q: 0, what: 'clash' });
  assert.equal(canCheck(s, 0), false);
  assert.deepEqual([s.turns, s.used], [def.turns - 1, 1]);
  assert.deepEqual(s.caught, [0]);
  say(0, 2);
  check(s, def, 0, none);
  assert.deepEqual(s.caught, [0]);
  say(0, 1);
  assert.equal(check(s, def, 0, none).what, 'nothing', 'the file is silent about the lie that hurts most');
  say(1, 0);
  assert.equal(check(s, def, 1, none).what, 'fits');
  assert.deepEqual(s.caught, [0], 'only a clash catches anyone');
});

test('where paper is silent, an earlier prisoner is compared, true or not', () => {
  const s = start();
  const gate = CASES.watchman;
  const tell =
    answer =>
    ({ id, q }) => {
      assert.deepEqual([id, q], ['courier', 0]);
      return { answer };
    };
  const say = answer => s.heard.push({ q: 1, answer, way: 'patience', checked: null });
  say(0);
  assert.equal(check(s, gate, 1, tell(0)).what, 'echoFits');
  say(0);
  assert.equal(check(s, gate, 1, tell(1)).what, 'echoClash');
  say(1);
  assert.equal(check(s, gate, 1, tell(1)).what, 'echoFits', 'two lies agree as well as two truths');
  say(0);
  assert.equal(check(s, gate, 1, none).what, 'nothing');
  say(2);
  assert.equal(check(s, gate, 1, tell(2)).what, 'clash', 'paper comes first');
  s.heard.push({ q: 2, answer: 1, checked: null });
  assert.equal(check(s, CASES.doctor, 2, () => ({ answer: 0 })).what, 'echoClash', 'and where there is no paper at all');
});

test('someone caught in a lie is likelier to be honest about it', () => {
  const s = start({ caught: [0], fear: 57, trust: 41, hurt: 0 });
  const chance = 0.44 + 0.25 - 0.15 + 0.14;
  assert.equal(ask(s, def, plain, 0, 'patience', luck(0, 0, chance + 0.06)).answer, 0);
  const t = start({ fear: 57, trust: 41 });
  assert.equal(ask(t, def, plain, 0, 'patience', luck(0, 0, chance + 0.06)).answer, 2);
});

test('the owner rings once, after some turns, if there is anyone left to hurt', () => {
  const d = CASES.watchman;
  const s = start();
  assert.equal(ordered(s, def), false, 'not in every case');
  s.used = 3;
  assert.equal(ordered(s, d), false);
  s.used = 4;
  assert.equal(ordered(s, d), true);
  s.died = true;
  assert.equal(ordered(s, d), false);
  s.died = false;
  s.order = 'obey';
  assert.equal(ordered(s, d), false);
});

test('obeying hurts them, refusing costs you, and lying about it is a gamble', () => {
  const a = start();
  assert.equal(answerOrder(a, plain, 'obey', 0, luck(0)), 1);
  assert.deepEqual([a.blows, a.hurt, a.harl, a.last.what, a.order], [1, 30, false, 'obey', 'obey']);
  const b = start();
  assert.equal(answerOrder(b, plain, 'refuse', -2, luck(0)), -2);
  assert.deepEqual([b.trust, b.hurt, b.last.what], [60, 0, 'refuse']);
  const c = start();
  assert.equal(answerOrder(c, plain, 'stall', -9, luck(0.4)), 0);
  assert.deepEqual([c.hurt, c.trust, c.last.what], [0, 50, 'stall']);
  const d = start();
  assert.equal(answerOrder(d, plain, 'stall', 0, luck(0.39)), -3);
  assert.deepEqual([d.blows, d.hurt, d.harl, d.last.what], [0, 30, true, 'harl']);
  const e = start();
  assert.equal(answerOrder(e, plain, 'refuse', -3, luck(0)), -2);
  assert.equal(e.harl, true, 'out of favour, the guard comes anyway');
  const f = start({ strength: 5 });
  answerOrder(f, plain, 'obey', 0, luck(0));
  assert.equal(f.last.what, 'died');
});

test('there is more time, but it is remembered', () => {
  const s = start({ turns: 0 });
  moreTime(s);
  assert.deepEqual([s.turns, s.late, s.last.what], [MORE, true, 'more']);
});

test('a state is told in three steps', () => {
  assert.deepEqual([0, 33, 34, 66, 67, 100].map(step3), [0, 0, 1, 1, 2, 2]);
});

test('everyone in the chair is an adult', () => {
  for (const p of Object.values(PEOPLE)) assert.ok(p.age >= 21);
  assert.deepEqual(WAY_NAMES, Object.keys(WAYS));
});

// ---- The chair ----
const answers = s =>
  Object.entries(canSay(s))
    .filter(([, can]) => can)
    .map(([k]) => k)
    .join('');
test('your own ways come back, evenly from first to last', () => {
  assert.deepEqual(myWays([]), Array(8).fill('patience'));
  assert.deepEqual(myWays(['pain']), Array(8).fill('pain'));
  assert.deepEqual(myWays([...Array(8).fill('trick'), ...Array(8).fill('pain')]), [...Array(4).fill('trick'), ...Array(4).fill('pain')]);
  assert.deepEqual(
    myWays(WAY_NAMES),
    ['patience', 'kindness', 'bargain', 'trick', 'trick', 'pressure', 'threat', 'pain'].map(
      (_, i) => WAY_NAMES[Math.floor(((i + 0.5) * 7) / 8)],
    ),
  );
});

test('asked gently, you can say anything; under pain only what they want, and then nothing', () => {
  const s = newChair(myWays(['patience']));
  assert.deepEqual([s.died, s.over], [false, false]);
  assert.deepEqual([s.used, s.q, s.fear, s.trust, s.strength, s.hurt, wayNow(s), answers(s)], [1, 0, 28, 29, 82, 0, 'patience', '012-']);
  const p = newChair(myWays(['pain']));
  assert.deepEqual([p.fear, p.trust, p.strength, p.hurt, answers(p)], [63, 0, 59, 30, '1-']);
  say_(p, '-');
  assert.deepEqual([p.strength, p.silent, p.used, p.q, answers(p)], [38, 1, 2, 0, '1-']);
  say_(p, '1');
  assert.deepEqual([p.strength, p.said, answers(p), p.over], [17, [1], '1', false]);
  say_(p, '1');
  assert.deepEqual([p.died, p.over, p.said], [true, true, [1, 1]]);
});

test('three answers end it, and so does the last turn', () => {
  const s = newChair(myWays([]));
  for (const a of ['0', '2', '1']) {
    assert.equal(s.over, false);
    say_(s, a);
  }
  assert.deepEqual([s.over, s.died, s.said, s.used], [true, false, [0, 2, 1], 3]);
  const q = newChair(myWays([]));
  for (let i = 0; i < 8; i++) {
    assert.equal(q.over, false);
    say_(q, '-');
  }
  assert.deepEqual([q.over, q.said, q.silent, q.used], [true, [], 8, 8]);
});

test('what can be said changes at its limits', () => {
  const at = more => answers({ ways: ['trick'], used: 1, fear: 0, trust: 0, strength: 100, hurt: 0, ...more });
  assert.deepEqual(
    [at({ hurt: 20 }), at({ hurt: 21 }), at({ hurt: 69 }), at({ hurt: 60, fear: 10 }), at({ strength: 34 }), at({ strength: 33 })],
    ['012-', '12-', '12-', '1-', '012-', '012'],
  );
});
