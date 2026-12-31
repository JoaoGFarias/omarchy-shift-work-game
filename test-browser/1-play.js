async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // The first case by keyboard alone: the warning, the demand, the room, the report, what came of it. The story is left there, saved.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async (n = 3) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  };
  addEventListener('error', e => errs.push(e.message));
  const key = async (k, c = k) => {
    const at = document.activeElement ?? document.body;
    const down = new KeyboardEvent('keydown', { key: k, code: c, bubbles: true, cancelable: true });
    at.dispatchEvent(down);
    if (!down.defaultPrevented && at.tagName === 'BUTTON' && ['Enter', 'Space'].includes(c)) at.click();
    await frames();
    at.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: c, bubbles: true }));
    await frames();
  };
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(30);
    return !!f();
  };
  const idle = () =>
    until(() => {
      T.tick(60);
      return !T.busy;
    });
  const choose = async match => {
    const there = () => document.activeElement.tagName === 'BUTTON' && match.test(document.activeElement.textContent);
    for (let i = 0; i < 40 && !there(); i++) await key('ArrowDown');
    const right = there();
    await key(' ', 'Space');
    return right;
  };
  localStorage.removeItem(`omarchy-game:${T.name}:state`);
  await key(' ', 'Space');
  out.started = await until(() => T.state === 'playing');
  out.warned = T.card === 'warn' && /adult/.test($('card-text').textContent);
  out.focusInCard = $('card').contains(document.activeElement);
  out.agreed = (await choose(/I am an adult/)) && (await until(() => T.card === 'brief1'));
  await choose(/brought in/);
  out.room = await until(() => T.tale.phase === 'room' && !T.card);
  await idle();
  await key('ArrowRight');
  await key('ArrowLeft');
  out.wayFocus = !!document.activeElement.closest('#ways');
  await key('ArrowDown');
  out.asking = $('asks').children[1].getAttribute('aria-pressed') === 'true';
  out.paper = /North Landing 40/.test($('papers').textContent);
  await key('1', 'Digit1');
  out.waited = await until(() => T.tale.session.used === 1);
  await idle();
  await key('Enter');
  await idle();
  out.asked = T.tale.session.used === 2;
  for (let i = 0; i < 6 && T.tale.session.turns; i++) {
    await key('6', 'Digit6');
    await wait(450);
    await key('6', 'Digit6');
    await idle();
  }
  out.time = await until(() => T.card === 'time');
  await choose(/more time/);
  out.more = await until(() => T.tale.session.turns === 4 && !T.card);
  if (T.tale.session.heard.length) {
    const h = T.tale.session.heard.at(-1);
    while ($('asks').children[h.q].getAttribute('aria-pressed') !== 'true') await key('ArrowUp');
    await key('c', 'KeyC');
    await idle();
    out.checked = T.tale.session.heard.some(x => x.checked) && $('did').textContent.length > 10;
  }
  await key('e', 'KeyE');
  await wait(450);
  await key('e', 'KeyE');
  out.report = await until(() => T.card === 'report');
  await choose(/Sign it/);
  await wait(450);
  await key(' ', 'Space');
  out.after = (await until(() => T.card === 'after1')) && T.tale.files.length === 1;
  await choose(/Close the file/);
  out.second = await until(() => T.card === 'brief2');
  await key('Escape');
  out.paused = await until(() => T.state === 'paused');
  await key('Escape');
  out.back = await until(() => T.state === 'playing');
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
