// Players for the tests: each looks at the story and answers with one move. They sign the last answer that no paper contradicts.
import { CHAPTERS, actFiles, caseOf, move, moves, newTale } from '../src/story.js';
import { canCheck, latest } from '../src/session.js';

export function bot(wayFor, { order = 'refuse', checks = true, more = true, end = 'keep', say = ['2', '2', '2'] } = {}) {
  return t => {
    const s = t.session;
    const can = moves(t);
    if (['brief', 'after', 'dawn'].includes(t.phase)) return 'go';
    if (t.phase === 'night') return end;
    if (t.phase === 'chair') {
      const want = `say:${say[t.chair.q]}`;
      return can.includes(want) ? want : 'say:1';
    }
    const asks = caseOf(t).asks.map((_, q) => q);
    const bad = q => {
      const h = latest(s, q);
      return !h || h.checked === 'clash';
    };
    if (t.phase === 'report') {
      const wrong = asks.find(q => t.report[q] !== null && latest(s, q)?.checked === 'clash');
      return wrong === undefined ? 'sign' : `write:${wrong}:-`;
    }
    if (can[0] === 'order:obey') return `order:${order}`;
    if (can.includes('more')) return more && asks.some(bad) ? 'more' : 'close';
    if (can.length === 1) return 'close';
    if (checks) {
      const q = asks.find(n => canCheck(s, n));
      if (q !== undefined) return `check:${q}`;
    }
    const q = asks.find(bad);
    return q === undefined ? 'close' : `ask:${q}:${wayFor(s, q)}`;
  };
}

export const BOTS = {
  gentle: bot(s => (s.used % 3 === 1 ? 'kindness' : 'patience')),
  brutal: bot(() => 'pain', { order: 'obey', checks: false }),
  brutalChecks: bot(() => 'pain', { order: 'obey' }),
  hard: bot(s => (s.used % 2 ? 'threat' : 'pressure'), { order: 'obey' }),
  softThenPain: bot(s => (s.used < 4 ? 'kindness' : 'pain'), { order: 'obey' }),
  painThenSoft: bot(s => (s.blows ? 'patience' : 'pain'), { order: 'obey' }),
  turnAbout: bot(s => (s.used % 2 ? 'pain' : 'kindness'), { order: 'obey' }),
  softThenThreat: bot(s => (s.used < 4 ? 'patience' : 'threat'), { order: 'stall' }),
  bargains: bot(s => (s.used < 2 ? 'kindness' : 'bargain')),
  tricks: bot(s => (s.seenThrough ? 'patience' : 'trick'), { order: 'stall' }),
};

export function playThrough(player, seed) {
  const t = newTale(seed);
  for (let n = 0; t.phase !== 'end'; n++) {
    if (n > 1200) throw Error(`stuck in ${t.phase}`);
    move(t, player(t));
  }
  return t;
}

// Whole games, measured act by act: a list with one entry for each owner.
export function measure(player, games = 400) {
  const all = Array.from({ length: games }, (_, i) => playThrough(player, i + 1));
  return CHAPTERS[0].acts.map((_, act) => sumUp(all.map(t => actFiles(t, act))));
}

function sumUp(all) {
  const sum = { asked: 0, signed: 0, right: 0, used: 0, first: 0, late: 0, dead: 0, said: 0, saidTrue: 0, hit: 0, standing: 0 };
  for (const files of all) {
    sum.standing += files.at(-1).standing;
    for (const f of files) {
      sum.asked += f.report.length;
      sum.signed += f.report.filter(a => a !== null).length;
      sum.right += f.report.filter(a => a === 0).length;
      sum.used += f.used;
      sum.late += f.late;
      sum.dead += f.died;
      sum.said += f.heard.length;
      sum.saidTrue += f.heard.filter(h => h.answer === 0).length;
      sum.hit += f.hit;
    }
  }
  const games = all.length;
  const cases = games * 4;
  return {
    right: sum.right / sum.asked,
    wrong: (sum.signed - sum.right) / sum.asked,
    saidTrue: sum.saidTrue / sum.said,
    turns: sum.used / cases,
    late: sum.late / cases,
    dead: sum.dead / cases,
    hit: sum.hit / games,
    standing: sum.standing / games,
    perTurn: sum.said / sum.used,
  };
}
