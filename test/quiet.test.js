// The Quiet Room: three clients, what can be sold, and the last evening.
import { test, assert } from '../testlib/soft.js';
import fs from 'node:fs';
import { CASES, actNow, caseOf, favour, keep, move, moves, newTale, record, restore, tally } from '../src/story.js';
import {
  BELIEVED,
  CLIENTS,
  FALSE_SALE,
  QUIET_CASES,
  QUIET_ENDINGS,
  QUIET_PEOPLE,
  SALE,
  clientOf,
  mostTrusting,
  tellings,
} from '../src/quiet.js';

const WORDS = new Function(
  `${['words', 'words-water', 'words-carrow', 'words-chair', 'words-quiet', 'words-trial'].map(f => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n')}\nreturn WORDS`,
)();
const missing = need => need.filter(key => !WORDS.en[key]);

const go = (t, ...list) => {
  for (const m of list) move(t, m);
  return t;
};

// A story in the report of a case, with these answers heard, in order: [question, answer].
const reporting = (at, heard, more = {}) => {
  const t = newTale(5, 'quiet');
  for (let n = 0; n < at; n++) go(t, 'go', 'close', 'sign', 'go', 'go');
  go(t, 'go');
  for (const [q, answer, way = 'patience'] of heard) t.session.heard.push({ q, answer, way, hurt: false, sealed: false, checked: null });
  Object.assign(t.session, more);
  return go(t, 'close');
};

const toTell = (trust, more = {}) => {
  const t = reporting(3, [], more);
  go(t, 'sign', 'go');
  Object.assign(t.trust, trust);
  return t;
};

test('four cases, hired by each client in turn and then by whoever trusts you most', () => {
  const t = newTale(1, 'quiet');
  const seen = [];
  for (let n = 0; n < 4; n++) {
    assert.deepEqual([t.phase, actNow(t).owner], ['brief', 'quiet']);
    seen.push([caseOf(t).id, t.hirer]);
    if (n < 3) go(t, 'go', 'close', 'sign', 'go', 'go');
  }
  // After three empty reports all of them trust you equally little: then it is the first in the list.
  assert.deepEqual(seen, [
    ['porter', 'carrow'],
    ['exchange', 'bureau'],
    ['bridge', 'water'],
    ['assistant', 'bureau'],
  ]);
  assert.deepEqual(t.trust, { bureau: -3, water: -3, carrow: -3 });
  assert.equal(mostTrusting({ bureau: 0, water: 1, carrow: 1 }), 'water');
  assert.equal(mostTrusting({ bureau: 0, water: 0, carrow: 2 }), 'carrow');
  assert.equal(clientOf({ trust: { bureau: 0, water: 5, carrow: 2 } }, QUIET_CASES.assistant), 'water');
  assert.equal(clientOf({ trust: { bureau: 0, water: 5, carrow: 2 } }, QUIET_CASES.porter), 'carrow');
});

test('what a client thinks of you goes with you into their case, and comes back with the report', () => {
  const t = reporting(0, [
    [0, 1],
    [1, 1],
    [2, 0],
  ]);
  go(t, 'sign');
  assert.deepEqual([t.standing, t.trust], [2, { bureau: 0, water: 0, carrow: 2 }]);
  go(t, 'go', 'go');
  assert.deepEqual([t.hirer, t.standing, favour(t)], ['bureau', 0, 1]);
  t.trust.water = 4;
  go(t, 'go', 'close', 'sign', 'go', 'go');
  assert.deepEqual([t.hirer, t.standing, favour(t)], ['water', 4, 2]);
});

test('what was heard can be sold once, to whoever wants it and did not hire you', () => {
  const t = reporting(0, [
    [0, 2],
    [0, 0],
    [2, 0],
  ]);
  go(t, 'write:0:-', 'sign');
  assert.deepEqual(moves(t), ['go']);
  go(t, 'go');
  assert.equal(t.phase, 'trade');
  assert.deepEqual(moves(t), ['sell:0:bureau', 'sell:0:water', 'sell:2:bureau', 'sell:2:water', 'go']);
  const { hit } = t.files[0];
  go(t, 'sell:0:bureau');
  assert.deepEqual(t.files[0].sales, [{ q: 0, to: 'bureau', answer: 0 }]);
  assert.equal(t.files[0].hit, hit + 3);
  assert.equal(t.trust.bureau, SALE);
  assert.deepEqual(moves(t), ['sell:2:bureau', 'sell:2:water', 'go']);
  go(t, 'sell:2:water');
  assert.deepEqual(moves(t), ['go']);
  assert.throws(() => move(t, 'sell:0:water'));
});

