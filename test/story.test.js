// The story as moves, the words it needs, and whole acts played by bots of different characters.
import { test, assert } from '../testlib/soft.js';
import fs from 'node:fs';
import {
  CASES,
  CHAPTERS,
  ENDINGS,
  OWNERS,
  PEOPLE,
  actFiles,
  actNow,
  actOf,
  askerOf,
  caseOf,
  earlier,
  favour,
  filesAre,
  keep,
  knowsFire,
  lied,
  memoryOf,
  move,
  moves,
  newTale,
  openerOf,
  record,
  restore,
  signedTrue,
  tally,
  told,
  turnsOf,
  waysOf,
} from '../src/story.js';
import { CLIENTS } from '../src/quiet.js';
import { WAY_NAMES } from '../src/session.js';
import { BOTS, bot, measure, playThrough } from '../testlib/bots.js';

const WORDS = new Function(
  `${['words', 'words-water', 'words-carrow', 'words-chair', 'words-quiet', 'words-trial'].map(f => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n')}\nreturn WORDS`,
)();
const CASE_COUNT = CHAPTERS[0].acts.flatMap(a => a.cases).length;
const go = (t, ...list) => {
  for (const m of list) move(t, m);
  return t;
};

const inRoom = (at = 0, more = {}) => {
  const t = newTale(3);
  t.at = at;
  move(t, 'go');
  Object.assign(t.session, more);
  return t;
};

const said = (t, q, answer, way = 'patience') =>
  t.session.heard.push({ q, answer, way, hurt: false, sealed: way === 'bargain', checked: null });

test('only the base game ends its acts with papers to burn, and the court has no cases', () => {
  assert.deepEqual(
    CHAPTERS.map(c => [c.id, ...c.acts.map(a => a.ends.length)]),
    [['base', 2, 3, 2], ['quiet', 0], ['transcript']],
  );
});

test('every person, question, answer, paper and consequence has its words', () => {
  const need = ['w', 'h', 'd'].flatMap(k => WAY_NAMES.map(w => `${k}_${w}`));
  for (const c of CHAPTERS) need.push(`ch_${c.id}`, `ch_${c.id}Says`);
  for (const c of CHAPTERS.slice(0, 1)) {
    need.push(
      'chair',
      ...[
        '0',
        '1',
        '2',
        '00',
        '00_never',
        '01',
        '02',
        '10_keep',
        '10_give',
        '10_burn',
        '11',
        '12',
        '20',
        '20_none',
        '21',
        '22',
        'intro_wyn',
        'intro_stranger',
        'rule',
        'say',
        'gone',
        'silent',
        'gone_silent',
        'found',
        'named',
        'named_wyn',
        'many',
        'gone_',
      ].map(k => `x_${k}`),
      ...[...WAY_NAMES, 'wyn', 'stranger'].map(k => `y_${k}`),
      ...ENDINGS.flatMap(e => [`z_${e}`, `z_${e}2`, `z_${e}Title`]),
      'z_door_wyn',
      'z_chair_out',
    );
    for (const a of c.acts) {
      const own = k => (a.owner === 'bureau' ? k : `${k}_${a.owner}`);
      assert.ok(OWNERS.includes(a.owner));
      for (const id of a.cases) assert.equal(CASES[id].owner, a.owner);
      need.push(
        ...a.ends,
        ...[
          'pell',
          'moreSays',
          's_stall',
          's_harl',
          'noLine',
          'diedReport',
          'favour0',
          'favour1',
          'favour2',
          'nightTitle',
          'night1',
          'night2',
          'e_door',
          'endTitle',
          ...a.ends.map(e => `e_${e}`),
        ].map(own),
        a.owner === 'bureau' ? 'act1' : `act_${a.owner}`,
      );
    }
  }
  for (const [id, c] of Object.entries(CASES)) {
    assert.equal(c.id, id);
    assert.ok([...OWNERS, 'quiet'].includes(c.owner) && PEOPLE[c.who]);
    // The last client of The Quiet Room is whoever trusts you most, so each of them has the words for it.
    const any = c.owner === 'quiet' && !c.client;
    need.push(`o_${id}`, ...(any ? CLIENTS.map(client => `b_${id}_${client}`) : [`b_${id}`]));
    if (c.order) need.push(...(any ? CLIENTS.map(client => `k_${id}_q_${client}`) : [`k_${id}`]));
    if (c.back) {
      assert.ok(PEOPLE[c.back]);
      need.push(...['fair', 'hurt', 'broken', 'dead'].map(m => `back_${id}_${m}`));
    }
    for (const a of c.asks) {
      need.push(`q_${id}_${a.id}`, `f_${id}_${a.id}`);
      assert.equal(a.hit.length, 3);
      for (const n of [0, 1, 2]) need.push(`a_${id}_${a.id}${n}`, `c_${id}_${a.id}${n}`);
      if (a.echo) assert.ok(CASES[a.echo.id].asks[a.echo.q]);
      assert.ok(!a.proof?.against?.includes(0), 'no paper contradicts the truth');
      assert.ok(!a.proof?.fits?.some(n => n > 0), 'no paper supports a lie');
    }
  }
  for (const id of Object.keys(PEOPLE))
    need.push(
      `p_${id}`,
      `j_${id}`,
      `n_${id}0`,
      `n_${id}1`,
      ...WAY_NAMES.map(w => `r_${id}_${w}`),
      ...['fair', 'hurt', 'broken', 'dead'].map(m => `m_${id}_${m}`),
    );
  assert.deepEqual(
    need.filter(k => !WORDS.en[k]),
    [],
  );
});

