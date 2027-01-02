// Everybody can be told from everybody else, stays the same person over the years, and every ending has a picture of its own.
import { test, assert } from '../testlib/soft.js';
import { LOOKS } from '../src/people.js';
import { CALM_SECONDS, CLOSINGS, CLOSING_SECONDS, SKIP_AFTER } from '../src/closing.js';
import { apart, closingOf, colourGap, injuries, older, yearsSince } from '../src/looks.js';
import { ENDINGS, PEOPLE } from '../src/story.js';
import { VERDICTS } from '../src/trial.js';

const people = Object.keys(LOOKS);
const pairs = people.flatMap((a, i) => people.slice(i + 1).map(b => [a, b]));
const STYLES = 'short parted crop shaved receding ring curls waves fringe bob set bun knot braid kerchief'.split(' ');
const BEARDS = 'none stubble moustache walrus goatee beard long'.split(' ');
const TOPS = 'coat jacket cardigan waistcoat robe apron jumper shirt blouse rollneck striped'.split(' ');
// What the texts say, or what makes the person: it must not get lost.
const WEARS = {
  ilen: 'buttons',
  oda: 'glasses rolled ink',
  casp: '',
  sela: 'pocket',
  pell: 'tie handkerchief',
  harl: 'straps buttons',
  bram: 'flour',
  teya: 'rolled redHands',
  nell: 'coatOnArm',
  anselm: 'glasses tie garters',
  jory: 'scarf patch',
  wyn: '',
  dov: 'buttons',
  ines: 'brooch headband',
  matti: 'braces',
  tam: 'freckles inkThumb',
  stranger: 'tie',
  renn: 'buttons',
  guard: 'collar',
  ministry: 'tie handkerchief',
  voss: 'buttons straps',
  edda: 'scarf armband',
  osric: 'tie collar',
  toll: 'glasses bands',
};

