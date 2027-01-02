// ---- The game on screen: the file, the talk, the cards, input and sound. The rules are in session.js and story.js. ----
let tale = newTale(1);
let chapter = saved.get('chapter', 'base'); // the one that starts when nothing else is chosen
let wantFresh = false;
let asking = 0;
let wayAt = 0;
let busyFor = 0;
let warned = false;
let said_ = ['', ''];
let toned = saved.get('toned', false);
let hum = null;
let breathIn = 0;
let stepsIn = 6;
let bellIn = 0;
let dim = 1;
let dripped = 0;
const names = question => `${caseOf(tale).id}_${caseOf(tale).asks[question].id}`;
const WHO = id => say(`p_${id}`);
// Lines run together for a screen reader. A line that ends in a closing quote has its mark inside.
const flow = lines =>
  sentences(
    lines.map(line => line.replace(/([.!?。！？…])([”»“])$/, '$1$2$1')),
    LANG,
  ).replace(/([.!?。！？…])([”»“])\1/g, '$1$2');
const gameOptions = row => row(say('pics'), [say('picsFull'), say('picsLess')], toned ? 1 : 0, n => tone(n === 1));
function tone(on) {
  toned = on;
  saved.set('toned', on);
}

function build() {
  buildGlow(0.18, 0.95);
  buildRoom();
  dressRoom('bureau');
  seat('ilen');
  man.group.visible = false;
  buildDesk();
}

function resized() {
  camera.fov = 40;
  camera.updateProjectionMatrix();
  fitPixels();
}

// The prisoner sits in the part of the window that the file leaves free.
function aim(dt) {
  const session = tale.session;
  const talk = state === 'playing' && tale.phase === 'room';
  const lean = act.way === 'pressure' && act.t < SECONDS_ && !calm() ? 0.16 : 0;
  // From the head to the hands, everything must fit between the bar at the top and the talk below.
  if (talk && !shownCard) {
    const [side, words, turns, signs] = ['file', 'talk', 'turns', 'signs'].map(id => $(id).getBoundingClientRect());
    const low = words.left > innerWidth * 0.3;
    const top = (low ? turns : signs).bottom + 6;
    const end = (low ? signs : words).top - 6;
    aim.free = clamp((end - top) / innerHeight, 0.2, low ? 0.62 : 1);
    aim.file = (innerWidth - side.left) / 2;
    aim.low = innerHeight / 2 - (top + end) / 2;
  } else if (state === 'playing' && shownCard && beside()) {
    aim.file = $('card').offsetWidth / 2 + 8;
    aim.low = 0;
    aim.free = 0.62;
  } else if (!talk) {
    aim.file = aim.low = 0;
    aim.free = 0.6;
  }
  const z = talk ? clamp(1.16 / aim.free - 0.75, 0.95, 2.1) - lean : 1.9;
  camera.position.set(
    near_(camera.position.x, talk ? 0 : 0.35, 3, dt),
    near_(camera.position.y, talk ? 1.36 : 1.5, 3, dt),
    near_(camera.position.z, z, 3, dt),
  );
  camera.lookAt(0, 1.05, -0.6);
  camera.setViewOffset(innerWidth, innerHeight, aim.file, aim.low, innerWidth, innerHeight);
  return session;
}

// ---- Saving -------------------------------------------------------------------------------------
// A story that ended where the game used to end goes on from there: it is played again from its moves.
const stories = () => {
  const all = saved.get('stories', []);
  return Array.isArray(all) ? all.filter(story => story?.files) : [];
};

const baseStories = () => stories().filter(story => story.chapter === 'base');
// Each chapter has a save of its own.
const stateOf = id => (id === 'base' ? 'state' : `state-${id}`);
const oldStory = (id = chapter) => {
  if (FIXED_SEED) return null;
  const now = restore(saved.get(stateOf(id), null));
  if (now?.chapter === id) return now;
  if (id !== 'base') return null;
  const old = restore(baseStories().at(-1));
  return old && old.phase !== 'end' ? old : null;
};

// The finished story that a chapter needs, or nothing if it needs none.
const pastFor = id => {
  const { needs } = CHAPTERS.find(c => c.id === id);
  return needs ? (baseStories().findLast(story => story.end) ?? null) : null;
};

const opens = id => !CHAPTERS.find(c => c.id === id).needs || !!pastFor(id);

function save_() {
  if (!FIXED_SEED && tale.phase !== 'end') saved.set(stateOf(tale.chapter), keep(tale));
}

function reset() {
  endClosing();
  if (!CHAPTERS.some(c => c.id === chapter)) chapter = 'base';
  const old = wantFresh ? null : oldStory();
  wantFresh = false;
  if (!opens(chapter)) chapter = 'base';
  tale = old ?? newTale(FIXED_SEED ? _seed : Math.floor(Math.random() * 2 ** 32), chapter, pastFor(chapter));
  warned = !!old;
  asking = wayAt = 0;
  said_ = ['', ''];
  busyFor = 0;
  sure = null;
  shownCard = null;
  dripped = 0;
  for (const m of spots_) m.visible = false;
  dressTitle();
  if (tale.trial) dressRoom('court');
  else if (old && ['room', 'report', 'after', 'chair'].includes(old.phase)) {
    dressRoom(roomNow());
    seat(old.phase === 'chair' ? askerOf(old) : caseOf(old).who, old.phase === 'chair');
  }
  if (old && old.phase === 'room') {
    if (!old.session.died) said_ = ['', say(`o_${old.session.id}`)];
  }
  paint();
}

function dressTitle() {
  const old = oldStory();
  $('begin').hidden = !!old;
  $('old-story').hidden = !old;
  $('chapters').replaceChildren(
    ...CHAPTERS.map(c => {
      const b = document.createElement('button');
      const more = document.createElement('small');
      more.className = 'dim';
      b.append(say(`ch_${c.id}`), more);
      more.textContent = say(opens(c.id) ? `ch_${c.id}Says` : 'ch_needs');
      b.disabled = !opens(c.id);
      b.onclick = () => {
        chapter = c.id;
        if (!FIXED_SEED) saved.set('chapter', c.id);
        reset();
        startRound();
      };
      return b;
    }),
  );
}

