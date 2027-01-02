async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  // Every screen, in one language after another, and in Chinese in a light theme too (repeat 9): nothing cut off or squeezed, nothing left in English, no letter the fonts lack.
  const turns = ['', 'en', 'pt', 'es', 'fr', 'de', 'zh', 'zh light', ''];
  const turn = Number(localStorage.getItem('turn') ?? 0);
  const [now, light] = turns[turn].split(' ');
  const next = turns[turn + 1]?.split(' ');
  const errs = [];
  const $ = id => document.getElementById(id);
  const key = `omarchy-game:${T.name}:lang`;
  const said = JSON.parse(localStorage.getItem('said') ?? '{}');
  const lang = document.documentElement.lang;
  const family = getComputedStyle(document.body).fontFamily;
  const short = e => e.textContent.trim().slice(0, 30);
  const theme = getComputedStyle(document.documentElement).getPropertyValue('--background');
  if (light && theme !== '#eff1f5') errs.push(`the theme isn't light but ${theme}`);
  if (now && lang !== (now === 'zh' ? 'zh-CN' : now)) errs.push(`speaks ${lang}, not ${now}`);

  const lines = e => {
    const range = document.createRange();
    range.selectNodeContents(e);
    return new Set([...range.getClientRects()].filter(r => r.width).map(r => Math.round(r.bottom / 8))).size;
  };
  // Two texts, one under the other, in one button: two lines are right.
  const layers = e => [...e.children].some(c => getComputedStyle(c).display === 'block');
  const seen = (id, box) => {
    if (!box.getClientRects().length) errs.push(`${id} doesn't show`);
    for (const e of [box, ...box.querySelectorAll('button, p, h1, h2, h3, td, li, .row > span, #bar > *')])
      if (e.getClientRects().length && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline')
        errs.push(`${id}: "${short(e)}" is cut off`);
    const r = box.getBoundingClientRect();
    const text = box.textContent;
    if (r.left < 0 || r.right > innerWidth) errs.push(`${id} is wider than the window`);
    if (r.top < 0 || (['title', 'paused'].includes(id) && r.bottom > innerHeight))
      errs.push(`${id} is ${Math.round(r.height)} high, more than the window`);
    if (now === 'zh')
      for (const e of box.querySelectorAll('h1, button, td.key, .row > span'))
        if (e.getClientRects().length && !layers(e) && [...e.textContent.trim()].length <= 8 && lines(e) > 1)
          errs.push(`${id}: "${short(e)}" is squeezed onto ${lines(e)} lines`);
    if (/\{|undefined|NaN/.test(text)) errs.push(`${id}: ${text.match(/.{0,20}(\{|undefined|NaN).{0,20}/)[0]}`);
    if (now === 'en') said[id] = text;
    else if (now && said[id] === text) errs.push(`${id} is still in English`);
  };
  // All three chapters, with every card on the way, the same for each language. The court hears the story just played.
  const WAYS = ['patience', 'bargain', 'threat', 'pain', 'kindness', 'trick', 'pressure'];
  let past;
  for (const chapter of ['base', 'quiet', 'transcript']) {
    T.show('playing');
    T.reset(7, chapter, past);
    let n = 0;
    for (let step = 0; step < 700; step++) {
      T.tick(400);
      await wait(5);
      if (T.busy) {
        T.tick(400);
      }
      while (T.closing) T.tick(120);
      const s = T.tale.session;
      const room = !T.card;
      if (room) {
        for (const id of ['bar', 'file', 'talk']) {
          const box = document.getElementById(id);
          const r = box.getBoundingClientRect();
          if (r.bottom > innerHeight + 1 || r.top < -1) errs.push(`${id} is outside`);
          seen(`${chapter} room ${step} ${id}`, box);
        }
      } else seen(`${chapter} card ${step}`, $('card'));
      if (T.tale.phase === 'end') break;
      const can = T.moves();
      const asks = can.filter(m => m.startsWith('ask'));
      const checks = can.filter(m => m.startsWith('check'));
      T.go(
        asks.length
          ? (checks[0] ?? `ask:${n++ % (asks.length / 7)}:${WAYS[n % 7]}`)
          : can.includes('sign')
            ? 'sign'
            : can[step % can.length],
      );
    }
    if (T.tale.phase !== 'end') errs.push(`${chapter} is stuck at ${T.card}`);
    past ??= T.record(T.tale);
  }
  for (const id of ['title', 'options', 'paused', 'help']) {
    if (id === 'options') $('to-options').click();
    else T.show(id);
    await wait(30);
    seen(id, document.querySelector(`#${id} > div`));
    if (
      id === 'options' &&
      ![...document.querySelectorAll('#options button')].some(b => b.textContent === '简体中文' && b.lang === 'zh-CN')
    )
      errs.push('Chinese is not among the languages');
  }

  // Every letter of every text, drawn and compared with two that no font has.
  const paper = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  paper.canvas.width = paper.canvas.height = 40;
  const ink = (letter, font = family) => {
    paper.clearRect(0, 0, 40, 40);
    paper.font = `28px ${font}`;
    paper.fillText(letter, 4, 30);
    return paper
      .getImageData(0, 0, 40, 40)
      .data.filter((_, i) => i % 4 === 3)
      .join();
  };
  const lacking = new Set([ink(' '), ink('\u{10FFFF}'), ink('\u0378')]);
  const letters = new Set([
    ...Object.values(T.words)
      .flatMap(w => (typeof w === 'string' ? [w] : Object.values(w)))
      .join('')
      .replace(/\s/g, ''),
  ]);
  const missing = [...letters].filter(c => lacking.has(ink(c)));
  if (missing.length) errs.push(`no letter for ${missing.join(' ')}`);
  // Chinese must have its own shapes, not the Japanese ones. Only a computer with both fonts can tell.
  const [sc, jp] = ['SC', 'JP'].map(k => ink('骨', `"Noto Sans CJK ${k}"`));
  const told = sc !== jp;
  if (now === 'zh' && told && ink('骨') !== sc) errs.push('Chinese in the shapes of another language');

  T.show('title');
  localStorage.setItem('said', JSON.stringify(said));
  localStorage.setItem('turn', turn + 1);
  if (next?.[0]) localStorage.setItem(key, JSON.stringify(next[0]));
  else localStorage.removeItem(key);
  if (!next) {
    localStorage.removeItem('said');
    localStorage.removeItem('turn');
  }
  const palette = {
    mode: 'light',
    background: '#eff1f5',
    foreground: '#4c4f69',
    accent: '#1e66f5',
    muted: '#bcc0cc',
    red: '#d20f39',
    green: '#40a02b',
    yellow: '#df8e1d',
    blue: '#1e66f5',
    magenta: '#ea76cb',
    cyan: '#179299',
    orange: '#fe640b',
  };
  const plain = location.hash.replace(/&palette=.*/, '');
  history.replaceState(null, '', next?.[1] ? `${plain}&palette=${encodeURIComponent(JSON.stringify(palette))}` : plain);
  return JSON.stringify({ ok: !errs.length, lang, chosen: turns[turn], letters: letters.size, shapes: told, errs: errs.slice(0, 8) });
}
