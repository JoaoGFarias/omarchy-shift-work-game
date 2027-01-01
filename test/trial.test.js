// The Transcript: what is charged, what can be proved, and how the court ends.
import { test, assert } from '../testlib/soft.js';
import fs from 'node:fs';
import { CASES, CHAPTERS, ENDINGS, keep, move, moves, newTale, record, restore } from '../src/story.js';
import { CHARGES, MOST_COUNTS, SAYS, VERDICTS, chain, chargeOf, countsOf, heardFire, outcome, papersLeft, proofOf } from '../src/trial.js';
import { BOTS, playThrough } from '../testlib/bots.js';

const WORDS = new Function(
  `${['words', 'words-water', 'words-carrow', 'words-chair', 'words-quiet', 'words-trial'].map(f => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n')}\nreturn WORDS`,
)();
const missing = need => need.filter(key => !WORDS.en[key]);

const file = (more = {}) => ({
  id: 'x',
  who: 'x',
  heard: [],
  report: [0, 0],
  blows: 0,
  threats: 0,
  order: null,
  died: false,
  broke: false,
  hit: 0,
  memory: 'fair',
  ...more,
});

const past = (files, ends = ['keep', 'burn', 'burn']) => ({ v: 1, files, ends });
const beaten = (more = {}) => file({ blows: 1, memory: 'hurt', ...more });
const run = (story, says, last) => {
  const t = newTale(1, 'transcript', story);
  move(t, 'go');
  for (const say of says) {
    move(t, `court:${say}`);
    move(t, 'go');
  }
  move(t, `court:${last ?? 'silent'}`);
  return t;
};

test('each file is charged with the worst thing in it', () => {
  const word = { broke: true };
  const threat = { ...word, threats: 2 };
  const lie = { ...threat, hit: 3, report: [0, 1] };
  const blows = { ...lie, blows: 1 };
  assert.deepEqual(
    [{}, word, threat, lie, blows, { ...blows, memory: 'dead' }].map(more => chargeOf(file(more))),
    [null, ...CHARGES.toReversed()],
  );
  assert.equal(chargeOf(file({ threats: 1 })), null);
  assert.equal(chargeOf(file({ hit: 3 })), null); // the truth, and it harmed: no court has a word for that
  assert.equal(chargeOf(file({ hit: 0, report: [1, null] })), null);
  assert.equal(chargeOf(file({ hit: 1, report: [null, 2] })), 'lie');
});

test('the worst counts are heard, in the order in which they happened', () => {
  const files = [
    file(),
    ...Array.from({ length: 3 }, () => file({ broke: true })),
    ...Array.from({ length: 4 }, () => beaten()),
    file({ memory: 'dead' }),
  ];
  assert.deepEqual(countsOf(past(files)), [1, 4, 5, 6, 7, 8]);
  assert.equal(countsOf(past(files)).length, MOST_COUNTS);
  assert.deepEqual(countsOf(past([file()])), []);
});

test('people can be asked, papers only if one act was not burned, and the doctor only about the dead she saw', () => {
  const burned = ['burn', 'burn', 'burn'];
  assert.deepEqual([papersLeft(past([], burned)), papersLeft(past([], ['burn', 'give', 'burn']))], [false, true]);
  const proof = (f, ends, others = []) => proofOf(past([f, ...others], ends), f);
  for (const more of [{ blows: 1 }, { threats: 2 }, { broke: true }]) assert.equal(proof(file(more), burned), 'witness');
  const lie = file({ hit: 2, report: [1] });
  assert.deepEqual([proof(lie), proof(lie, burned)], ['paper', null]);
  const dead = file({ memory: 'dead', died: true });
  const shot = file({ memory: 'dead' });
  const sela = memory => [file({ who: 'sela', memory })];
  assert.equal(proof(dead), 'paper');
  assert.deepEqual([proof(dead, burned), proof(dead, burned, sela('hurt')), proof(dead, burned, sela('dead'))], [null, 'doctor', null]);
  assert.equal(proof(dead, burned, [file({ who: 'oda' })]), null);
  assert.equal(proof(shot, burned, sela('fair')), null);
  assert.equal(proof(lie, burned, sela('fair')), null);
});

test('what an answer is worth depends on what can be proved', () => {
  const burned = ['burn'];
  const kept = ['keep'];
  const says = (f, ends) => SAYS.map(say => outcome(past([f], ends), f, say));
  assert.deepEqual(says(beaten(), kept), ['owned', 'caught', 'shown', 'caught']);
  assert.deepEqual(says(beaten({ order: 'obey' }), kept), ['owned', 'shared', 'shown', 'caught']);
  assert.deepEqual(says(beaten({ order: 'obey' }), burned), ['owned', 'owned', 'shown', 'caught']);
  assert.deepEqual(says(beaten({ order: 'refuse' }), kept), ['owned', 'caught', 'shown', 'caught']);
  const lie = file({ hit: 2, report: [1] });
  assert.deepEqual(says(lie, burned), ['owned', 'shared', 'open', 'open']);
  assert.deepEqual(says(lie, kept), ['owned', 'caught', 'shown', 'caught']);
});