$('fresh').onclick = () => {
  wantFresh = true;
  startRound();
};

function screenInput(key) {
  if (state === 'title' && key === 'n' && oldStory()) {
    wantFresh = true;
    startRound();
    return true;
  }
  return false;
}

// ---- What you see on the desk ---------------------------------------------------------------------
const element = (tag, text, name) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (name) e.className = name;
  return e;
};

// What harms or can't be undone waits for a second press of the same thing, by key, mouse or gamepad alike. Two presses
// in one go count as one. Anything else in between, and it starts over.
let sure = null;
const again = (id, what) => {
  if (sure?.id === id) {
    if (performance.now() - sure.at < 400) return false;
    sure = null;
    return true;
  }
  sure = { id, at: performance.now(), text: say('sure', { what }) };
  paint();
  urge(sure.text);
  return false;
};

const HARSH = ['threat', 'pain'];
const press = (text, act_, name) => {
  const b = element('button', text, name);
  b.onclick = () => {
    if (busyFor <= 0) act_();
  };
  return b;
};

function buildDesk() {
  $('ways').setAttribute('aria-label', say('ways'));
  $('asks').setAttribute('aria-label', say('demand'));
  WAY_NAMES.forEach((way, i) => {
    const b = press('', () => {
      aimWay(i);
      doAsk();
    });
    b.append(element('b', String(i + 1)), say(`w_${way}`));
    b.setAttribute('aria-describedby', 'hint');
    b.onpointerenter = b.onfocus = () => aimWay(i);
    $('ways').append(b);
  });
  fill($('check'), 'check');
  fill($('end-it'), 'close');
  $('check').onclick = () => doCheck();
  $('end-it').onclick = () => doEnd();
}

function aimWay(i) {
  if (i !== wayAt) sure = null;
  wayAt = i;
  paintWays();
}

function paintWays() {
  [...$('ways').children].forEach((b, i) => b.classList.toggle('on', i === wayAt));
  put_('hint', sure?.text ?? own(`h_${WAY_NAMES[wayAt]}`));
  $('hint').classList.toggle('sure', !!sure);
}

const signsOf = prisoner => ['fear', 'trust', 'strength'].map(k => say('sign_', { what: say(k), how: say(k + step3(prisoner[k])) }));
const echoOf = question => {
  const { echo } = caseOf(tale).asks[question];
  const entry = echo && earlier(tale)(echo);
  return entry ? { h: entry, who: CASES[echo.id].who, text: say(`a_${echo.id}_${CASES[echo.id].asks[echo.q].id}${entry.answer}`) } : null;
};

// Some words change with the owner: `pell` is the Director in act one, `pell_water` the chair of the tribunal in act two.
// In The Quiet Room some change with the client instead: `pell_q_water`.
const own = (key, gaps) => {
  const { owner } = actNow(tale);
  const byClient = `${key}_q_${tale.hirer}`;
  if (tale.hirer && WORDS[LANG][byClient]) return say(byClient, gaps);
  return say(WORDS[LANG][`${key}_${owner}`] ? `${key}_${owner}` : key, gaps);
};

const actName = () => say(tale.chapter === 'base' && tale.at < 4 ? 'act1' : `act_${actNow(tale).owner}`);
const roomNow = () => (tale.trial ? 'court' : tale.chapter !== 'base' ? actNow(tale).owner : baseRoom());
const baseRoom = () =>
  state === 'title' && tale.phase === 'brief' && !tale.at
    ? 'bureau'
    : ['dawn', 'chair', 'end'].includes(tale.phase)
      ? (OWNERS[actOf(tale) + 1] ?? 'carrow')
      : actNow(tale).owner;
const mark = entry => [say('wayMark', { way: say(`w_${entry.way}`) }), entry.sealed && say('sealedMark')].filter(Boolean).join(' · ');
function paint() {
  $('desk').classList.toggle('closing', closingNow());
  if (tale.trial) {
    paintCard();
    $('desk').classList.toggle('carded', !$('card').hidden);
    return;
  }
  const def = caseOf(tale);
  const session = tale.session;
  const inRoom = tale.phase === 'room' && session;
  paintCard();
  $('desk').classList.toggle('carded', !$('card').hidden);
  if (!inRoom) return;
  if ($('file').dataset.of !== def.owner) {
    $('file').dataset.of = def.owner;
    put_('file-name', own('file'));
    put_('papers-name', own('papers'));
    $('check').replaceChildren(
      ...own('check')
        .split(/(\{C\})/)
        .filter(Boolean)
        .map(p => (p === '{C}' ? element('span', 'C', 'key') : p)),
    );
  }
  put_('who', say('age', { who: WHO(def.who), n: PEOPLE[def.who].age, job: say(`j_${def.who}`) }));
  put_('turns', say('turns', { n: session.turns }));
  $('turns').className = session.turns < 3 ? 'few' : '';
  put_('signs', signsOf(session).join(' · '));
  put_('did', said_[0]);
  put_('says', said_[1]);
  if ($('asks').children.length !== def.asks.length || $('asks').dataset.id !== def.id) {
    $('asks').dataset.id = def.id;
    $('asks').replaceChildren(
      ...def.asks.map((_, question) =>
        press('', () => {
          choose(question);
        }),
      ),
    );
  }
  [...$('asks').children].forEach((b, question) => {
    const entry = latest(session, question);
    const marks = element('span', entry ? mark(entry) : '', 'marks');
    if (entry?.checked) marks.append(' · ', element(entry.checked === 'clash' ? 'b' : 'span', own(`m_${entry.checked}`)));
    b.replaceChildren(
      say(`q_${names(question)}`),
      element('span', entry ? say(`a_${names(question)}${entry.answer}`) : say('noAnswer'), entry ? 'said' : 'said dim'),
      marks,
    );
    b.setAttribute('aria-pressed', question === asking);
  });
  const other = echoOf(asking);
  $('papers').replaceChildren(
    element('p', say(`f_${names(asking)}`)),
    ...(other ? [element('p', say('echoLine', { other: WHO(other.who), text: other.text, way: say(`w_${other.h.way}`) }))] : []),
  );
  $('check').disabled = !moves(tale).includes(`check:${asking}`);
  paintWays();
}

