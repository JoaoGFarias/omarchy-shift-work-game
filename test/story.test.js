// The story as moves, the words it needs, and whole acts played by bots of different characters.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASES, CHAPTERS, OWNERS, PEOPLE, caseOf, earlier, favour, keep, move, moves, newTale, record, restore, tally } from '../src/story.js';
import { WAY_NAMES } from '../src/session.js';
import { BOTS, bot, measure, playThrough } from '../testlib/bots.js';

const WORDS = new Function(`${fs.readFileSync(new URL('../src/words.js', import.meta.url), 'utf8')}\nreturn WORDS`)();
const go = (t, ...list) => { for (const m of list) move(t, m); return t; }, inRoom = (at = 0, more = {}) => { const t = newTale(3); t.at = at; move(t, 'go'); Object.assign(t.session, more); return t; };
const said = (t, q, answer, way = 'patience') => t.session.heard.push({ q, answer, way, hurt: false, sealed: way === 'bargain', checked: null });

test('every person, question, answer, paper and consequence has its words', () => {
  const need = ['w', 'h', 'd'].flatMap(k => WAY_NAMES.map(w => `${k}_${w}`));
  for (const c of CHAPTERS) { need.push(`ch_${c.id}`, `ch_${c.id}Says`, ...c.ends, ...c.ends.map(e => `e_${e}`)); assert.ok(OWNERS.includes(c.next)); for (const id of c.cases) assert.ok(CASES[id]); }
  for (const [id, c] of Object.entries(CASES)) {
    assert.equal(c.id, id); assert.ok(OWNERS.includes(c.owner) && PEOPLE[c.who]); need.push(`b_${id}`, `o_${id}`); if (c.order) need.push(`k_${id}`);
    for (const a of c.asks) { need.push(`q_${id}_${a.id}`, `f_${id}_${a.id}`); assert.equal(a.hit.length, 3); for (const n of [0, 1, 2]) need.push(`a_${id}_${a.id}${n}`, `c_${id}_${a.id}${n}`); if (a.echo) assert.ok(CASES[a.echo.id].asks[a.echo.q]); assert.ok(!a.proof?.against?.includes(0), 'no paper contradicts the truth'); assert.ok(!a.proof?.fits?.some(n => n > 0), 'no paper supports a lie'); }
  }
  for (const id of Object.keys(PEOPLE)) need.push(`p_${id}`, `j_${id}`, `n_${id}0`, `n_${id}1`, ...WAY_NAMES.map(w => `r_${id}_${w}`), ...['fair', 'hurt', 'broken', 'dead'].map(m => `m_${id}_${m}`));
  assert.deepEqual(need.filter(k => !WORDS.en[k]), []);
});
test('the papers say what they said when a game was saved', () => {
  assert.deepEqual(Object.values(CASES).flatMap(c => c.asks.map(a => [a.id, a.proof?.fits ?? '', a.proof?.against ?? ''].join(' '))), ['from  2', 'to 0 ', 'wrote 0 ', 'press  2', 'carts  2', 'fire  1,2', 'gate  2', 'store  1', 'treated 0 2', 'where 0 2', 'sent  ']);
  assert.deepEqual(OWNERS, ['bureau', 'water', 'carrow']);
});
test('a seed gives the same chances as when a game was saved', () => {
  const first = seed => { const t = newTale(seed); go(t, 'go', 'ask:0:trick'); const { what, answer = '' } = t.session.last; return `${what}${answer} ${t.luck}`; };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(first), ['said2 1199730144', 'said0 1199730145', 'said2 1199730146', 'said0 1199730147', 'silent 1199730148', 'said2 1199730149', 'seen 1199730150', 'said0 1199730151']);
  const t = newTale(3); go(t, 'go'); const heard = []; for (let n = 0; n < 8; n++) { const last = move(t, `ask:${n % 2}:patience`); heard.push(`${last.what}${last.answer ?? ''}`); } assert.deepEqual(heard, ['said0', 'silent', 'said0', 'said0', 'said0', 'said0', 'said0', 'said0']);
});
test('a case goes from the demand to the room, the report and what came of it', () => {
  const t = newTale(1); assert.deepEqual(moves(t), ['go']); assert.deepEqual([t.files, t.report], [[], []]); move(t, 'go'); assert.equal(t.phase, 'room'); assert.equal(moves(t).length, 2 * 7 + 1); said(t, 0, 1); assert.ok(moves(t).includes('check:0') && !moves(t).includes('check:1'));
  move(t, 'close'); assert.equal(t.phase, 'report'); assert.deepEqual(t.report, [1, null]); assert.deepEqual(moves(t), ['write:0:1', 'write:0:-', 'write:1:-', 'sign']);
  go(t, 'write:0:-'); assert.deepEqual(t.report, [null, null]); go(t, 'write:0:1', 'sign'); assert.equal(t.phase, 'after'); assert.equal(t.standing, 0); move(t, 'go'); assert.equal(caseOf(t).id, 'printer'); assert.equal(t.phase, 'brief');
});
test('a move that is not possible is refused, and changes nothing', () => { const t = newTale(1); assert.throws(() => move(t, 'sign'), /not possible/); assert.deepEqual(t.moves, []); });
test('when the time is up you can ask for more, once', () => { const t = inRoom(0, { turns: 0 }); assert.deepEqual(moves(t), ['more', 'close']); move(t, 'more'); assert.equal(t.standing, -1); assert.equal(t.session.turns, 4); t.session.turns = 0; assert.deepEqual(moves(t), ['close']); });
test('while the telephone rings nothing else can be done', () => { const t = inRoom(2, { used: 4 }); assert.deepEqual(moves(t), ['order:obey', 'order:refuse', 'order:stall']); move(t, 'order:refuse'); assert.equal(t.standing, -2); assert.equal(t.session.last.what, 'refuse'); });
test('after a death there is only the report', () => { const t = inRoom(0, { died: true }); assert.deepEqual(moves(t), ['close']); go(t, 'close', 'sign'); assert.equal(t.files[0].memory, 'dead'); assert.equal(t.standing, -3); });
test('an answer can be checked, and the check looks up what earlier people said', () => {
  const t = newTale(9); t.files.push({ id: 'courier', heard: [{ q: 0, answer: 1 }, { q: 0, answer: 0 }, { q: 1, answer: 2 }] }); t.at = 2; move(t, 'go'); said(t, 1, 0); assert.equal(move(t, 'check:1').what, 'echoFits', 'the last thing said counts');
  assert.equal(earlier(t)({ id: 'printer', q: 2 }), null); assert.equal(earlier({ files: [{ id: 'courier', heard: [] }, { id: 'printer', heard: [{ q: 2, answer: 1 }] }] })({ id: 'printer', q: 2 }).answer, 1); assert.equal(earlier({ files: [{ id: 'printer', heard: [] }] })({ id: 'printer', q: 2 }), null);
});
test('what a person remembers is the worst thing you did', () => {
  const after = (at, set, ...extra) => { const t = inRoom(at); set(t); go(t, 'close', ...extra, 'sign'); return t.files[0]; };
  assert.equal(after(0, t => said(t, 0, 0)).memory, 'fair'); assert.equal(after(0, t => { t.session.threats = 1; }).memory, 'fair'); assert.equal(after(0, t => { t.session.threats = 2; }).memory, 'hurt'); assert.equal(after(0, t => { t.session.blows = 1; said(t, 0, 0, 'bargain'); }).memory, 'hurt');
  assert.equal(after(0, t => said(t, 0, 0, 'bargain')).memory, 'broken'); assert.equal(after(0, t => said(t, 0, 0, 'bargain'), 'write:0:-').memory, 'fair', 'a promise is kept by not signing');
  const doomed = after(2, t => said(t, 0, 1)); assert.deepEqual([doomed.memory, doomed.doomed, doomed.died, doomed.hit], ['dead', true, false, 1]); assert.equal(after(2, t => said(t, 0, 0)).memory, 'fair'); const gone = after(2, t => { said(t, 0, 1); t.session.died = true; }); assert.deepEqual([gone.doomed, gone.hit], [false, 0], 'nobody is shot who is dead already'); assert.equal(after(2, t => { said(t, 1, 1); t.session.died = true; }).hit, 4, 'but what they said still harms others');
});
test('the owner likes to hear what it wants, and counts empty lines', () => { const t = inRoom(1); said(t, 0, 1); said(t, 1, 0); go(t, 'close', 'sign'); assert.equal(t.standing, 0); assert.equal(t.files[0].hit, 1); assert.deepEqual([-3, -2, 2, 3].map(standing => favour({ standing })), [0, 1, 1, 2]); });
test('the same seed and moves make the same story; another seed makes another', () => { const a = playThrough(BOTS.gentle, 7), b = restore(JSON.parse(JSON.stringify(keep(a)))); assert.deepEqual(b, a); assert.notDeepEqual(playThrough(BOTS.gentle, 8).files, a.files); });
test('a save that does not hold up is thrown away', () => { const good = keep(playThrough(BOTS.gentle, 7)); for (const bad of [null, {}, { ...good, v: 2 }, { ...good, moves: ['sign'] }, { ...good, moves: 3 }, { ...good, chapter: 'none' }]) assert.equal(restore(bad), null); });
test('the act ends with the choice about the files, and a record that later chapters can read', () => {
  const t = playThrough(BOTS.bargains, 4), r = record(t); assert.equal(t.phase, 'end'); assert.deepEqual(moves(t), []); assert.deepEqual([r.v, r.chapter, r.end, r.next, r.files.length], [1, 'base', 'keep', 'water', 4]); assert.deepEqual(r.files[0].asks, ['from', 'to']);
  for (const f of r.files) for (const h of f.heard) assert.equal(h.true, h.answer === 0); assert.deepEqual(JSON.parse(JSON.stringify(r)), r); assert.equal(playThrough(bot(() => 'patience', { end: 'burn' }), 4).end, 'burn');
});
test('the account at the end counts truly', () => { const f = (memory, hit, ...heard) => ({ memory, hit, heard: heard.map(([way, answer]) => ({ way, answer })) }); assert.deepEqual(tally({ files: [f('dead', 2, ['pain', 1], ['threat', 0]), f('fair', 3, ['patience', 0], ['trick', 2], ['kindness', 0]), f('hurt', 0)] }), { hit: 5, dead: 1, rough: 2, roughTrue: 1, calm: 3, calmTrue: 2 }); });
test('any possible moves, however foolish, lead to an end', () => { for (let seed = 1; seed <= 300; seed++) { let n = seed; const t = playThrough(s => { const can = moves(s); n = n * 48271 % 2147483647; return can[n % can.length]; }, seed); assert.equal(t.files.length, 4); assert.deepEqual(restore(keep(t)), t); } });

