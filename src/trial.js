// The Transcript: years later, a court asks about what you did in the base game. No drawing, no words.
// It reads a finished story as record() in story.js keeps it, and nothing else. You are shown what happened, and say what you will;
// what can still be proved decides what it is worth.
// build.mjs puts this file into index.html without the word `export`.

// What someone can be charged with, the worst first. Each file counts for one thing, the worst in it.
export const CHARGES = ['death', 'blows', 'lie', 'threat', 'word'];
export const MOST_COUNTS = 6;
export const chargeOf = file => {
  if (file.memory === 'dead') return 'death';
  if (file.blows) return 'blows';
  if (file.hit && file.report.some(answer => answer > 0)) return 'lie';
  if (file.threats > 1) return 'threat';
  return file.broke ? 'word' : null;
};

export const papersLeft = past => past.ends.some(end => end !== 'burn');
// What shows it, if anything does: the person, the files, or the doctor, who was called to the dead.
export function proofOf(past, file) {
  const charge = chargeOf(file);
  if (['blows', 'threat', 'word'].includes(charge)) return 'witness';
  if (papersLeft(past)) return 'paper';
  return charge === 'death' && file.died && past.files.some(f => f.who === 'sela' && f.memory !== 'dead') ? 'doctor' : null;
}

// The worst counts, in the order in which they happened.
export const countsOf = past =>
  past.files
    .map((file, at) => ({ at, rank: CHARGES.indexOf(chargeOf(file)) }))
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MOST_COUNTS)
    .map(({ at }) => at)
    .sort((a, b) => a - b);
export const heardFire = past =>
  past.files.some(f => ['director', 'sister'].includes(f.id) && f.heard.some(h => h.q === 0 && h.answer === 0));

// phase: open (the court), count (a question), heard (what answers you), fire (the last question), end.
export const newTrial = past => ({ counts: countsOf(past), at: 0, said: [], fire: null });
export const SAYS = ['truth', 'orders', 'forget', 'deny'];

// What an answer turns out to be. owned: you said it yourself. shared: whoever gave the order is in it too. shown: it was proved
// without you. caught: it was proved against what you said. open: nobody can show anything.
export function outcome(past, file, say) {
  if (say === 'truth') return 'owned';
  const proof = proofOf(past, file);
  if (say === 'orders') {
    if (file.order === 'obey') return papersLeft(past) ? 'shared' : 'owned';
    return proof ? 'caught' : 'shared';
  }
  if (!proof) return 'open';
  return say === 'deny' ? 'caught' : 'shown';
}

const many = (trial, what) => trial.said.filter(entry => entry.what === what).length;
export const TOO_OFTEN = 2; // caught this often, nothing else you say is believed
export const believed = trial => many(trial, 'caught') < TOO_OFTEN;
// Whether those who had the depot burned are convicted with you.
export const chain = (past, trial) => trial.fire === 'name' && believed(trial) && papersLeft(past);

export const VERDICTS = ['own', 'liar', 'orders', 'open', 'witness'];
export function verdict(trial) {
  const [owned, shared, shown, caught, open] = ['owned', 'shared', 'shown', 'caught', 'open'].map(what => many(trial, what));
  if (!trial.counts.length) return 'witness';
  if (!believed(trial)) return 'liar';
  if (shared >= TOO_OFTEN && shared >= owned) return 'orders';
  return owned + shared + shown + caught > open ? 'own' : 'open';
}

// The same moves as in story.js: short texts.
export function trialMoves(tale) {
  if (['open', 'heard'].includes(tale.phase)) return ['go'];
  if (tale.phase === 'count') return SAYS.map(say => `court:${say}`);
  return tale.phase === 'fire' ? [...(heardFire(tale.past) ? ['court:name'] : []), 'court:silent'] : [];
}

export function trialMove(tale, text) {
  const { trial, past } = tale;
  const say = text.split(':')[1];
  if (tale.phase === 'count') {
    const at = trial.counts[trial.at];
    trial.said.push({ at, say, what: outcome(past, past.files[at], say) });
    tale.phase = 'heard';
  } else if (tale.phase === 'fire') {
    trial.fire = say;
    tale.phase = 'end';
    tale.end = verdict(trial);
  } else {
    if (tale.phase === 'heard') trial.at++;
    tale.phase = trial.at < trial.counts.length ? 'count' : 'fire';
  }
}