function choose(question) {
  asking = question;
  sure = null;
  paint();
  $('asks').children[question].scrollIntoView({ block: 'nearest' });
  urge(flow([say(`q_${names(question)}`), ...[...$('asks').children[question].children, ...$('papers').children].map(e => e.textContent)]));
}

// Cards: everything that isn't the session itself. Each is a title, some text, and choices.
function cardNow() {
  if (closingNow()) return null;
  if (warned && tale.trial) return courtCard();
  if (warned && tale.trust && ['trade', 'tell', 'end'].includes(tale.phase)) return quietCard();
  const def = tale.trial ? null : caseOf(tale);
  if (!warned) return warnCard();
  return storyCard(def);
}

const warnCard = () => ({
  id: 'warn',
  name: say('warnTitle'),
  text: ['warn1', 'warn2', 'warn3', 'picsSays'].map(k => say(k).replace(/[{}]/g, '')),
  picks: [
    { head: say('pics') },
    {
      text: say('picsFull'),
      on: !toned,
      act: () => {
        tone(false);
        paint();
      },
    },
    {
      text: say('picsLess'),
      on: toned,
      act: () => {
        tone(true);
        paint();
      },
    },
    { head: '' },
    {
      text: say('agree'),
      act: () => {
        warned = true;
        paint();
      },
    },
  ],
});

function storyCard(def) {
  const session = tale.session;
  const who = WHO(def.who);
  const caseNumber = tale.at + 1;
  const quiet = { who };
  if (tale.phase === 'brief')
    return {
      id: `brief${caseNumber}`,
      over: `${actName()} · ${say('caseNo', { n: caseNumber, of: chapterOf(tale).acts.flatMap(a => a.cases).length })} · ${own('pell')}`,
      name: say('age', { who, n: PEOPLE[def.who].age, job: say(`j_${def.who}`) }),
      text: [
        ...(tale.news ?? []).map(({ what, who: client }) => say(`news_${what}`, { who: say(`cl_${client}`) })),
        say(tale.trust && !def.client ? `b_${def.id}_${tale.hirer}` : `b_${def.id}`),
        ...(def.id === 'witness' ? [say(lied(tale) ? 'wit1' : 'wit0')] : []),
        ...(def.back ? [say(`back_${def.id}_${memoryOf(tale, def.back) ?? 'fair'}`)] : []),
        { list: def.asks.map((_, question) => say(`q_${names(question)}`)), head: say('demand') },
        say('turnsGiven', { n: turnsOf(tale) }),
        own(`favour${favour(tale)}`),
      ],
      picks: [{ text: say('open'), act: () => go('go') }],
    };
  if (tale.phase === 'room' && !busyFor) {
    if (session.died)
      return {
        id: 'died',
        name: who,
        text: [say('died', quiet), say('diedSays', quiet)],
        picks: [{ text: say('report'), act: () => go('close') }],
      };
    if (ordered(session, def))
      return {
        id: 'order',
        over: own('pell'),
        name: say('phone'),
        text: [own(`k_${def.id}`)],
        picks: ['obey', 'refuse', 'stall'].map(k => ({ text: say(k), act: () => go(`order:${k}`) })),
      };
    if (session.turns === 0)
      return {
        id: 'time',
        name: say('phone'),
        text: [said_[1], own('outOfTime')],
        picks: moves(tale).map(choice => ({ text: choice === 'more' ? say('more') : say('report'), act: () => go(choice) })),
      };
  }
  if (tale.phase === 'report')
    return {
      id: 'report',
      over: who,
      name: own('report'),
      text: [own('reportSays')],
      picks: [
        ...def.asks.flatMap((_, question) => [
          { head: say(`q_${names(question)}`) },
          ...moves(tale)
            .filter(choice => choice.startsWith(`write:${question}:`))
            .map(choice => {
              const a = choice.split(':')[2];
              const entry = a === '-' ? null : session.heard.findLast(x => x.q === question && x.answer === +a);
              return {
                line: true,
                on: tale.report[question] === (entry ? entry.answer : null),
                text: entry
                  ? say('withNote', {
                      text: say(`a_${names(question)}${a}`),
                      note: [mark(entry), entry.checked && own(`m_${entry.checked}`)].filter(Boolean).join(' · '),
                    })
                  : say('unknown'),
                act: () => go(choice),
              };
            }),
        ]),
        { head: '' },
        {
          text: sure?.id === 'sign' ? sure.text : own('sign'),
          act: () => {
            if (again('sign', own('sign'))) go('sign');
          },
        },
      ],
    };
  if (tale.phase === 'after') {
    const file = tale.files.at(-1);
    return {
      id: `after${caseNumber}`,
      over: who,
      name: say('cameOf'),
      text: [
        ...(file.died ? [own('diedReport')] : []),
        ...file.report
          .map((a, question) =>
            a === null || (file.died && def.asks[question].dooms !== undefined) ? null : say(`c_${names(question)}${a}`),
          )
          .filter(Boolean),
        ...(file.report.includes(null) ? [own('noLine')] : []),
        ...(file.broke ? [say('broke', quiet)] : []),
        ...(def.owner === 'water' && file.blows ? [say('benches_water')] : []),
        ...(disobeyed(def, file) ? [say('spared_carrow')] : []),
        own(`favour${favour(tale)}`),
      ],
      picks: [{ text: own('next'), act: () => go('go') }],
    };
  }
  if (tale.phase === 'night')
    return {
      id: `night${caseNumber}`,
      name: own('nightTitle'),
      text: [own('night1'), own('night2')],
      picks: moves(tale)
        .toSorted((a, b) => (a === 'burn') - (b === 'burn'))
        .map(k => ({ text: say(k), act: () => go(k) })),
    };
  if (tale.phase === 'dawn')
    return {
      id: `dawn${caseNumber}`,
      over: actName(),
      name: own('endTitle'),
      text: actText(),
      picks: [{ text: say('next'), act: () => go('go') }],
    };
  if (tale.phase === 'chair') {
    const chair = tale.chair;
    const asker = say(`y_${askerOf(tale)}`);
    const can = moves(tale);
    const lines = { 0: truthOf(chair.q), 1: say(`x_${chair.q}1`), 2: say(`x_${chair.q}2`), '-': say('x_silent') };
    return {
      id: `chair${chair.used}`,
      over: say('chair'),
      name: say(`x_${chair.q}`),
      text: [
        ...(chair.used === 1 ? [say(`x_intro_${askerOf(tale)}`), say('x_rule')] : []),
        say(`y_${wayNow(chair)}`, { who: asker }),
        signsOf(chair).join(' · '),
      ],
      picks: Object.entries(lines)
        .sort(([a], [b]) => '012-'.indexOf(a) - '012-'.indexOf(b))
        .map(([k, text]) => {
          const choice = `say:${k}`;
          const off = !can.includes(choice);
          return {
            line: true,
            off,
            text: off
              ? say('withNote', { text, note: say(k === '-' ? 'x_gone_silent' : 'x_gone') })
              : sure?.id === choice
                ? sure.text
                : text,
            act: () => {
              if (k === '-' || again(choice, say('x_say'))) go(choice);
            },
          };
        }),
    };
  }
  if (tale.phase === 'end')
    return {
      id: 'end',
      over: say('chair'),
      name: say(`z_${tale.end}Title`),
      text: endText(),
      picks: [
        {
          text: say('toTitle'),
          act: () => {
            reset();
            show('title');
          },
        },
      ],
    };
  return null;
}