// The promise the game makes: patience finds the truth and may be late, brutality is quick and wrong, and no mixture beats both.
const all = Object.fromEntries(Object.entries(BOTS).map(([name, player]) => [name, measure(player)])), { gentle, brutal } = all, show = m => JSON.stringify(m);
test('gentle, patient play finds the truth far more often, and is late more often', () => { assert.ok(gentle.right > 0.85, show(gentle)); assert.ok(gentle.saidTrue > 0.7, show(gentle)); assert.ok(gentle.late > 0.2 && gentle.late < 0.6, show(gentle)); assert.equal(gentle.dead, 0); });
test('brutal play has its answers at once, nearly all false, and people die of it', () => { assert.ok(brutal.saidTrue < 0.1, show(brutal)); assert.ok(brutal.perTurn > 2 * gentle.perTurn); assert.ok(brutal.turns < gentle.turns / 2); assert.equal(brutal.late, 0); assert.ok(brutal.dead > 0.2); assert.ok(brutal.hit > 10 * gentle.hit); assert.ok(brutal.standing > gentle.standing, 'and the owner prefers it'); });
test('holding the answers against the file does not make brutality work', () => assert.ok(all.brutalChecks.right < 0.1, show(all.brutalChecks)));
for (const name of ['softThenPain', 'painThenSoft', 'turnAbout', 'softThenThreat', 'hard']) test(`${name}: a mixture is worse than patience for the truth and slower than brutality`, () => { const m = all[name]; assert.ok(m.right < gentle.right / 2, show(m)); assert.ok(m.turns > brutal.turns, show(m)); assert.ok(m.hit > 5 * gentle.hit, show(m)); });
test('without more time, patient play leaves lines empty', () => { const m = measure(bot(s => s.used % 3 === 1 ? 'kindness' : 'patience', { more: false })); assert.ok(m.right < gentle.right - 0.05 && m.late === 0, show(m)); });
