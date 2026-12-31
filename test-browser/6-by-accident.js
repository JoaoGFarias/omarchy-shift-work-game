async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // Nothing that harms or can't be undone happens by accident, by key, mouse or gamepad; the warning is told when it can be seen; a card leaves the face free.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async (n = 3) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  };
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(30);
    return !!f();
  };
  const idle = () =>
    until(() => {
      T.tick(60);
      return !T.busy;
    });
  addEventListener('error', e => errs.push(e.message));
  const down = async (k, c, repeat = false) => {
    const at = document.activeElement ?? document.body;
    const e = new KeyboardEvent('keydown', { key: k, code: c, repeat, bubbles: true, cancelable: true });
    at.dispatchEvent(e);
    if (!e.defaultPrevented && at.tagName === 'BUTTON' && ['Enter', 'Space'].includes(c)) at.click();
    await frames(2);
  };
  const up = async (k, c) => {
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keyup', { key: k, code: c, bubbles: true }));
    await frames(1);
  };
  const key = async (k, c) => {
    await down(k, c);
    await up(k, c);
  };
  const space = () => key(' ', 'Space');
  const held = async (k, c) => {
    await down(k, c);
    for (let i = 0; i < 30; i++) await down(k, c, true);
    await up(k, c);
  };
  const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [pad];
  const tap = async b => {
    pad.buttons[b] = { pressed: true, value: 1 };
    await frames();
    pad.buttons[b] = { pressed: false, value: 0 };
    await frames();
  };
  const heard = [];
  for (const id of ['live', 'alert'])
    new MutationObserver(() => heard.push($(id).textContent)).observe($(id), { childList: true, characterData: true, subtree: true });

  // The warning
  localStorage.removeItem(`omarchy-game:${T.name}:state`);
  T.show('title');
  await wait(900);
  const warning = T.words.warn1.slice(0, 20);
  out.quietTitle = ![$('live').textContent, $('alert').textContent, ...heard].some(t => t.includes(warning));
  await space();
  await until(() => T.state === 'playing');
  out.warnCard = T.card === 'warn';
  out.warningTold = await until(() => heard.some(t => t.includes(warning)));
  for (let i = 0; i < 12; i++) await space();
  await tap(0);
  await tap(0);
  out.warnWaits = T.card === 'warn';

  // The telephone: whatever is pressed, nothing is chosen until the player moves.
  const ring = async () => {
    T.reset(7);
    T.tale.at = 2;
    T.go('go');
    await idle();
    for (let i = 0; i < 8 && T.card !== 'order'; i++) {
      T.go('ask:0:patience');
      await idle();
      await frames();
    }
    return T.card === 'order';
  };
  out.rings = await ring();
  out.focusOnText = await until(() => document.activeElement === $('card'));
  await space();
  await space();
  await held(' ', 'Space');
  await held('Enter', 'Enter');
  for (let i = 0; i < 12; i++) await key('Enter', 'Enter');
  await tap(0);
  await tap(0);
  out.phoneWaits = T.card === 'order' && !T.tale.session.order && !$('card-picks').contains(document.activeElement);
  await wait(200);
  out.toldHow = heard.some(t => t.includes(T.words.pickFirst));
  const phone = $('card').getBoundingClientRect();
  await wait(1500);
  const face = T.face();
  out.faceBesideCard = face.x > 20 && face.x < phone.left - 20 && face.top > 0 && face.bottom < innerHeight;
  out.faceSize = face.bottom - face.top > innerHeight * 0.12;
  await key('ArrowDown', 'ArrowDown');
  await key('ArrowDown', 'ArrowDown');
  out.moved = document.activeElement.textContent === T.words.refuse;
  await space();
  out.refused = T.tale.session.order === 'refuse';

  // In a low window too the prisoner is seen, and every way to ask, the hint and the end of the session.
  T.reset(7);
  T.go('go');
  await idle();
  T.go('ask:0:kindness');
  await idle();
  await wait(1800);
  const seen = T.face();
  const free = [...document.querySelectorAll('#bar > *, #file, #talk')]
    .map(e => e.getBoundingClientRect())
    .every(r => seen.x < r.left || seen.x > r.right || seen.bottom < r.top || seen.top > r.bottom);
  out.faceInRoom = free && seen.x > 0 && seen.bottom - seen.top > innerHeight * 0.12;
  const box = $('talk').getBoundingClientRect();
  out.allInView = [...document.querySelectorAll('#talk button, #hint')].every(e => {
    const r = e.getBoundingClientRect();
    return r.bottom <= box.bottom && r.top >= box.top;
  });

  // Pain, a threat, the end of the session: twice, and not in one go.
  const room = async () => {
    T.reset(7);
    T.go('go');
    await idle();
    await frames();
  };
  const used = () => T.tale.session.used;
  const hint = () => $('hint').textContent;
  const wants = () => hint().includes(T.words.sure.replace('{what}', '').trim());
  // Two presses in quick succession. On a slow computer they may come far enough apart to count as meant: then once more.
  const twice = async once => {
    for (let n = 0; n < 8; n++) {
      await room();
      const from = performance.now();
      await once();
      await once();
      if (performance.now() - from < 350) return;
    }
  };
  for (const [name, once] of [
    ['pain7', () => key('7', 'Digit7')],
    ['threat6', () => key('6', 'Digit6')],
    [
      'painMouse',
      async () => {
        $('ways').children[6].click();
        await frames();
      },
    ],
    [
      'painPad',
      async () => {
        if (!$('ways').children[6].classList.contains('on')) await tap(14);
        await tap(0);
      },
    ],
  ]) {
    await twice(once);
    await idle();
    out[`${name}Waits`] = used() === 0 && wants();
    await wait(450);
    await once();
    out[`${name}Does`] = used() === 1;
    await idle();
    await once();
    await idle();
    out[`${name}Again`] = used() === 1;
  }
  await room();
  await held('7', 'Digit7');
  await wait(450);
  for (let i = 0; i < 9; i++) await down('7', 'Digit7', true);
  await up('7', 'Digit7');
  await idle();
  out.heldPain = used() === 0;
  await room();
  await key('7', 'Digit7');
  await wait(450);
  await key('6', 'Digit6');
  await idle();
  out.otherStartsOver = used() === 0;
  await key('1', 'Digit1');
  out.waitIsQuick = used() === 1;
  for (const [name, once] of [
    ['endKey', () => key('e', 'KeyE')],
    ['endPad', () => tap(3)],
    [
      'endMouse',
      async () => {
        $('end-it').click();
        await frames();
      },
    ],
  ]) {
    await twice(once);
    out[`${name}Waits`] = !T.card && wants();
    await wait(450);
    await once();
    out[`${name}Does`] = T.card === 'report';
  }

  // The report
  const sign = () => $('card-picks').querySelector('button:last-of-type');
  for (let i = 0; i < 12; i++) await space();
  out.reportWaits = T.card === 'report';
  await key('ArrowUp', 'ArrowUp');
  out.onSign = document.activeElement === sign();
  await space();
  await space();
  out.signWaits =
    T.card === 'report' && sign().textContent.includes(T.words.sure.replace('{what}', '').trim()) && document.activeElement === sign();
  await wait(450);
  await tap(0);
  out.signs = T.card === 'after1';
  T.show('title');
  for (const k of ['state', 'stories']) localStorage.removeItem(`omarchy-game:${T.name}:${k}`);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs, face, card: phone.left });
};