// The Quiet Room, when nobody is in the chair: what to sell, whom to tell, and how it ended.
const clientName = id => say(`cl_${id}`);
function quietCard() {
  const def = caseOf(tale);
  const file = tale.files.at(-1);
  const can = moves(tale);
  const goods = choice => {
    const [, question, to] = choice.split(':');
    return { question: Number(question), to };
  };
  const last = question => file.heard.findLast(x => x.q === question);
  const harmOf = sale => def.asks[sale.q].sold[sale.to];
  const toTitle = {
    text: say('toTitle'),
    act: () => {
      reset();
      show('title');
    },
  };
  if (tale.phase === 'trade') {
    const asked = [...new Set(can.filter(c => c !== 'go').map(c => goods(c).question))];
    return {
      id: `trade${tale.at}`,
      over: actName(),
      name: say('tradeTitle'),
      text: [
        say(asked.length || file.sales.length ? 'trade1' : 'tradeNone'),
        ...file.sales.flatMap(sale => [
          say('withNote', { text: say(`t_${names(sale.q)}`), note: say('tradeDone', { who: clientName(sale.to) }) }),
          harmOf(sale) ? say(`u_${sale.to}`, { n: harmOf(sale) }) : say('u_none', { who: clientName(sale.to) }),
        ]),
      ],
      picks: [
        ...asked.flatMap(question => [
          { head: say('line', { q: say(`q_${names(question)}`), a: say(`a_${names(question)}${last(question).answer}`) }) },
          ...can
            .filter(c => c !== 'go' && goods(c).question === question)
            .map(c => {
              const text = say('tradeTo', { who: clientName(goods(c).to) });
              return {
                line: true,
                text: sure?.id === c ? sure.text : text,
                act: () => {
                  if (again(c, text)) go(c);
                },
              };
            }),
        ]),
        { head: '' },
        { text: say('tradeGo'), act: () => go('go') },
      ],
    };
  }
  if (tale.phase === 'tell')
    return {
      id: 'tell',
      over: actName(),
      name: say('tellTitle'),
      text: [say('tell1'), say('tell2')],
      picks: can.map(c => {
        const whom = c.split(':')[1];
        const text = ['none', 'other'].includes(whom) ? say(`g_${whom}`) : say('g_client', { who: clientName(whom) });
        return {
          text: sure?.id === c ? sure.text : text,
          act: () => {
            if (again(c, text)) go(c);
          },
        };
      }),
    };
  const told_ = tale.moves.at(-1).split(':')[1];
  return {
    id: 'end',
    over: actName(),
    name: say(`g_${tale.end}Title`),
    text: [say(`g_${tale.end}`, { who: tale.end === 'paid' ? clientName(told_) : '' }), say(`g_${tale.end}2`), ...accountText(tale.files)],
    picks: [toTitle],
  };
}

// The Transcript: the court, each count, what answers you, the fire, and the verdict.
const countNow = () => tale.past.files[tale.trial.counts[tale.trial.at]];
const textOf = (file, question) => say(`a_${file.id}_${CASES[file.id].asks[question].id}${file.report[question]}`);
function happened(file) {
  const who = { who: WHO(file.who) };
  const signed = file.report.flatMap((a, question) => (a > 0 ? [say('hp_false', { text: textOf(file, question) })] : []));
  const force = file.blows || file.died;
  return [
    ...(file.died ? [say('hp_died', who)] : file.memory === 'dead' ? [say('hp_doomed', who)] : []),
    ...(file.blows ? [say('hp_blows', { ...who, n: file.blows })] : []),
    ...(file.threats ? [say('hp_threats', { ...who, n: file.threats })] : []),
    ...(force ? [say(`hp_${file.order ?? 'free'}`)] : []),
    ...(chargeOf(file) === 'lie' || (file.memory === 'dead' && !file.died) ? signed : []),
    ...(file.hit && signed.length ? [say('hp_hit', { n: file.hit })] : []),
    ...(file.broke ? [say('hp_broke')] : []),
  ];
}

