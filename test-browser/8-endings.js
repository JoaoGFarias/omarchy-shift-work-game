async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // Every ending has a last picture of its own before the words. It can be skipped, it waits while the game is paused, it holds still
  // with less motion, and the room is as before for the next story.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  addEventListener('error', e => errs.push(e.message));
  const frames = async (n = 3) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  };
  const until = async f => {
    for (let i = 0; i < 300 && !f(); i++) await wait(30);
    return !!f();
  };
  const key = async (k, c) => {
    const at = document.activeElement ?? document.body;
    for (const type of ['keydown', 'keyup']) {
      at.dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
      await frames();
    }
  };
  const drawn = picture => !!picture?.some((v, n) => v !== picture[n % 4]);
  const ENDS = {
    base: ['kept', 'record', 'door', 'nobody', 'chair'],
    quiet: ['paid', 'blame', 'quiet', 'empty', 'hollow'],
    transcript: ['own', 'liar', 'orders', 'open', 'witness'],
  };
  T.show('playing');
  for (const [chapter, ends] of Object.entries(ENDS)) {
    const seen = {};
    for (const end of ends) {
      T.reset(5, chapter === 'transcript' ? 'base' : chapter);
      T.tale.files.push({ who: 'nell', memory: 'fair' });
      if (chapter === 'base') T.tale.at = 11;
      T.close(chapter, end);
      await frames(4);
      if (!T.closing || T.card || [...$('desk').children].some(e => getComputedStyle(e).visibility !== 'hidden'))
        errs.push(`${chapter} ${end}: the words are there already`);
      // A computer without a graphics card draws only some of the pictures, so this waits for one that was drawn.
      for (let i = 0; i < 40 && !drawn(seen[end]); i++) {
        await frames(1);
        seen[end] = T.picture();
      }
      if (!drawn(seen[end])) errs.push(`${chapter} ${end}: nothing is drawn`);
    }
    ends.forEach((a, i) =>
      ends.slice(i + 1).forEach(b => {
        const apart = seen[a].reduce((sum, v, n) => sum + Math.abs(v - seen[b][n]), 0) / seen[a].length;
        if (apart < 6) errs.push(`${chapter}: ${a} and ${b} look the same (${apart.toFixed(1)})`);
      }),
    );
  }

  // Each chapter played to its end, and left in another way: a key, a click, and time.
  let past;
  const playOut = chapter => {
    T.reset(7, chapter, past);
    for (let step = 0, n = 0; step < 900 && T.tale.phase !== 'end'; step++) {
      const can = T.moves();
      const asks = can.filter(m => m.startsWith('ask'));
      T.go(asks.length ? asks[(n++ * 5) % asks.length] : can.includes('sign') ? 'sign' : can[step % can.length]);
      T.tick(400);
    }
    past ??= T.record(T.tale);
  };
  const done = () => T.card === 'end' && $('card').contains(document.activeElement);
  playOut('base');
  T.reset(7, 'base');
  playOut('base');
  out.restarts = T.closing;
  await key('Escape', 'Escape');
  out.paused = await until(() => T.state === 'paused');
  await wait(300);
  await key('Escape', 'Escape');
  await until(() => T.state === 'playing');
  out.waited = T.closing && !T.card;
  await key(' ', 'Space');
  await wait(900);
  out.still = T.closing || T.card === 'end'; // a slow computer may be through by now
  await key(' ', 'Space');
  out.skipped = await until(done);
  playOut('quiet');
  out.quiet = T.closing && !T.card;
  await wait(900);
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'])
    document.querySelector('canvas').dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, clientX: 90, clientY: 90 }));
  const from = performance.now();
  out.clicked = (await until(done)) && performance.now() - from < 2000;
  playOut('transcript');
  out.court = T.closing && !T.card;
  out.byItself = await until(done);
  out.nothingLeft = (T.reset(), T.view().door === 0 && !T.view().others);

  // Less motion: one still picture.
  T.show('title');
  $('to-options').click();
  [...document.querySelectorAll('#settings .row')].find(r => r.querySelectorAll('button').length === 3).children[2].click();
  out.calm = T.calm();
  T.show('playing');
  T.reset(5, 'quiet');
  T.close('quiet', 'quiet', false);
  await frames(2);
  const first = JSON.stringify(T.view());
  await wait(400);
  out.holds = JSON.stringify(T.view()) === first;
  T.reset();
  localStorage.removeItem(`omarchy-game:${T.name}:comfort`);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs: errs.slice(0, 8) });
}
