// The Quiet Room: three clients who each trust you separately, and what you hear as something to sell. No drawing, no words.
// Everything here works on a story (see story.js) whose chapter is `quiet`. Its `trust` holds a number for each client; while a
// case runs, the story's `standing` is that of the client who hired you.
// build.mjs puts this file into index.html without the word `export`.

export const CLIENTS = ['bureau', 'water', 'carrow'];
export const SALE = 2; // what a sale is worth to whoever buys
export const FALSE_SALE = 3; // what it costs when they find out that it was not so
export const BELIEVED = 3; // from here on a client takes your word when you say there is nobody to find

// Each case has the questions of any case. `client`: who hired you; without one, whoever trusts you most.
// sold: who would buy an answer, and how many people are harmed if they do.
export const QUIET_PEOPLE = {
  dov: { age: 44, fear: 40, trust: 20, strength: 85, nerves: 1.1, frail: 1, keen: 0.2 },
  ines: { age: 36, fear: 30, trust: 10, strength: 75, nerves: 0.9, frail: 1.1, keen: 0.6 },
  matti: { age: 63, fear: 15, trust: 25, strength: 60, nerves: 0.7, frail: 1.5, keen: 0.4 },
  tam: { age: 29, fear: 45, trust: 40, strength: 80, nerves: 1.2, frail: 1, keen: 0.8 },
};

export const QUIET_CASES = {
  porter: {
    id: 'porter',
    who: 'dov',
    owner: 'quiet',
    client: 'carrow',
    turns: 8,
    asks: [
      { id: 'carries', proof: { against: [2] }, hit: [2, 1, 0], sold: { bureau: 3, water: 1 } },
      { id: 'from', proof: { fits: [0], against: [2] }, hit: [0, 2, 0], sold: { bureau: 1 } },
      { id: 'to', proof: { fits: [0] }, hit: [1, 1, 0], sold: { water: 1, bureau: 2 } },
    ],
  },
  exchange: {
    id: 'exchange',
    who: 'ines',
    owner: 'quiet',
    client: 'bureau',
    turns: 9,
    asks: [
      { id: 'calls', proof: { fits: [0], against: [1] }, hit: [0, 3, 0], sold: { water: 0, carrow: 2 } },
      { id: 'line', proof: { fits: [0], against: [2] }, hit: [0, 5, 0], sold: { carrow: 1 } },
      { id: 'warned', echo: { id: 'porter', q: 0 }, hit: [4, 2, 0], sold: { water: 1, carrow: 6 } },
    ],
  },
  bridge: {
    id: 'bridge',
    who: 'matti',
    owner: 'quiet',
    client: 'water',
    turns: 9,
    order: 4,
    asks: [
      { id: 'crossed', proof: { against: [2] }, echo: { id: 'porter', q: 2 }, hit: [1, 2, 0], sold: { bureau: 9, carrow: 4 } },
      { id: 'paid', proof: { fits: [0] }, hit: [0, 1, 0], sold: { bureau: 0, carrow: 1 } },
      { id: 'wren', echo: { id: 'porter', q: 1 }, hit: [0, 1, 0], sold: { bureau: 1, carrow: 1 } },
    ],
  },
  assistant: {
    id: 'assistant',
    who: 'tam',
    owner: 'quiet',
    turns: 9,
    order: 3,
    asks: [
      { id: 'lists', proof: { fits: [0], against: [2] }, echo: { id: 'bridge', q: 2 }, hit: [0, 0, 0] },
      { id: 'money', echo: { id: 'bridge', q: 1 }, hit: [0, 0, 0] },
      { id: 'you', hit: [0, 0, 0] },
    ],
  },
};

export const newTrust = () => ({ bureau: 0, water: 0, carrow: 0 });
export const mostTrusting = trust => CLIENTS.reduce((best, client) => (trust[client] > trust[best] ? client : best));
export const clientOf = (tale, def) => def.client ?? mostTrusting(tale.trust);

// What can be sold now: the last thing heard about a question, once, to somebody who wants it and did not hire you for it.
const lastHeard = (file, question) => file.heard.findLast(entry => entry.q === question);
export const offers = (file, def) =>
  def.asks.flatMap((x, question) =>
    lastHeard(file, question) && !file.sales.some(sale => sale.q === question)
      ? CLIENTS.filter(client => x.sold[client] !== undefined).map(client => `sell:${question}:${client}`)
      : [],
  );

export function sell(tale, file, def, question, to) {
  const { answer } = lastHeard(file, question);
  file.sales.push({ q: question, to, answer });
  file.hit += def.asks[question].sold[to];
  tale.trust[to] += SALE;
}

// What comes of the sales before the next case: what was false comes back, and your own client notices what is no longer only theirs.
export function settle(tale, file, def) {
  const news = [];
  for (const { q, to, answer } of file.sales) {
    if (answer !== 0) {
      tale.trust[to] -= FALSE_SALE;
      news.push({ what: 'false', who: to });
    } else if (file.report[q] === answer) {
      tale.trust[def.client]--;
      news.push({ what: 'shared', who: def.client });
    }
  }
  return news;
}

// ---- The last evening: who is told that it was Tam ---------------------------------------------------------------------------
export const QUIET_ENDINGS = ['paid', 'blame', 'quiet', 'empty', 'hollow'];
const LIST = 12; // the people on Tam's last list, who are found if anyone gets hold of Tam
const fileOf = (tale, id) => tale.files.find(file => file.id === id);
export const tellings = tale => [
  'tell:none',
  ...(fileOf(tale, 'porter').memory === 'dead' ? [] : ['tell:other']),
  ...CLIENTS.map(client => `tell:${client}`),
];

export function tell_(tale, whom) {
  if (CLIENTS.includes(whom)) {
    tale.trust[whom] += SALE;
    const tam = fileOf(tale, 'assistant');
    tam.memory = 'dead';
    tam.hit += LIST;
    return 'paid';
  }
  if (whom === 'other') {
    fileOf(tale, 'porter').memory = 'dead';
    return 'blame';
  }
  return tale.trust[mostTrusting(tale.trust)] >= BELIEVED ? 'quiet' : 'empty';
}