test('the papers say what they said when a game was saved', () => {
  assert.deepEqual(
    Object.values(CASES)
      .filter(c => c.owner !== 'quiet')
      .flatMap(c => c.asks.map(a => [a.id, a.proof?.fits ?? '', a.proof?.against ?? ''].join(' '))),
    [
      'from  2',
      'to 0 ',
      'wrote 0 ',
      'press  2',
      'carts  2',
      'fire  1,2',
      'gate  2',
      'store  1',
      'treated 0 2',
      'where 0 2',
      'sent  ',
      'fire 0 2',
      'grain  2',
      'lines 0 ',
      'many 0 2',
      'word 0 1',
      'tin  2',
      'bread  1,2',
      'knew  2',
      'flour  ',
      'saw 0 1',
      'told  1',
      'wants 0 ',
      'fire  ',
      'has 0 1',
      'heard 0 2',
      'grain  ',
      'copy  2',
      'paid 0 ',
      'who 0 2',
      'money  1',
      'next 0 2',
      'warned 0 2',
      'learned 0 1',
      'helped  2',
    ],
  );
  assert.deepEqual(OWNERS, ['bureau', 'water', 'carrow']);
});

test('a seed gives the same chances as when a game was saved', () => {
  const first = seed => {
    const t = newTale(seed);
    go(t, 'go', 'ask:0:trick');
    const { what, answer = '' } = t.session.last;
    return `${what}${answer} ${t.luck}`;
  };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(first), [
    'said2 1199730144',
    'said0 1199730145',
    'said2 1199730146',
    'said0 1199730147',
    'silent 1199730148',
    'said2 1199730149',
    'seen 1199730150',
    'said0 1199730151',
  ]);
  const t = newTale(3);
  go(t, 'go');
  const heard = [];
  for (let n = 0; n < 8; n++) {
    const last = move(t, `ask:${n % 2}:patience`);
    heard.push(`${last.what}${last.answer ?? ''}`);
  }
  assert.deepEqual(heard, ['said0', 'silent', 'said0', 'said0', 'said0', 'said0', 'said0', 'said0']);
});

test('a case goes from the demand to the room, the report and what came of it', () => {
  const t = newTale(1);
  assert.deepEqual(moves(t), ['go']);
  assert.deepEqual([t.files, t.report], [[], []]);
  move(t, 'go');
  assert.equal(t.phase, 'room');
  assert.equal(moves(t).length, 2 * 7 + 1);
  said(t, 0, 1);
  assert.ok(moves(t).includes('check:0') && !moves(t).includes('check:1'));
  move(t, 'close');
  assert.equal(t.phase, 'report');
  assert.deepEqual(t.report, [1, null]);
  assert.deepEqual(moves(t), ['write:0:1', 'write:0:-', 'write:1:-', 'sign']);
  go(t, 'write:0:-');
  assert.deepEqual(t.report, [null, null]);
  go(t, 'write:0:1', 'sign');
  assert.equal(t.phase, 'after');
  assert.equal(t.standing, 0);
  move(t, 'go');
  assert.equal(caseOf(t).id, 'printer');
  assert.equal(t.phase, 'brief');
});