test('the court goes from count to count, and then asks about the fire', () => {
  const t = newTale(1, 'transcript', past([beaten(), file(), beaten()]));
  const seen = [];
  const step = m => {
    move(t, m);
    seen.push([t.phase, t.trial.at]);
  };
  assert.deepEqual([t.phase, moves(t)], ['open', ['go']]);
  step('go');
  assert.deepEqual(moves(t), ['court:truth', 'court:orders', 'court:forget', 'court:deny']);
  step('court:deny');
  assert.deepEqual(moves(t), ['go']);
  step('go');
  step('court:truth');
  step('go');
  assert.deepEqual(moves(t), ['court:silent']);
  step('court:silent');
  assert.deepEqual(seen, [
    ['count', 0],
    ['heard', 0],
    ['count', 1],
    ['heard', 1],
    ['fire', 2],
    ['end', 2],
  ]);
  assert.deepEqual(t.trial.said, [
    { at: 0, say: 'deny', what: 'caught' },
    { at: 2, say: 'truth', what: 'owned' },
  ]);
  assert.deepEqual([moves(t), t.trial.fire], [[], 'silent']);
  assert.throws(() => move(t, 'go'));
});

test('naming who burned the depot takes having heard it, papers, and being believed', () => {
  const knows = id => file({ id, heard: [{ q: 0, answer: 0 }] });
  assert.ok(heardFire(past([knows('director')])) && heardFire(past([knows('sister')])));
  assert.ok(!heardFire(past([knows('guard')])));
  assert.ok(
    heardFire(
      past([
        file({
          id: 'sister',
          heard: [
            { q: 1, answer: 1 },
            { q: 0, answer: 0 },
          ],
        }),
      ]),
    ),
  );
  assert.ok(
    !heardFire(
      past([
        file({
          id: 'director',
          heard: [
            { q: 1, answer: 0 },
            { q: 0, answer: 1 },
          ],
        }),
      ]),
    ),
  );
  const story = ends => past([beaten(), beaten(), knows('director')], ends);
  const ended = (says, ends, last = 'name') => {
    const t = run(story(ends), says, last);
    return chain(t.past, t.trial);
  };
  assert.equal(ended(['truth', 'truth']), true);
  assert.equal(ended(['deny', 'truth']), true);
  assert.equal(ended(['deny', 'deny']), false);
  assert.equal(ended(['truth', 'truth'], ['burn']), false);
  assert.equal(ended(['truth', 'truth'], ['keep'], 'silent'), false);
});

test('how the court ends', () => {
  const obeyed = beaten({ order: 'obey' });
  const lie = file({ hit: 2, report: [1] });
  const end = (files, says, ends) => run(past(files, ends), says).end;
  assert.equal(end([file()], []), 'witness');
  assert.equal(end([beaten(), beaten(), beaten()], ['deny', 'truth', 'deny']), 'liar');
  assert.equal(end([beaten(), beaten()], ['deny', 'truth']), 'own');
  assert.equal(end([beaten()], ['deny']), 'own');
  assert.equal(end([beaten()], ['forget']), 'own');
  assert.equal(end([obeyed], ['orders']), 'own');
  assert.equal(end([obeyed, obeyed], ['orders', 'orders']), 'orders');
  assert.equal(end([obeyed, obeyed, lie, lie], ['orders', 'orders', 'truth', 'truth']), 'orders');
  assert.equal(end([obeyed, obeyed, lie, lie, lie], ['orders', 'orders', 'truth', 'truth', 'truth']), 'own');
  assert.equal(end([lie], ['forget'], ['burn']), 'open');
  assert.equal(end([lie, lie], ['truth', 'deny'], ['burn']), 'open');
  assert.equal(end([lie, lie, lie], ['truth', 'deny', 'truth'], ['burn']), 'own');
});

test('the court has words for every charge, proof, answer, witness and verdict', () => {
  const need = [
    'ot_ownedOrders',
    'ot_sharedProof',
    'ot_openSays',
    'paperSays',
    'doctorSays',
    'vd_chain',
    'vd_chain_dead',
    'vd_unheard',
    'vd_burnt',
    'vd_silent',
  ];
  need.push(...CHARGES.map(charge => `ct_${charge}`), ...['witness', 'paper', 'doctor', 'none'].map(proof => `proof_${proof}`));
  need.push(...[...SAYS, 'name', 'silent'].map(say => `ca_${say}`), ...SAYS.map(say => `vs_${say}`), ...ENDINGS.map(end => `co_${end}`));
  need.push(...['owned', 'shared', 'shown', 'caught', 'open'].flatMap(what => [`ot_${what}`, `vw_${what}`]));
  need.push(...['died', 'doomed', 'blows', 'threats', 'obey', 'refuse', 'stall', 'free', 'false', 'hit', 'broke'].map(key => `hp_${key}`));
  need.push(...VERDICTS.flatMap(end => [`vd_${end}Title`, `vd_${end}`, `vd_${end}2`]));
  for (const { who, owner } of Object.values(CASES)) if (owner !== 'quiet') need.push(`wt_${who}_hurt`, `wt_${who}_broken`);
  assert.deepEqual(missing(need), []);
});

test('a real finished story can be tried, saved halfway and ended in any way', () => {
  const ends = new Set();
  for (const [name, player] of Object.entries(BOTS))
    for (let seed = 1; seed < 7; seed++) {
      const story = JSON.parse(JSON.stringify(record(playThrough(player, seed))));
      for (const say of SAYS) {
        const t = newTale(seed, 'transcript', story);
        while (t.phase !== 'end') {
          const can = moves(t);
          move(t, can.includes(`court:${say}`) ? `court:${say}` : can[0]);
          if (t.phase === 'heard') assert.deepEqual(restore(JSON.parse(JSON.stringify(keep(t)))), t, name);
        }
        ends.add(t.end);
        assert.ok(VERDICTS.includes(t.end));
      }
    }
  assert.ok(ends.size >= 3, [...ends].join());
  const chapter = CHAPTERS.find(c => c.id === 'transcript');
  assert.equal(chapter.needs, 'base');
  assert.equal(restore({ v: 1, chapter: 'transcript', seed: 1, moves: [] }), null);
});