function answerText(file, entry) {
  const who = { who: WHO(file.who) };
  const proof = proofOf(tale.past, file);
  const shows = ['owned', 'shown', 'caught'].includes(entry.what);
  const obeyed = entry.say === 'orders' && file.order === 'obey';
  return [
    say(obeyed && entry.what === 'owned' ? 'ot_ownedOrders' : `ot_${entry.what}`, who),
    ...(entry.what === 'shared' && obeyed ? [say('ot_sharedProof')] : []),
    ...(entry.what === 'open' ? [say('ot_openSays')] : []),
    ...(shows && proof ? [say(proof === 'witness' ? `wt_${file.who}_${file.memory}` : `${proof}Says`)] : []),
  ];
}

function fireText() {
  const { trial, past } = tale;
  if (trial.fire !== 'name') return say('vd_silent');
  if (chain(past, trial)) return say(past.files.some(f => f.who === 'pell' && f.memory === 'dead') ? 'vd_chain_dead' : 'vd_chain');
  return say(papersLeft(past) ? 'vd_unheard' : 'vd_burnt');
}

function courtCard() {
  const { trial, past } = tale;
  const of = trial.counts.length;
  const on = { text: say('courtNext'), act: () => go('go') };
  if (tale.phase === 'open')
    return {
      id: 'court',
      over: say('courtWho'),
      name: say('courtTitle'),
      text: [
        say('court1'),
        say(`co_${past.end}`),
        say('court2'),
        say(papersLeft(past) ? 'courtPapers' : 'courtAsh'),
        of ? say('court3', { n: of }) : say('courtNone'),
      ],
      picks: [{ text: say('courtGo'), act: () => go('go') }],
    };
  if (tale.phase === 'fire')
    return {
      id: 'fire',
      over: say('courtWho'),
      name: say('fireTitle'),
      text: [say('fire1'), say(heardFire(past) ? 'fireKnow' : 'fireNever')],
      picks: moves(tale).map(c => ({ text: say(`ca_${c.split(':')[1]}`), act: () => go(c) })),
    };
  if (tale.phase === 'end')
    return {
      id: 'end',
      over: say('courtTitle'),
      name: say(`vd_${tale.end}Title`),
      text: [
        say(`vd_${tale.end}`),
        say(`vd_${tale.end}2`),
        fireText(),
        ...(of ? [{ head: say('vd_account') }] : []),
        ...trial.said.map(entry => ({
          said: say('vd_line', { who: WHO(past.files[entry.at].who), say: say(`vs_${entry.say}`), what: say(`vw_${entry.what}`) }),
          false: entry.what === 'caught',
        })),
      ],
      picks: [
        {
          text: say('toTitle'),
          act: () => {
            reset();
            show('title');
          },
        },
      ],
    };
  const file = countNow();
  const who = WHO(file.who);
  if (tale.phase === 'heard')
    return { id: `heard${trial.at}`, over: who, name: say('saidTitle'), text: answerText(file, trial.said.at(-1)), picks: [on] };
  return {
    id: `count${trial.at}`,
    over: say('countNo', { n: trial.at + 1, of, who, job: say(`j_${file.who}`) }),
    name: say(`ct_${chargeOf(file)}`, { who }),
    text: [{ list: happened(file), head: say('happened') }, say(`proof_${proofOf(past, file) ?? 'none'}`, { who })],
    picks: SAYS.map(k => ({ text: say(`ca_${k}`), act: () => go(`court:${k}`) })),
  };
}

// What became of the files, the next owner, the people, and the account that nobody had at the time.
const actText = () => [own(`e_${tale.ends.at(-1)}`), own('e_door'), ...accountText(actFiles(tale))];
const truthOf = question =>
  question === 0
    ? say(knowsFire(tale) ? 'x_00' : 'x_00_never')
    : question === 1
      ? say(`x_10_${filesAre(tale)}`)
      : openerOf(tale)
        ? say('x_20', { who: WHO(openerOf(tale)) })
        : say('x_20_none');
// The last page: how it ended, what your three answers did, the twelve people, and the numbers of all three acts.
function endText() {
  const gave = told(tale);
  const friend = openerOf(tale);
  const some = [
    gave.files && say('x_found'),
    gave.friend && say(gave.friend === 'wyn' ? 'x_named_wyn' : 'x_named', { who: WHO(gave.friend) }),
    gave.many && say('x_many'),
  ].filter(Boolean);
  const z =
    tale.end === 'door' && friend === 'wyn' ? 'z_door_wyn' : tale.end === 'chair' && tale.chair.died ? 'z_chair_out' : `z_${tale.end}`;
  return [
    say(z, { who: friend ? WHO(friend) : '' }),
    say(`z_${tale.end}2`),
    ...(some.length ? [{ head: say('cameOf') }, ...some] : []),
    ...accountText(tale.files, gave).slice(0, 6 + tale.files.length),
  ];
}

function accountText(files, gave) {
  const totals = tally({ files });
  if (gave) {
    totals.hit += (gave.friend ? 1 : 0) + (gave.many ? 11 : 0);
  }
  const line = file => (gave?.friend === file.who ? say('x_gone_', { who: WHO(file.who) }) : say(`m_${file.who}_${file.memory}`));
  // On the last page each act has its own heading, because years lie between them.
  return [
    ...(gave
      ? CHAPTERS[0].acts.flatMap((a, n) => [{ head: say(n ? `act_${a.owner}` : 'act1') }, ...actFiles(tale, n).map(line)])
      : [{ head: say('people') }, ...files.map(line)]),
    { head: say('account') },
    say('accountSays'),
    {
      list: [
        say('t_rough', { n: totals.rough, right: totals.roughTrue }),
        say('t_calm', { n: totals.calm, right: totals.calmTrue }),
        say('t_hit', { n: totals.hit }),
        say('t_dead', { n: totals.dead }),
      ],
    },
    ...files.flatMap(file => [
      { head: WHO(file.who) },
      ...file.heard.map(entry => {
        const { asks } = CASES[file.id];
        const k = `${file.id}_${asks[entry.q].id}`;
        return {
          said: say('withNote', {
            text: say(`a_${k}${entry.answer}`),
            note: [
              mark(entry),
              say(entry.answer === 0 ? 'wasTrue' : 'wasFalse'),
              file.report[entry.q] === entry.answer && say(CASES[file.id].owner === 'carrow' ? 'signed_carrow' : 'signed'),
            ]
              .filter(Boolean)
              .join(' · '),
          }),
          false: entry.answer !== 0,
        };
      }),
    ]),
  ];
}