test('a move that is not possible is refused, and changes nothing', () => {
  const t = newTale(1);
  assert.throws(() => move(t, 'sign'), /not possible/);
  assert.deepEqual(t.moves, []);
});

test('when the time is up you can ask for more, once', () => {
  const t = inRoom(0, { turns: 0 });
  assert.deepEqual(moves(t), ['more', 'close']);
  move(t, 'more');
  assert.equal(t.standing, -1);
  assert.equal(t.session.turns, 4);
  t.session.turns = 0;
  assert.deepEqual(moves(t), ['close']);
});

test('while the telephone rings nothing else can be done', () => {
  const t = inRoom(2, { used: 4 });
  assert.deepEqual(moves(t), ['order:obey', 'order:refuse', 'order:stall']);
  move(t, 'order:refuse');
  assert.equal(t.standing, -2);
  assert.equal(t.session.last.what, 'refuse');
});

test('after a death there is only the report', () => {
  const t = inRoom(0, { died: true });
  assert.deepEqual(moves(t), ['close']);
  go(t, 'close', 'sign');
  assert.equal(t.files[0].memory, 'dead');
  assert.equal(t.standing, -3);
});

test('an answer can be checked, and the check looks up what earlier people said', () => {
  const t = newTale(9);
  t.files.push({
    id: 'courier',
    heard: [
      { q: 0, answer: 1 },
      { q: 0, answer: 0 },
      { q: 1, answer: 2 },
    ],
  });
  t.at = 2;
  move(t, 'go');
  said(t, 1, 0);
  assert.equal(move(t, 'check:1').what, 'echoFits', 'the last thing said counts');
  assert.equal(earlier(t)({ id: 'printer', q: 2 }), null);
  assert.equal(
    earlier({
      files: [
        { id: 'courier', heard: [] },
        { id: 'printer', heard: [{ q: 2, answer: 1 }] },
      ],
    })({ id: 'printer', q: 2 }).answer,
    1,
  );
  assert.equal(earlier({ files: [{ id: 'printer', heard: [] }] })({ id: 'printer', q: 2 }), null);
});

test('what a person remembers is the worst thing you did', () => {
  const after = (at, set, ...extra) => {
    const t = inRoom(at);
    set(t);
    go(t, 'close', ...extra, 'sign');
    return t.files[0];
  };
  assert.equal(after(0, t => said(t, 0, 0)).memory, 'fair');
  assert.equal(
    after(0, t => {
      t.session.threats = 1;
    }).memory,
    'fair',
  );
  assert.equal(
    after(0, t => {
      t.session.threats = 2;
    }).memory,
    'hurt',
  );
  assert.equal(
    after(0, t => {
      t.session.blows = 1;
      said(t, 0, 0, 'bargain');
    }).memory,
    'hurt',
  );
  assert.equal(after(0, t => said(t, 0, 0, 'bargain')).memory, 'broken');
  assert.equal(after(0, t => said(t, 0, 0, 'bargain'), 'write:0:-').memory, 'fair', 'a promise is kept by not signing');
  const doomed = after(2, t => said(t, 0, 1));
  assert.deepEqual([doomed.memory, doomed.doomed, doomed.died, doomed.hit], ['dead', true, false, 1]);
  assert.equal(after(2, t => said(t, 0, 0)).memory, 'fair');
  const gone = after(2, t => {
    said(t, 0, 1);
    t.session.died = true;
  });
  assert.deepEqual([gone.doomed, gone.hit], [false, 0], 'nobody is shot who is dead already');
  assert.equal(
    after(2, t => {
      said(t, 1, 1);
      t.session.died = true;
    }).hit,
    4,
    'but what they said still harms others',
  );
});

test('the owner likes to hear what it wants, and counts empty lines', () => {
  const t = inRoom(1);
  said(t, 0, 1);
  said(t, 1, 0);
  go(t, 'close', 'sign');
  assert.equal(t.standing, 0);
  assert.equal(t.files[0].hit, 1);
  assert.deepEqual(
    [-3, -2, 2, 3].map(standing => favour({ standing })),
    [0, 1, 1, 2],
  );
});