test('everybody who can sit in the chair has a look, and every look is whole', () => {
  for (const who of Object.keys(PEOPLE)) assert.ok(LOOKS[who], who);
  assert.deepEqual(people.toSorted(), Object.keys(WEARS).toSorted());
  for (const [who, look] of Object.entries(LOOKS)) {
    for (const key of ['skin', 'hair', 'iris', 'cloth', 'shirt', 'trim']) assert.match(look[key], /^#[0-9a-f]{6}$/, `${who} ${key}`);
    assert.ok(STYLES.includes(look.style), `${who} style`);
    assert.ok(BEARDS.includes(look.beard), `${who} beard`);
    assert.ok(TOPS.includes(look.top), `${who} top`);
    assert.equal(look.wears.join(' '), WEARS[who], `${who} wears`);
    const inside = { tall: [0.9, 1.12], wide: [0.8, 1.35], heavy: [0, 0.08], strong: [0.75, 1.45], jaw: [0.1, 0.4], lines: [0, 1] };
    for (const [key, [low, high]] of Object.entries(inside)) assert.ok(look[key] >= low && look[key] <= high, `${who} ${key}`);
    for (const [key, n] of Object.entries({ head: 2, nose: 3, brow: 3, eye: 2, mouth: 3 }))
      assert.ok(look[key].length === n && look[key].every(Number.isFinite), `${who} ${key}`);
    assert.deepEqual(Object.keys(look.sits), ['lean', 'turn', 'tip', 'nod', 'shift', 'hands', 'reach', 'skew'], who);
    // Two hands side by side, and room for the handcuffs between them.
    assert.ok(look.sits.hands >= 0.055 && look.sits.hands <= 0.13, `${who} hands`);
  }
});

test('no two people share the same looks: at least four things tell them apart', () => {
  for (const [a, b] of pairs) {
    const found = apart(LOOKS[a], LOOKS[b]);
    assert.ok(found.length >= 4, `${a} and ${b}: only ${found}`);
  }
  // Hair, beard and clothes together are nobody else's.
  const sorts = people.map(who => [LOOKS[who].style, LOOKS[who].beard, LOOKS[who].top].join());
  assert.equal(new Set(sorts).size, people.length);
});

test('no two people sit the same way', () => {
  const seated = Object.keys(PEOPLE).map(who => JSON.stringify(LOOKS[who].sits));
  assert.equal(new Set(seated).size, seated.length);
});

test('what tells two people apart is named, each thing from its limit on', () => {
  const plain = {
    style: 'short',
    beard: 'none',
    top: 'coat',
    hair: '#000000',
    skin: '#808080',
    cloth: '#102030',
    tall: 0,
    wide: 0,
    heavy: 0,
    jaw: 0,
    lines: 0,
    wears: [],
  };
  const other = change => apart(plain, { ...plain, ...change });
  assert.deepEqual(other({}), []);
  assert.deepEqual(other({ style: 'bun' }), ['style']);
  assert.deepEqual(other({ beard: 'long' }), ['beard']);
  assert.deepEqual(other({ top: 'robe' }), ['top']);
  assert.deepEqual(other({ hair: '#320000' }), ['hair']);
  assert.deepEqual(other({ hair: '#310000' }), []);
  assert.deepEqual(other({ skin: '#80b280' }), ['skin']);
  assert.deepEqual(other({ cloth: '#1020ff' }), ['cloth']);
  for (const [key, limit] of Object.entries({ tall: 0.06, wide: 0.1, heavy: 0.03, jaw: 0.08, lines: 0.3 })) {
    assert.deepEqual(other({ [key]: limit }), [key]);
    assert.deepEqual(other({ [key]: -limit }), [key]);
    assert.deepEqual(other({ [key]: limit * 0.99 }), []);
  }
  assert.deepEqual(other({ wears: ['glasses'] }), ['glasses']);
  assert.deepEqual(apart({ ...plain, wears: ['glasses'] }, { ...plain, wears: ['tie', 'glasses'] }), []);
  assert.equal(colourGap('#000000', '#030400'), 5);
  assert.equal(colourGap('#0a0b0c', '#0a0b0d'), 1);
});

test('the years make the same person older, and nothing else', () => {
  assert.equal(older(LOOKS.ilen, 0), LOOKS.ilen);
  const look = { lines: 0.5, heavy: 0.01, style: 'bun', sits: { lean: 0.1, turn: 0.2 } };
  const later = older(look, 10);
  assert.deepEqual(Object.keys(later), ['lines', 'heavy', 'style', 'sits', 'grey']);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a}`);
  near(later.grey, 0.25, 'grey');
  near(later.lines, 0.75, 'lines');
  near(later.heavy, 0.016, 'heavy');
  near(later.sits.lean, 0.125, 'lean');
  assert.equal(later.sits.turn, 0.2);
  assert.equal(later.style, 'bun');
  assert.equal(older({ ...look, lines: 1 }, 20).lines, 1.2);
  assert.equal(older({ ...look, lines: 1 }, 20).grey, 0.8);
  for (const [who, look_] of Object.entries(LOOKS))
    assert.deepEqual(
      apart(look_, older(look_, 19)).filter(x => x !== 'lines'),
      [],
      who,
    );
  // 24 and 52 in the winter of the fire, 27 when the next owner has come, nineteen winters later in the court.
  assert.deepEqual(
    [0, 1, 2].map(act => [yearsSince(act, 'end'), yearsSince(act, 'court')]),
    [
      [10, 19],
      [7, 16],
      [0, 9],
    ],
  );
});

test('a blow shows, one from before you shuts an eye, and the years heal it', () => {
  const calm = { blows: 0, harl: false };
  assert.deepEqual(injuries(calm, PEOPLE.ilen), { wounds: 0, shut: false });
  assert.deepEqual(injuries({ blows: 2, harl: false }, PEOPLE.ilen, 0), { wounds: 2, shut: false });
  assert.deepEqual(injuries({ blows: 1, harl: true }, PEOPLE.ilen, 0), { wounds: 3, shut: false });
  assert.deepEqual(injuries(calm, PEOPLE.jory), { wounds: 1, shut: true });
  assert.deepEqual(injuries({ blows: 1, harl: true }, PEOPLE.jory, 0), { wounds: 4, shut: true });
  assert.deepEqual(injuries(calm, PEOPLE.jory, yearsSince(2, 'court')), { wounds: 0, shut: false });
  assert.deepEqual(injuries(calm, undefined, 0), { wounds: 0, shut: false });
  // Jory is the only one who comes like that.
  assert.deepEqual(
    Object.keys(PEOPLE).filter(who => injuries(calm, PEOPLE[who]).shut),
    ['jory'],
  );
});

const QUIET_ENDINGS = ['paid', 'blame', 'quiet', 'empty', 'hollow'];
const THINGS = 'folder hole files sheet money typewriter hooks coins struck telephone glass'.split(' ');
test('every ending of every chapter has a picture, and no two show the same', () => {
  const all = [...ENDINGS.map(e => `base_${e}`), ...QUIET_ENDINGS.map(e => `quiet_${e}`), ...VERDICTS.map(e => `transcript_${e}`)];
  assert.deepEqual(Object.keys(CLOSINGS), all);
  const seen = ({ things, people: there, door, chair, lamp, sun }) =>
    JSON.stringify([things, there.map(p => p[0]), door[1] > 0.5, chair, lamp[1] > 0.3, sun[1] > 0.3]);
  for (const chapter of ['base', 'quiet', 'transcript']) {
    const pictures = Object.entries(CLOSINGS).filter(([key]) => key.startsWith(chapter));
    assert.equal(new Set(pictures.map(([, scene]) => seen(scene))).size, 5, chapter);
  }
  for (const [key, scene] of Object.entries(CLOSINGS)) {
    assert.ok(['set', 'aside', 'none'].includes(scene.chair), key);
    assert.ok(
      scene.things.every(thing => THINGS.includes(thing)),
      key,
    );
    for (const way of ['from', 'to', 'look']) assert.ok(scene[way].length === 3 && scene[way].every(Number.isFinite), `${key} ${way}`);
    for (const pair of ['lamp', 'sun', 'door'])
      assert.ok(scene[pair].length === 2 && scene[pair].every(v => v >= 0 && v <= 1), `${key} ${pair}`);
    for (const [who, x, z, turn] of scene.people) {
      assert.ok(who === 'opener' || LOOKS[who], `${key} ${who}`);
      assert.ok([x, z, turn].every(Number.isFinite), `${key} ${who}`);
    }
  }
  assert.deepEqual(
    Object.entries(CLOSINGS).map(([key, { things, people: there, hands }]) =>
      [key, ...things, ...there.map(([who, , , , carries]) => (carries ? `${who}+${carries}` : who)), ...(hands ? ['hands'] : [])].join(
        ' ',
      ),
    ),
    [
      'base_kept folder hands',
      'base_record hole files',
      'base_door opener',
      'base_nobody sheet hole',
      'base_chair',
      'quiet_paid money tam+coats guard',
      'quiet_blame typewriter dov guard guard',
      'quiet_quiet',
      'quiet_empty typewriter edda voss osric',
      'quiet_hollow hooks coins',
      'transcript_own files toll',
      'transcript_liar struck',
      'transcript_orders telephone ministry',
      'transcript_open oda ilen bram teya',
      'transcript_witness glass casp',
    ],
  );
  assert.ok(CLOSING_SECONDS >= 2 && CLOSING_SECONDS <= 5 && CALM_SECONDS >= 1 && CALM_SECONDS < CLOSING_SECONDS && SKIP_AFTER < 1);
});

const ended = (chapter, end, files, more = {}) => ({ chapter, end, files, ...more });
const was = (who, memory) => ({ who, memory });
const names = tale => closingOf(tale).people.map(p => p[0]);
const place = (key, at = 0) => CLOSINGS[key].people[at].slice(1);

test('the door is opened by whoever owes you nothing, and Wyn has gone already', () => {
  const nell = ended('base', 'door', [was('wyn', 'hurt'), was('nell', 'fair')]);
  assert.deepEqual(closingOf(nell), { ...CLOSINGS.base_door, people: [['nell', ...place('base_door')]] });
  assert.deepEqual(names(ended('base', 'door', [was('wyn', 'fair'), was('nell', 'fair')])), []);
});

test('in the other chapters everybody comes who belongs there', () => {
  assert.deepEqual(closingOf(ended('quiet', 'paid', [was('tam', 'fair')])), CLOSINGS.quiet_paid);
  assert.deepEqual(closingOf(ended('quiet', 'blame', [was('dov', 'dead')])), CLOSINGS.quiet_blame);
});

test('in the court nobody stands who is dead', () => {
  const court = (end, ...dead) => ended('transcript', end, [], { trial: {}, past: { files: dead.map(who => was(who, 'dead')) } });
  assert.deepEqual(names(court('open')), ['oda', 'ilen', 'bram', 'teya']);
  assert.deepEqual(names(court('open', 'oda', 'bram')), ['nell', 'ilen', 'anselm', 'teya']);
  assert.deepEqual(closingOf(court('open', 'oda')).people[0], ['nell', ...place('transcript_open')]);
  assert.deepEqual(names(court('open', 'oda', 'ilen', 'bram', 'teya', 'nell', 'anselm')), ['jory', 'sela', 'pell', 'harl']);
  assert.deepEqual(names(court('open', 'oda', 'ilen', 'nell', 'anselm', 'jory', 'sela', 'pell', 'harl')), ['bram', 'teya']);
  assert.deepEqual(names(court('witness')), ['casp']);
  assert.deepEqual(closingOf(court('witness', 'casp')).people, [['renn', ...place('transcript_witness')]]);
  assert.deepEqual(names(court('own')), ['toll']);
  assert.deepEqual(names(court('orders')), ['ministry']);
});