// Input for a card: with one button Space goes on; with more it chooses nothing until the player has moved to one.
let shownCard = null;
let untold = false;
const beside = () =>
  ['count', 'heard'].includes(tale.phase) || (!!tale.session && ['room', 'report', 'after', 'chair'].includes(tale.phase)); // the one across the table stays in view
function paintCard() {
  const card = cardNow();
  const box = $('card');
  box.hidden = !card;
  if (!card) {
    shownCard = null;
    return;
  }
  const fresh = shownCard !== card.id || (untold && state === 'playing');
  const at = [...$('card-picks').querySelectorAll('button')].indexOf(document.activeElement);
  shownCard = card.id;
  box.classList.toggle('beside', beside());
  put_('card-over', card.over ?? '');
  put_('card-name', card.name);
  const lines = card.text.flatMap(line =>
    typeof line === 'string'
      ? [element('p', line)]
      : line.said
        ? [element('p', line.said, `said ${line.false ? 'false' : ''}`)]
        : [
            element('h3', line.head),
            ...(line.list
              ? [
                  (() => {
                    const u = element('ul');
                    u.append(...line.list.map(x => element('li', x)));
                    return u;
                  })(),
                ]
              : []),
          ],
  );
  $('card-text').replaceChildren(...lines);
  $('card-picks').replaceChildren(
    ...card.picks.map(pick => {
      if (pick.head !== undefined) return element('h3', pick.head);
      const b = press(pick.text, pick.act, pick.line ? 'line' : '');
      if (pick.on !== undefined) b.setAttribute('aria-pressed', pick.on);
      b.disabled = !!pick.off;
      return b;
    }),
  );
  if (fresh) {
    box.scrollTop = 0;
    untold = state !== 'playing';
    if (!untold) box.focus({ preventScroll: true });
    const long = /^(end|dawn)/.test(card.id);
    if (!untold)
      tell(
        flow([
          card.name,
          ...(long
            ? lines.slice(
                0,
                lines.findIndex(e => e.tagName === 'H3'),
              )
            : lines
          ).flatMap(e => (e.tagName === 'UL' ? [...e.children].map(li => li.textContent) : e.textContent)),
        ]),
      );
  } else if (at >= 0) $('card-picks').querySelectorAll('button')[at]?.focus();
}

// ---- One move -------------------------------------------------------------------------------------
function tellAnswer(last, who, them, session) {
  act.way = last.way;
  act.t = 0;
  act.struck = 0;
  busyFor = 1.5;
  const did = say(`d_${last.way}`, { who });
  const reply =
    last.what === 'seen'
      ? say('seen', { who })
      : last.what === 'died'
        ? say('died', { who })
        : `${say(`r_${them}_${last.way}`)}\n${last.what === 'said' ? say(`a_${names(last.q)}${last.answer}`) : say(`n_${them}${session.used % 2}`)}`;
  said_ = [did, reply];
  if (last.what === 'said') man.talk = 2.4;
  if (last.way === 'pressure' || last.way === 'threat') man.flinch = 0.9;
  if (last.way === 'kindness') noise(0.12, 0.05, 900);
  if (last.way === 'patience') noise(0.05, 0.03, 3000);
  if (last.way === 'pressure') knock(0.25);
  if (last.way === 'threat') setTimeout(() => knock(0.45), 380);
  urge(flow([did, ...reply.split('\n'), say('turns', { n: session.turns }), ...signsOf(session)]));
}

function tellOrder(session, last, who) {
  const did = session.order === 'obey' ? 'obey' : last.what === 'died' ? 'harl' : last.what;
  said_ = [
    did === 'harl' || did === 'stall' ? own(`s_${did}`, { who }) : say(`s_${did}`, { who }),
    last.what === 'died' ? say('died', { who }) : '',
  ];
  busyFor = 1.5;
  act.t = 0;
  act.struck = 0;
  act.way = session.order === 'obey' || session.harl ? 'pain' : null;
  act.other = session.harl;
  urge(flow(said_));
}

// Somebody is brought into the room.
function bringIn(def, session) {
  seat(def.who);
  man.group.visible = true;
  cup.userData.given = 0;
  asking = wayAt = 0;
  act.way = null;
  dripped = 0;
  for (const m of spots_) m.visible = false;
  said_ = ['', say(`o_${def.id}`)];
  walk(4);
  tell(flow([said_[1], say('turns', { n: session.turns }), ...signsOf(session)]));
}

// One step of the trial. Whoever can still speak sits across from you; for the others the chair stays empty.
function goCourt(text) {
  sure = null;
  log('info', 'move', text);
  save_();
  noise(0.2, 0.05, 2600);
  seatWitness();
  if (tale.phase === 'end') {
    saved.remove(stateOf(tale.chapter));
    log('info', 'story', { end: tale.end });
    beginClosing();
  }
  paint();
}

const actOfCase = id => CHAPTERS[0].acts.findIndex(a => a.cases.includes(id));
function seatWitness() {
  const here = ['count', 'heard'].includes(tale.phase) && countNow().memory !== 'dead';
  if (here) seat(countNow().who, false, true, yearsSince(actOfCase(countNow().id), 'court'));
  man.group.visible = here;
}