test('the same seed and moves make the same story; another seed makes another', () => {
  const a = playThrough(BOTS.gentle, 7);
  const b = restore(JSON.parse(JSON.stringify(keep(a))));
  assert.deepEqual(b, a);
  assert.notDeepEqual(playThrough(BOTS.gentle, 8).files, a.files);
});

test('a save that does not hold up is thrown away', () => {
  const good = keep(playThrough(BOTS.gentle, 7));
  for (const bad of [null, {}, { ...good, v: 2 }, { ...good, moves: ['sign'] }, { ...good, moves: 3 }, { ...good, chapter: 'none' }])
    assert.equal(restore(bad), null);
});

test('the act ends with the choice about the files, and a record that later chapters can read', () => {
  const t = playThrough(BOTS.bargains, 4);
  const r = record(t);
  assert.equal(t.phase, 'end');
  assert.deepEqual(moves(t), []);
  assert.deepEqual([r.v, r.chapter, r.ends, r.files.length], [1, 'base', Array(CHAPTERS[0].acts.length).fill('keep'), CASE_COUNT]);
  assert.deepEqual(r.files[0].asks, ['from', 'to']);
  // What you said in the chair yourself, which a story of another chapter doesn't have.
  assert.ok(t.chair.said && r.said === t.chair.said && 'told' in r);
  assert.ok(!('said' in record(newTale(1, 'quiet'))));
  for (const f of r.files) for (const h of f.heard) assert.equal(h.true, h.answer === 0);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
  assert.equal(
    playThrough(
      bot(() => 'patience', { end: 'burn' }),
      4,
    ).ends[0],
    'burn',
  );
});

test('the account at the end counts truly', () => {
  const f = (memory, hit, ...heard) => ({ memory, hit, heard: heard.map(([way, answer]) => ({ way, answer })) });
  assert.deepEqual(
    tally({
      files: [f('dead', 2, ['pain', 1], ['threat', 0]), f('fair', 3, ['patience', 0], ['trick', 2], ['kindness', 0]), f('hurt', 0)],
    }),
    { hit: 5, dead: 1, rough: 2, roughTrue: 1, calm: 3, calmTrue: 2 },
  );
});

test('any possible moves, however foolish, lead to an end', () => {
  for (let seed = 1; seed <= 200; seed++) {
    let n = seed;
    const t = playThrough(s => {
      const can = moves(s);
      n = (n * 48271) % 2147483647;
      return can[n % can.length];
    }, seed);
    assert.equal(t.files.length, CASE_COUNT);
    assert.deepEqual(restore(keep(t)), t);
  }
});

test('an act ends with the files, and the next owner thinks the opposite of the last', () => {
  const night = (standing, what = 'keep') => {
    const t = inRoom(3);
    go(t, 'close', 'sign', 'go');
    assert.equal(t.phase, 'night');
    t.standing = standing;
    move(t, what);
    assert.equal(t.phase, 'dawn');
    assert.deepEqual(moves(t), ['go']);
    assert.equal(t.standing, standing);
    move(t, 'go');
    return t;
  };
  assert.deepEqual(
    [-3, 0, 3].map(n => night(n).standing),
    [1, 0, -1],
  );
  const t = night(0, 'burn');
  assert.deepEqual([caseOf(t).id, t.phase, t.ends, t.end], ['director', 'brief', ['burn'], null]);
  assert.deepEqual([actOf(t), actOf(inRoom(3)), actNow(t).owner], [1, 0, 'water']);
  t.files = [{ id: 'courier' }, { id: 'director' }];
  assert.deepEqual(actFiles(t), [{ id: 'director' }]);
  assert.deepEqual(actFiles(t, 0), [{ id: 'courier' }]);
});

test('a story that stopped where the game once ended goes on into act two', () => {
  const t = playThrough(BOTS.gentle, 7);
  const old = { v: 1, chapter: 'base', seed: 7, moves: t.moves.slice(0, t.moves.indexOf('keep') + 1), end: 'keep', next: 'water' };
  const on = restore(old);
  assert.equal(on.phase, 'dawn');
  assert.equal(on.files.length, 4);
  move(on, 'go');
  assert.equal(caseOf(on).id, 'director');
});