test('false goods come back, and a client notices what is no longer only theirs', () => {
  const sold = (answer, write) => {
    const t = reporting(0, [[0, answer]]);
    if (write) go(t, 'write:0:-');
    go(t, 'sign', 'go');
    const before = { ...t.trust };
    go(t, 'sell:0:water', 'go');
    return [CLIENTS.map(c => t.trust[c] - before[c]), t.news];
  };
  assert.deepEqual(sold(0), [[0, SALE, -1], [{ what: 'shared', who: 'carrow' }]]);
  assert.deepEqual(sold(0, true), [[0, SALE, 0], []]);
  assert.deepEqual(sold(1), [[0, SALE - FALSE_SALE, 0], [{ what: 'false', who: 'water' }]]);
  assert.deepEqual(sold(2, true), [[0, SALE - FALSE_SALE, 0], [{ what: 'false', who: 'water' }]]);
});

test('on the last evening you tell one of them, nobody, or a false name', () => {
  const t = toTell({});
  assert.deepEqual([t.phase, moves(t)], ['tell', ['tell:none', 'tell:other', 'tell:bureau', 'tell:water', 'tell:carrow']]);
  const hit = t.files[3].hit;
  const trust = t.trust.water;
  go(t, 'tell:water');
  assert.deepEqual([t.phase, t.end, t.files[3].memory, t.files[3].hit], ['end', 'paid', 'dead', hit + 12]);
  assert.equal(t.trust.water, trust + SALE);
  assert.deepEqual(moves(t), []);
  const blamed = toTell({});
  assert.equal(blamed.files[0].memory, 'fair');
  go(blamed, 'tell:other');
  assert.deepEqual([blamed.end, blamed.files[0].memory, blamed.files[3].memory], ['blame', 'dead', 'fair']);
  const gone = toTell({});
  gone.files[0].memory = 'dead';
  assert.ok(!moves(gone).includes('tell:other'));
});

test('if you tell nobody, one client has to believe you', () => {
  const low = { bureau: -5, water: -5, carrow: -5 };
  for (const client of CLIENTS) {
    assert.equal(go(toTell({ ...low, [client]: BELIEVED }), 'tell:none').end, 'quiet');
    assert.equal(go(toTell({ ...low, [client]: BELIEVED - 1 }), 'tell:none').end, 'empty');
  }
});

test('if Tam dies across the table there is nobody left to name', () => {
  const t = reporting(3, [], { died: true });
  go(t, 'sign', 'go');
  assert.deepEqual([t.phase, t.end, t.files[3].memory], ['end', 'hollow', 'dead']);
});

test('the cases hold together: three answers each, clues from before, buyers who are not the client', () => {
  const order = Object.keys(QUIET_CASES);
  for (const [n, def] of Object.values(QUIET_CASES).entries()) {
    assert.equal(CASES[def.id], def);
    assert.ok(QUIET_PEOPLE[def.who].age >= 18);
    for (const x of def.asks) {
      assert.equal(x.hit.length, 3);
      if (x.echo) assert.ok(order.indexOf(x.echo.id) < n && QUIET_CASES[x.echo.id].asks[x.echo.q]);
      if (!def.client) continue;
      assert.ok(Object.keys(x.sold).length && !(def.client in x.sold));
      for (const [to, harm] of Object.entries(x.sold)) assert.ok(CLIENTS.includes(to) && harm >= 0);
    }
  }
  assert.equal(JSON.stringify(Object.values(QUIET_CASES).map(c => [c.id, c.turns, c.order, c.client, c.asks])), TABLE);
  assert.equal(JSON.stringify(QUIET_PEOPLE), FOLK);
});

test('everything that can be sold, and everybody who buys, has words', () => {
  const need = [
    'act_quiet',
    's_stall_quiet',
    's_harl_quiet',
    'diedReport_quiet',
    'news_false',
    'news_shared',
    'u_none',
    'g_none',
    'g_other',
    'g_client',
  ];
  for (const client of CLIENTS)
    need.push(
      `cl_${client}`,
      `u_${client}`,
      ...['pell', 'favour0', 'favour1', 'favour2', 'moreSays', 'noLine'].map(key => `${key}_q_${client}`),
    );
  for (const def of Object.values(QUIET_CASES)) if (def.client) need.push(...def.asks.map(x => `t_${def.id}_${x.id}`));
  for (const end of QUIET_ENDINGS) need.push(`g_${end}Title`, `g_${end}`, `g_${end}2`);
  assert.deepEqual(missing(need), []);
});

