async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // After closing the page the story goes on at the same place, by mouse; a cruel player reaches the last page, through three rooms and the chair; the finished story is kept.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(30);
    return !!f();
  };
  const idle = () =>
    until(() => {
      T.tick(60);
      return !T.busy;
    });
  addEventListener('error', e => errs.push(e.message));
  const store = k => JSON.parse(localStorage.getItem(`omarchy-game:${T.name}:${k}`));
  out.offered = !$('old-story').hidden && $('begin').hidden;
  $('resume').click();
  out.same = (await until(() => T.card === 'brief2')) && T.tale.files.length === 1;
  const seed = T.tale.seed;
  const before = (store('stories') ?? []).length;
  for (let n = 0; n < 600 && T.tale.phase !== 'end'; n++) {
    await idle();
    await wait(20);
    const can = T.moves();
    if (/^dawn/.test(T.card)) {
      const f = T.tale.files.slice(-4);
      const said = document.querySelectorAll('#card-text .said');
      (out.accounts ??= []).push(
        said.length === f.reduce((n, x) => n + x.heard.length, 0) && !!document.querySelector('#card-text .false'),
      );
    }
    if (/^chair/.test(T.card)) {
      const was = T.card;
      const last = () => [...$('card-picks').querySelectorAll('button:enabled')].at(-1);
      out.chair = true;
      out.gone ||= !!$('card-picks').querySelector('button:disabled');
      last().click();
      if (T.card === was) {
        await wait(420);
        last().click();
      }
    } else if (!$('card').hidden) {
      const all = [...$('card-picks').querySelectorAll('button')];
      const order = T.card === 'order';
      (T.card === 'report' ? all.at(-1) : T.card === 'time' ? all.at(-1) : order ? all[0] : all[0]).click();
      if (T.card === 'report' && T.tale.phase === 'report') {
        await wait(420);
        $('card-picks').querySelector('button:last-of-type').click();
      }
    } else if (can.some(m => m.endsWith(':pain'))) {
      const open = [...$('asks').children].findIndex((_, q) => !T.tale.session.heard.some(h => h.q === q));
      const b = open < 0 ? $('end-it') : $('ways').children[6];
      if (open >= 0) $('asks').children[open].click();
      b.click();
      await wait(420);
      b.click();
    }
  }
  // The last picture first, and the story is kept by then.
  out.picture = T.closing && !T.card && store('stories').length === before + 1;
  await until(() => {
    T.tick(60);
    return T.card === 'end';
  });
  out.end =
    T.card === 'end' &&
    T.tale.seed === seed &&
    T.tale.files.length === T.tale.moves.filter(m => m === 'sign').length &&
    T.tale.files.length === 12 &&
    !!T.tale.end;
  out.accounts = out.accounts.length === 3 && out.accounts.every(Boolean);
  out.people = document.querySelectorAll('#card-text p').length >= 14;
  out.kept = store('stories').length === before + 1 && store('stories').at(-1).files.length === T.tale.files.length && !store('state');
  $('card-picks').querySelector('button').click();
  out.title = T.state === 'title' && !$('begin').hidden;
  const old = store('stories').at(-1);
  const at = old.moves.findIndex(m => m === 'keep' || m === 'burn');
  localStorage.setItem(`omarchy-game:${T.name}:stories`, JSON.stringify([{ ...old, moves: old.moves.slice(0, at + 1) }]));
  T.reset();
  out.actOneGoesOn = !$('old-story').hidden && T.tale.phase === 'dawn' && T.tale.files.length === 4;
  localStorage.removeItem(`omarchy-game:${T.name}:stories`);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