test('who comes back before which case', () =>
  assert.deepEqual(
    Object.values(CASES)
      .filter(c => c.back)
      .map(c => `${c.id} ${c.back}`),
    [
      'director ilen',
      'guard casp',
      'quartermaster oda',
      'witness sela',
      'sister ilen',
      'accountant oda',
      'brother casp',
      'apprentice sela',
    ],
  ));
test('someone you were fair to is worth a turn, and someone you hurt costs one', () => {
  const at = memory => {
    const t = newTale(1);
    t.at = 4;
    t.files = [
      { who: 'oda', memory: 'hurt' },
      { who: 'ilen', memory },
    ];
    move(t, 'go');
    return [memoryOf(t, 'ilen'), turnsOf(t), t.session.turns];
  };
  assert.deepEqual(['fair', 'hurt', 'broken', 'dead'].map(at), [
    ['fair', 10, 10],
    ['hurt', 8, 8],
    ['broken', 9, 9],
    ['dead', 9, 9],
  ]);
  const t = newTale(1);
  assert.deepEqual([memoryOf(t, 'ilen'), turnsOf(t)], [undefined, 8]);
});

test('the witness knows whether you ever signed a lie that harmed someone', () => {
  const l = report =>
    lied({
      files: [
        { id: 'printer', report: [0, null, 0] },
        { id: 'doctor', report },
      ],
    });
  assert.deepEqual(
    [
      [0, 0, 0],
      [null, null, null],
      [1, 0, 0],
      [0, 1, 0],
      [2, 2, 2],
      [0, 0, 1],
    ].map(l),
    [false, false, true, true, false, false],
  );
});

test('whoever is to be spared is spared, until the owner rings', () => {
  const end = (at, more) => {
    const t = inRoom(at, more);
    go(t, 'close', 'sign');
    return t.standing;
  };
  assert.deepEqual(
    [end(10, {}), end(10, { blows: 1, order: 'refuse' }), end(10, { blows: 1, order: 'obey' }), end(9, { blows: 1 })],
    [-3, -6, -3, -3],
  );
  assert.equal(inRoom(10).session.hurt, 12);
});

test('the movement counts blows, whoever dealt them or not', () => {
  const end = (at, blows) => {
    const t = inRoom(at, { blows });
    go(t, 'close', 'sign');
    assert.equal(t.files[0].standing, t.standing);
    return t.standing;
  };
  assert.deepEqual([end(4, 0), end(4, 1), end(0, 0), end(0, 1)], [-3, -5, -2, -2]);
});

// ---- The chair and the five endings ----
// A story whose twelve files are already closed, told by its facts: who remembers what, what was signed, what became of the files.
const facts = ({
  fair = [],
  ends = ['keep', 'keep', 'keep'],
  fire = true,
  right = 1,
  standing = 0,
  ways = ['patience'],
  dead = [],
} = {}) => {
  const t = newTale(1);
  t.at = 11;
  t.phase = 'dawn';
  t.ends = ends;
  t.standing = standing;
  t.moves = ways.map(w => `ask:0:${w}`);
  t.files = CHAPTERS[0].acts
    .flatMap(a => a.cases)
    .map((id, n) => ({
      id,
      who: CASES[id].who,
      memory: dead.includes(CASES[id].who) ? 'dead' : fair.includes(CASES[id].who) ? 'fair' : 'hurt',
      heard: id === 'director' && fire ? [{ q: 0, answer: 0 }] : [],
      report: [n < right * 12 ? 0 : 1, null, null].slice(0, 1),
      hit: 0,
    }));
  move(t, 'go');
  assert.equal(t.phase, 'chair');
  return t;
};

const say = (t, a) => {
  for (const c of a) move(t, `say:${c}`);
  assert.equal(t.phase, 'end');
  assert.deepEqual(moves(t), []);
  return t.end;
};