function go(text) {
  const before = tale.phase;
  const last = move(tale, text);
  if (tale.trial) {
    goCourt(text);
    return;
  }
  const session = tale.session;
  const def = caseOf(tale);
  const [what] = text.split(':');
  const who = WHO(def.who);
  const them = def.who;
  sure = null;
  log('info', 'move', text);
  save_();
  if (what === 'ask') {
    tellAnswer(last, who, them, session);
  }
  if (what === 'check') {
    act.way = 'trick';
    act.t = 0;
    busyFor = 0.7;
    const other = echoOf(last.q);
    said_ = [own(last.what, { other: other ? WHO(other.who) : '' }), said_[1]];
    noise(0.2, 0.05, 2600);
    urge(said_[0]);
  }
  if (what === 'order') {
    tellOrder(session, last, who);
  }
  if (what === 'more') {
    said_ = [own('moreSays'), ''];
    urge(said_[0]);
  }
  if (what === 'sign') {
    noise(0.25, 0.06, 3500);
  }
  if (before === 'brief') {
    bringIn(def, session);
  }
  if (what === 'say') {
    noise(0.2, 0.05, 2600);
    if (tale.phase === 'chair' && wayNow(tale.chair) === 'pain') {
      knock(0.5);
      act.struck = 2;
      if (!toned) shake = 0.12;
    }
  }
  if (before === 'dawn' && tale.phase === 'chair') {
    seat(askerOf(tale), true);
    walk(4);
  }
  if (['night', 'trade', 'tell'].includes(tale.phase)) man.group.visible = false;
  if (tale.phase === 'end') {
    keepStory();
    log('info', 'story', tally(tale));
    beginClosing();
  }
  if (busyFor) act.other ??= false;
  paint();
  if (!shownCard && before !== 'room' && !closing) $('ways').children[wayAt].focus({ preventScroll: true });
}

// A finished story stays, for the chapters that come after.
function keepStory() {
  if (FIXED_SEED) return;
  const all = [...stories(), record(tale)];
  // The last five of each chapter: playing one often must not push out the story that another needs.
  saved.set(
    'stories',
    all.filter(story =>
      all
        .filter(x => x.chapter === story.chapter)
        .slice(-5)
        .includes(story),
    ),
  );
  saved.remove(stateOf(tale.chapter));
}

const doAsk = () => {
  const choice = `ask:${asking}:${WAY_NAMES[wayAt]}`;
  if (busyFor || !moves(tale).includes(choice) || (HARSH.includes(WAY_NAMES[wayAt]) && !again(choice, say(`w_${WAY_NAMES[wayAt]}`))))
    return;
  act.other = false;
  go(choice);
};

const doEnd = () => {
  if (!busyFor && moves(tale).includes('close') && again('close', say('close').replace(/\s*\{E\}/, ''))) go('close');
};

const doCheck = () => {
  const choice = `check:${asking}`;
  if (busyFor) return;
  if (moves(tale).includes(choice)) go(choice);
  else urge(say('noAnswer'));
};

function standing() {
  const session = tale.session;
  return tale.phase === 'room' && session
    ? say('stands', {
        who: WHO(caseOf(tale).who),
        n: session.turns,
        fear: say(`fear${step3(session.fear)}`),
        trust: say(`trust${step3(session.trust)}`),
        strength: say(`strength${step3(session.strength)}`),
        lines: caseOf(tale)
          .asks.map((_, question) => {
            const entry = latest(session, question);
            return say('line', { q: say(`q_${names(question)}`), a: entry ? say(`a_${names(question)}${entry.answer}`) : say('noAnswer') });
          })
          .join(LANG === 'zh' ? '' : ' '),
      })
    : flow([$('card-name').textContent, ...[...$('card-text').querySelectorAll('p, h3, li')].map(e => e.textContent)]);
}

// ---- Sound: a hum, breathing, steps in the corridor. Nobody screams here. ------------------------------
const knock = v => {
  noise(0.16, v, 260);
  sound(95, 0.12, 'sine', 48, v * 0.7);
};

function walk(n) {
  for (let k = 0; k < n; k++)
    setTimeout(() => {
      noise(0.07, 0.07 - k * 0.008, 420);
      sound(80, 0.06, 'sine', 55, 0.05);
    }, k * 520);
}

function hear(dt) {
  if (_audio?.state === 'running' && !hum) {
    hum = _audio.createGain();
    hum.gain.value = 0;
    for (const [f, v] of [
      [50, 0.5],
      [100.4, 0.35],
      [150.3, 0.1],
    ]) {
      const o = _audio.createOscillator();
      const g = _audio.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.value = v;
      o.connect(g).connect(hum);
      o.start();
    }
    hum.connect(speakers());
  }
  if (hum) {
    const loud = _muted || state !== 'playing' ? 0 : 0.035;
    if (hum.loud !== loud) {
      hum.loud = loud;
      hum.gain.setTargetAtTime(loud, _audio.currentTime, 0.4);
    }
  }
  if (state !== 'playing' || tale.phase !== 'room') return;
  const session = tale.session;
  if (!session.died && (breathIn -= dt) <= 0) {
    const fast = 1.5 + session.fear * 0.026;
    breathIn = Math.PI / fast;
    hear.in = !hear.in;
    noise(Math.min(0.9, breathIn * 0.8), 0.012 + session.fear * 0.0002 + (100 - session.strength) * 0.0002, hear.in ? 1500 : 800);
  }
  if ((stepsIn -= dt) <= 0) {
    stepsIn = 14 + Math.random() * 22;
    walk(3 + Math.floor(Math.random() * 4));
  }
  if (shownCard === 'order' || shownCard === 'time') {
    if ((bellIn -= dt) <= 0) {
      bellIn = 3;
      for (let k = 0; k < 10; k++)
        setTimeout(() => {
          if (shownCard) sound(k % 2 ? 1320 : 1080, 0.05, 'triangle', k % 2 ? 1320 : 1080, 0.05);
        }, k * 50);
    }
  } else bellIn = 0;
}

// ---- Steps and pictures ------------------------------------------------------------------------------
// A beating is heard and seen blow by blow, as the hands move.
function showBlows() {
  const hits = act.way === 'pain' ? (act.t > 0.87 ? 2 : act.t > 0.27 ? 1 : 0) : 0;
  if (hits > act.struck) {
    act.struck = hits;
    knock(0.5);
    man.hit = 1;
    man.flinch = 1;
    if (!toned) {
      shake = 0.12;
      dripped = Math.min(spots_.length, dripped + 2);
      spots_.forEach((m, i) => {
        m.visible = i < dripped;
      });
    }
  }
}