test('a story of the quiet room can be saved, and its record read', () => {
  const t = reporting(0, [[0, 0]]);
  t.session.heard.length = 0; // only what the moves themselves bring about is saved
  t.report = [null, null, null];
  go(t, 'sign', 'go', 'go', 'go', 'ask:0:patience', 'ask:0:pressure');
  const back = restore(JSON.parse(JSON.stringify(keep(t))));
  assert.deepEqual(back, t);
  const ended = go(toTell({}), 'tell:bureau');
  const kept = record(ended);
  assert.deepEqual([kept.chapter, kept.end, kept.trust, 'said' in kept, 'told' in kept], ['quiet', 'paid', ended.trust, false, false]);
  assert.equal(tally(ended).dead, 1);
});

test('any possible moves lead to an end, and every ending can be reached', () => {
  const ends = new Set();
  let n = 11;
  const dice = k => (n = (n * 48271) % 2147483647) % k;
  for (let seed = 0; seed < 250; seed++) {
    const t = newTale(seed, 'quiet');
    let steps = 0;
    while (t.phase !== 'end' && steps++ < 400) {
      const can = moves(t);
      move(t, seed % 5 === 0 && can.some(m => m.endsWith(':pain')) ? can.find(m => m.endsWith(':pain')) : can[dice(can.length)]);
    }
    assert.equal(t.phase, 'end');
    ends.add(t.end);
  }
  assert.deepEqual([...ends].sort(), [...QUIET_ENDINGS].sort());
});

// The numbers as they were when the first game was saved. A save is played again from its moves, so a changed number changes old stories.
const TABLE =
  '[["porter",8,null,"carrow",[{"id":"carries","proof":{"against":[2]},"hit":[2,1,0],"sold":{"bureau":3,"water":1}},{"id":"from","proof":{"fits":[0],"against":[2]},"hit":[0,2,0],"sold":{"bureau":1}},{"id":"to","proof":{"fits":[0]},"hit":[1,1,0],"sold":{"water":1,"bureau":2}}]],["exchange",9,null,"bureau",[{"id":"calls","proof":{"fits":[0],"against":[1]},"hit":[0,3,0],"sold":{"water":0,"carrow":2}},{"id":"line","proof":{"fits":[0],"against":[2]},"hit":[0,5,0],"sold":{"carrow":1}},{"id":"warned","echo":{"id":"porter","q":0},"hit":[4,2,0],"sold":{"water":1,"carrow":6}}]],["bridge",9,4,"water",[{"id":"crossed","proof":{"against":[2]},"echo":{"id":"porter","q":2},"hit":[1,2,0],"sold":{"bureau":9,"carrow":4}},{"id":"paid","proof":{"fits":[0]},"hit":[0,1,0],"sold":{"bureau":0,"carrow":1}},{"id":"wren","echo":{"id":"porter","q":1},"hit":[0,1,0],"sold":{"bureau":1,"carrow":1}}]],["assistant",9,3,null,[{"id":"lists","proof":{"fits":[0],"against":[2]},"echo":{"id":"bridge","q":2},"hit":[0,0,0]},{"id":"money","echo":{"id":"bridge","q":1},"hit":[0,0,0]},{"id":"you","hit":[0,0,0]}]]]';
const FOLK =
  '{"dov":{"age":44,"fear":40,"trust":20,"strength":85,"nerves":1.1,"frail":1,"keen":0.2},"ines":{"age":36,"fear":30,"trust":10,"strength":75,"nerves":0.9,"frail":1.1,"keen":0.6},"matti":{"age":63,"fear":15,"trust":25,"strength":60,"nerves":0.7,"frail":1.5,"keen":0.4},"tam":{"age":29,"fear":45,"trust":40,"strength":80,"nerves":1.2,"frail":1,"keen":0.8}}';

test('the quiet room begins without trust and without news', () => {
  const t = newTale(1, 'quiet');
  assert.deepEqual([t.trust, t.news], [{ bureau: 0, water: 0, carrow: 0 }, []]);
});

test('nobody can be blamed who is dead, and every case belongs to the quiet room', () => {
  const tale = memory => ({ files: [{ id: 'porter', memory }] });
  const all = CLIENTS.map(client => `tell:${client}`);
  assert.deepEqual(tellings(tale('fair')), ['tell:none', 'tell:other', ...all]);
  assert.deepEqual(tellings(tale('dead')), ['tell:none', ...all]);
  assert.deepEqual([...new Set(Object.values(QUIET_CASES).map(c => c.owner))], ['quiet']);
});