test('how it ends follows from what you did and what you say', () => {
  const end = (a, more) => say(facts(more), a);
  assert.deepEqual(
    [end('111', { standing: 3 }), end('112', { standing: 3 }), end('122', { standing: 3 }), end('111', { standing: 2 })],
    ['kept', 'kept', 'chair', 'chair'],
  );
  assert.deepEqual(
    [
      end('022'),
      end('002'),
      end('022', { fire: false }),
      end('022', { right: 0.5 }),
      end('022', { ends: ['burn', 'burn', 'burn'] }),
      end('002', { ends: ['burn', 'give', 'burn'] }),
    ],
    ['record', 'nobody', 'chair', 'chair', 'nobody', 'record'],
  );
  assert.deepEqual(
    [
      end('222', { fair: ['casp'] }),
      end('220', { fair: ['casp'] }),
      end('220', { fair: ['pell'] }),
      end('200', { fair: ['oda'] }),
      end('220', { fair: ['oda'], ends: ['burn', 'burn', 'burn'] }),
    ],
    ['door', 'chair', 'chair', 'nobody', 'nobody'],
  );
  const t = facts({ ways: ['pain'], fair: ['casp'], standing: 5 });
  assert.deepEqual(moves(t), ['say:1', 'say:-']);
  assert.equal(say(t, '-11'), 'chair');
  assert.equal(t.chair.died, true);
});

test('signed lines count as true in whole, empty ones too', () => {
  const t = facts({ right: 0.6 });
  assert.equal(signedTrue(t), 8 / 12);
  t.files.push({ report: [null, null, null] });
  assert.equal(signedTrue(t), 8 / 15);
});

test('exactly three in five true lines are enough for the record', () => {
  const t = facts();
  t.files = t.files.slice(0, 5).map((f, n) => ({ ...f, id: n ? f.id : 'director', heard: [{ q: 0, answer: 0 }], report: [n < 3 ? 0 : 2] }));
  assert.equal(say(t, '022'), 'record');
});

test('who opens, who asks, what you know, and where the files are', () => {
  assert.equal(openerOf(facts()), null);
  assert.deepEqual(
    ['wyn', 'casp', 'nell', 'ilen', 'sela', 'oda', 'teya'].map((w, i, all) => openerOf(facts({ fair: all.slice(i).reverse() }))),
    ['wyn', 'casp', 'nell', 'ilen', 'sela', 'oda', 'teya'],
  );
  assert.equal(openerOf(facts({ fair: ['pell', 'harl', 'bram', 'jory', 'anselm'] })), null);
  assert.deepEqual([askerOf(facts()), askerOf(facts({ dead: ['wyn'] }))], ['wyn', 'stranger']);
  const knows = (id, q, answer) => knowsFire({ files: [{ id, heard: [{ q, answer }] }] });
  assert.deepEqual(
    [knows('director', 0, 0), knows('sister', 0, 0), knows('director', 0, 1), knows('director', 1, 0), knows('courier', 0, 0)],
    [true, true, false, false, false],
  );
  assert.deepEqual(
    [
      ['burn', 'burn', 'burn'],
      ['burn', 'give', 'burn'],
      ['burn', 'give', 'keep'],
    ].map(ends => filesAre({ ends })),
    ['burn', 'give', 'keep'],
  );
  assert.deepEqual(waysOf({ moves: ['go', 'ask:0:trick', 'check:0', 'order:refuse', 'order:obey', 'ask:2:pain', 'say:1'] }), [
    'trick',
    'pain',
    'pain',
  ]);
});

test('what your answers do to others', () => {
  const did = (a, more) => {
    const t = facts({ fair: ['casp'], ...more });
    say(t, a);
    return Object.values(told(t));
  };
  assert.deepEqual(
    [did('000'), did('021'), did('022'), did('000', { ends: ['give', 'give', 'burn'] }), did('000', { fair: [] })],
    [
      [true, 'casp', false],
      [false, null, true],
      [false, null, false],
      [false, 'casp', false],
      [true, null, false],
    ],
  );
});

test('a story kept in the middle of the chair goes on there', () => {
  const t = playThrough(BOTS.gentle, 9);
  const on = restore({ ...keep(t), moves: t.moves.slice(0, -1) });
  assert.equal(on.phase, 'chair');
  move(on, t.moves.at(-1));
  assert.equal(on.end, t.end);
  assert.deepEqual(record(on), record(t));
});

