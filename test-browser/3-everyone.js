async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async (n = 3) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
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
  addEventListener('error', e => errs.push(e.message));
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const cut = () =>
    [...document.querySelectorAll('.screen.show > div, .screen.show button, #desk button, #bar > *, #file, #talk, #card')]
      .filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.textContent.slice(0, 20));
  out.titleFocus = document.activeElement.closest('#title') !== null;
  key('o', 'KeyO');
  out.options = await until(() => T.state === 'options');
  out.behindIsShut = $('title').inert;
  const rows = [...document.querySelectorAll('#settings .row')];
  rows.find(r => r.querySelectorAll('button').length === 3).children[2].click();
  out.calm = T.calm();
  const pics = rows.find(r => /Pictures/.test(r.textContent));
  pics.children[2].click();
  out.toned = localStorage.getItem(`omarchy-game:${T.name}:toned`) === 'true';
  rows.at(-1).children[1].click();
  out.log = $('log').value.includes('screen') && !/file:|\/home\//.test($('log').value);
  if (cut().length) errs.push(`options cut off: ${cut()}`);
  key('Escape');
  await until(() => T.state === 'title');
  if (cut().length) errs.push(`title cut off: ${cut()}`);
  // A pretend gamepad plays from the title to the first question: A does, the stick moves, X checks, Y ends.
  const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
  navigator.getGamepads = () => [pad];
  const tap = async i => {
    pad.buttons[i].pressed = true;
    await frames();
    pad.buttons[i].pressed = false;
    await frames();
  };
  document.activeElement.blur();
  await tap(0);
  out.padStarts = await until(() => T.card === 'warn');
  for (let i = 0; i < 30 && !(document.activeElement.tagName === 'BUTTON' && /I am an adult/.test(document.activeElement.textContent)); i++)
    await tap(13);
  await tap(0);
  out.padAgrees = await until(() => T.card === 'brief1');
  await wait(700);
  out.toldDemand = /envelope/.test($('live').textContent + $('alert').textContent);
  for (let i = 0; i < 6 && T.tale.phase === 'brief'; i++) await tap(0);
  out.padOpens = await until(() => T.tale.phase === 'room' && !T.card);
  await idle();
  await tap(15);
  await tap(14);
  await tap(0);
  out.padAsks = await until(() => T.tale.session.used === 1);
  await idle();
  await wait(400);
  out.heardIt = $('alert').textContent.length > 20;
  key('i', 'KeyI');
  await frames();
  await wait(250);
  out.info = /Ilen Marsh/.test($('alert').textContent) && /Fear/.test($('alert').textContent);
  if (cut().length) errs.push(`room cut off: ${cut()}`);
  out.named = [...document.querySelectorAll('#desk button')].every(b => b.textContent.trim());
  out.grouped = !!$('ways').getAttribute('aria-label') && !!$('asks').getAttribute('aria-label');
  await tap(3);
  await wait(450);
  await tap(3);
  out.padEnds = await until(() => T.card === 'report');
  key('Escape');
  await until(() => T.state === 'paused');
  await wait(100);
  out.pauseFocus = document.activeElement.closest('#paused') !== null;
  out.deskShut = $('desk').inert;
  if (cut().length) errs.push(`pause cut off: ${cut()}`);
  for (const k of ['state', 'toned', 'comfort']) localStorage.removeItem(`omarchy-game:${T.name}:${k}`);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
