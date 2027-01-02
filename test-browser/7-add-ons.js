async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // The two add-ons, through the buttons a player presses: The Quiet Room to its end, and the court with a finished story.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  addEventListener('error', e => errs.push(e.message));
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(20);
    return !!f();
  };
  const picks = () => [...$('card-picks').querySelectorAll('button:enabled')];
  const pick = async match => {
    const find = () => picks().find(b => match.test(b.textContent));
    if (!(await until(find))) return void errs.push(`no ${match} on ${T.card}: ${picks().map(b => b.textContent)}`);
    find().click();
    await wait(40);
    if (/press again/.test($('card-picks').textContent)) {
      await wait(430);
      picks()
        .find(b => /press again/.test(b.textContent))
        ?.click();
    }
  };
  const lastPicture = async () => {
    const shown = T.closing && !T.card;
    await until(() => {
      T.tick(60);
      return T.card === 'end';
    });
    return shown;
  };
  const chapter = n => $('chapters').children[n];
  const store = (key, value) => localStorage.setItem(`omarchy-game:${T.name}:${key}`, JSON.stringify(value));
  const load = key => JSON.parse(localStorage.getItem(`omarchy-game:${T.name}:${key}`));
  for (const key of ['state', 'state-quiet', 'state-transcript', 'stories', 'chapter'])
    localStorage.removeItem(`omarchy-game:${T.name}:${key}`);
  T.show('title');
  T.reset();
  out.closed = chapter(2).disabled && /Opens when/.test(chapter(2).textContent);
  // The Quiet Room.
  chapter(1).click();
  await pick(/I am an adult/);
  out.hired = /Osric Carrow/.test($('card-over').textContent);
  const play = async answers => {
    await pick(/brought in/);
    await until(() => T.tale.phase === 'room');
    for (const [q, answer] of answers) T.tale.session.heard.push({ q, answer, way: 'patience', hurt: false, sealed: false, checked: null });
    T.go('close');
    await pick(/^Sign it/);
  };
  await play([
    [0, 0],
    [2, 1],
  ]);
  await pick(/Close the file/);
  out.trade = T.card === 'trade0' && picks().length === 5;
  await pick(/Sell it to Edda Lorne/);
  out.sold = T.tale.files[0].sales.length === 1 && /sold to Edda Lorne/.test($('card-text').textContent);
  out.ownSave = !load('state') && load('state-quiet').moves.length > 3;
  await pick(/Put it away/);
  out.news = /Osric Carrow has noticed/.test($('card-text').textContent) && /Voss/.test($('card-over').textContent);
  await play([[0, 1]]);
  await pick(/Close the file/);
  await pick(/Put it away/);
  await play([]);
  await pick(/Close the file/);
  await pick(/Put it away/);
  out.tam = /Green ink/.test($('card-text').textContent);
  await play([[0, 0]]);
  await pick(/Close the file/);
  out.evening = T.card === 'tell' && picks().length === 5;
  await pick(/never a Wren/);
  out.quietPicture = await lastPicture();
  out.ended = T.card === 'end' && T.tale.end === 'empty' && load('stories').at(-1).chapter === 'quiet' && !load('state-quiet');
  await pick(/Back to the title/);
  out.stillClosed = chapter(2).disabled;
  // The Transcript, about a story played by chance, kept as the game keeps it.
  let n = 3;
  const t = T.newTale(8);
  while (t.phase !== 'end') {
    const can = T.movesOf(t);
    T.move(t, can[(n = (n * 48271) % 2147483647) % can.length]);
  }
  store('stories', [T.record(t)]);
  T.reset();
  out.opens = !chapter(2).disabled;
  chapter(2).click();
  await until(() => T.card === 'court' || T.card === 'warn');
  if (T.card === 'warn') await pick(/I am an adult/);
  await pick(/Stand up/);
  const counts = T.tale.trial.counts.length;
  const says = [/^Tell them/, /^Say that you had orders/, /^Say that you do not remember/, /^Say that it did not/];
  for (let i = 0; i < counts; i++) {
    out.happened = (out.happened ?? true) && $('card-text').querySelectorAll('li').length > 0;
    await pick(says[i % 4]);
    await until(() => /^heard/.test(T.card));
    if (i === 1) {
      out.saved = load('state-transcript').moves.length;
      T.reset();
      out.resumed = T.tale.phase === 'heard' && T.tale.trial.at === 1;
    }
    await pick(/Sit down/);
  }
  out.fire = T.card === 'fire';
  await pick(/do not know/);
  out.courtPicture = await lastPicture();
  out.verdict = T.card === 'end' && !!T.tale.end && !/undefined|\{/.test($('card').textContent);
  out.storyKept = load('stories').length === 1;
  await pick(/Back to the title/);
  return JSON.stringify({ ok: counts >= 4 && Object.values(out).every(Boolean) && !errs.length, counts, out, errs });
}