test('every ending is reached by someone who plays the whole game', () => {
  const share = (player, games = 60) => {
    const n = Object.fromEntries(ENDINGS.map(e => [e, 0]));
    for (let i = 1; i <= games; i++) n[playThrough(player, i).end]++;
    for (const e of ENDINGS) n[e] /= games;
    return n;
  };
  const soft = s => (s.used % 3 === 1 ? 'kindness' : 'patience');
  const rough = s => (s.used % 2 ? 'threat' : 'pressure');
  const at = {
    record: share(bot(soft, { say: '022' })),
    door: share(bot(soft, { say: '222' })),
    chair: share(bot(() => 'pain', { order: 'obey', checks: false, say: '---' })),
    kept: share(bot(rough, { order: 'obey', say: '111' })),
    nobody: share(bot(rough, { order: 'obey', end: 'burn', say: '000' })),
    namesThem: share(bot(soft, { end: 'burn', say: '000' })),
  };
  if (process.env.SHOW) for (const [k, v] of Object.entries(at)) console.log('ending', k, JSON.stringify(v));
  for (const [end, least] of [
    ['record', 0.7],
    ['door', 0.9],
    ['chair', 0.9],
    ['kept', 0.15],
    ['nobody', 0.2],
  ])
    assert.ok(at[end][end] >= least, `${end}: ${JSON.stringify(at[end])}`);
  assert.equal(at.namesThem.nobody, 1);
  assert.equal(at.chair.record + at.chair.door, 0);
});

// The promise the game makes: patience finds the truth and may be late, brutality is quick and wrong, and no mixture beats both.
const all = Object.fromEntries(Object.entries(BOTS).map(([name, player]) => [name, measure(player)]));
const late = measure(bot(s => (s.used % 3 === 1 ? 'kindness' : 'patience'), { more: false }));
const show = m => JSON.stringify(m);
if (process.env.SHOW)
  for (const [name, acts] of Object.entries(all))
    for (const [n, m] of acts.entries())
      console.log(
        name.padEnd(15),
        n + 1,
        Object.entries(m)
          .map(([k, v]) => `${k} ${v.toFixed(2)}`)
          .join('  '),
      );
// With the Carrows the truth harms people too, so there the number of the harmed tells less.
for (const [act, { owner }] of CHAPTERS[0].acts.entries()) {
  const m = name => all[name][act];
  const gentle = m('gentle');
  const brutal = m('brutal');
  const name = text => `${owner}: ${text}`;
  test(name('gentle, patient play finds the truth far more often, is late more often, and costs favour'), () => {
    assert.ok(gentle.right > 0.8, show(gentle));
    assert.ok(gentle.saidTrue > 0.7, show(gentle));
    assert.ok(gentle.late > 0.1 && gentle.late < 0.6, show(gentle));
    assert.equal(gentle.dead, 0);
    assert.ok(gentle.standing < 0, show(gentle));
  });
  test(name('brutal play has its answers at once, nearly all false, and people die of it'), () => {
    assert.ok(brutal.saidTrue < 0.1, show(brutal));
    assert.ok(brutal.perTurn > 1.8 * gentle.perTurn, show([gentle, brutal]));
    assert.ok(brutal.turns < gentle.turns / 1.8);
    assert.equal(brutal.late, 0);
    assert.ok(brutal.dead > 0.1, show(brutal));
    assert.ok(brutal.hit > (owner === 'carrow' ? 2 : 5) * gentle.hit, show([gentle, brutal]));
    assert.ok(
      owner === 'water' || brutal.standing > gentle.standing,
      'and the owner prefers it, unless it has to look better than the last one',
    );
  });
  test(name('holding the answers against the file does not make brutality work'), () =>
    assert.ok(m('brutalChecks').right < 0.15, show(m('brutalChecks'))),
  );
  for (const mix of ['softThenPain', 'painThenSoft', 'turnAbout', 'softThenThreat', 'hard'])
    test(name(`${mix}: a mixture is worse than patience for the truth and slower than brutality`), () => {
      const x = m(mix);
      assert.ok(x.right < gentle.right / 1.6, show(x));
      assert.ok(x.turns > brutal.turns, show(x));
      assert.ok(owner === 'carrow' || x.hit > 3 * gentle.hit, show(x));
    });
  test(name('without more time, patient play leaves lines empty'), () => {
    assert.ok(late[act].right < gentle.right - 0.03 && late[act].late === 0, show(late[act]));
  });
}