// Keys while a card lies on the desk: through its choices, or down its text.
function cardKeys(across, down) {
  const all = [...$('card-picks').querySelectorAll('button:enabled')];
  const at = all.indexOf(document.activeElement);
  const by = across || down;
  const box = $('card');
  if (by) {
    const more = by > 0 ? box.scrollHeight - box.clientHeight - box.scrollTop > 2 : box.scrollTop > 2;
    if (all.length === 1 && more) box.scrollBy(0, by * box.clientHeight * 0.7);
    else all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length].focus();
  }
  if (wasPressed('action')) {
    if (at >= 0) all[at].click();
    else {
      const more = box.scrollHeight - box.clientHeight - box.scrollTop > 2;
      if (more) box.scrollBy(0, box.clientHeight * 0.7);
      else if (all.length === 1) all[0].click();
      else urge(say('pickFirst'));
    }
  }
}

function update(dt) {
  if (closingNow()) {
    stepClosing(dt);
    return;
  }
  if (busyFor > 0) {
    busyFor -= dt;
    showBlows();
    if (busyFor <= 0) {
      busyFor = 0;
      paint();
    }
    return;
  }
  if (wasPressed('info')) urge(standing());
  const across = (wasPressed('right') ? 1 : 0) - (wasPressed('left') ? 1 : 0);
  const down = (wasPressed('down') ? 1 : 0) - (wasPressed('up') ? 1 : 0);
  if (shownCard) {
    cardKeys(across, down);
    return;
  }
  if (across) {
    aimWay((wayAt + across + 7) % 7);
    $('ways').children[wayAt].focus({ preventScroll: true });
  }
  if (down) choose((asking + down + caseOf(tale).asks.length) % caseOf(tale).asks.length);
  for (let i = 1; i < 8; i++)
    if (_stepDigit === i) {
      _stepDigit = 0;
      aimWay(i - 1);
      doAsk();
      return;
    }
  _stepDigit = 0;
  if (wasPressed('check')) doCheck();
  else if (wasPressed('end')) doEnd();
  else if (wasPressed('action')) {
    const on = document.activeElement?.closest?.('#desk button');
    if (on && !on.closest('#ways')) on.click();
    else doAsk();
  }
}

let _stepDigit = 0;
addEventListener(
  'keydown',
  event => {
    if (event.repeat && ['Enter', 'Space'].includes(event.code)) {
      event.preventDefault();
      return;
    }
    if (
      !event.repeat &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      /^[1-7]$/.test(event.key) &&
      state === 'playing' &&
      !shownCard &&
      !closingNow() &&
      busyFor <= 0
    )
      _stepDigit = +event.key;
  },
  true,
);
function herald(text, seconds = 4) {
  $('herald').textContent = text;
  $('herald').className = 'show';
  clearTimeout(herald.timer);
  herald.timer = setTimeout(() => {
    $('herald').className = '';
  }, seconds * 1000);
}

const resting = () => state !== 'playing' || (!!shownCard && busyFor <= 0);
// The light: a lamp that sways a little when the table is struck, and that goes out during a beating if the pictures are toned down.
function lightRoom(dt) {
  const out = toned && act.way === 'pain' && act.t < SECONDS_ ? 0 : 1;
  dim = calm() ? out : THREE.MathUtils.damp(dim, out, 7, dt);
  lamp.intensity = ROOMS[dressed].power * (DARK ? 8.5 : 8) * dim * (tale.phase === 'chair' ? 1.5 : 1);
  back.intensity = (DARK ? 7 : 4) * dim;
  day.intensity = (DARK ? 0.5 : 2.2) * (0.25 + 0.75 * dim);
  face_.intensity = (DARK ? 0.6 : 0.35) * dim;
  hangs.rotation.z = calm() ? 0 : Math.sin(performance.now() / 1300) * 0.006 + man.hit * 0.02;
}

function moveCup() {
  const drink = act.way === 'kindness' && act.t < SECONDS_ ? Math.min(1, act.t / 0.8) : (cup.userData.given ?? 0);
  cup.userData.given = drink;
  cup.position.set(0.5 - drink * 0.5, TOP, 0.12 - drink * 0.33);
}

function draw(dt) {
  // The title has the first card ready underneath: it is told when it can be seen.
  if ((untold && state === 'playing') || (sure && state !== 'playing')) {
    if (state !== 'playing') sure = null;
    paint();
  }
  if (_audio) hear(dt);
  document.body.classList.toggle('playing', state === 'playing');
  $('desk').classList.toggle('carded', !!shownCard);
  if (document.activeElement === document.body && state === 'playing' && !busyFor && !closingNow()) {
    if (shownCard) $('card').focus({ preventScroll: true });
    else $('ways').children[wayAt].focus({ preventScroll: true });
  }
  dressRoom(roomNow());
  if (closing && state !== 'title') {
    man.group.visible = mine_.visible = false;
    moveHands(dt, true);
    drawClosing(dt);
    return;
  }
  const session =
    tale.phase === 'chair' || tale.trial
      ? (aim(dt), { fear: 10, trust: 60, strength: 100, hurt: 0, blows: 0, harl: false, died: false })
      : (aim(dt) ?? { fear: 40, trust: 20, strength: 80, blows: 0, harl: false, died: false });
  moveHands(dt, toned || act.other);
  lightRoom(dt);
  moveCup();
  hands.skin.color.copy(hands.clean).lerp(col('#6d0b0e'), !toned && session.blows ? 0.4 : 0);
  man.group.visible = tale.trial
    ? ['count', 'heard'].includes(tale.phase) && countNow().memory !== 'dead'
    : tale.session !== null && !['night', 'dawn', 'end', 'brief', 'trade', 'tell'].includes(tale.phase);
  mine_.visible = !tale.trial && !['dawn', 'chair', 'end'].includes(tale.phase);
  if (man.group.visible) livePrisoner(dt, session, toned);
}
