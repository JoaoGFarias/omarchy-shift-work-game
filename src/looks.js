// The rules about looks: how people grow older, what tells two of them apart, and who is in the last picture of a story.
// No drawing. The data is in people.js and closing.js.
// build.mjs puts this file into index.html without the word `export`.
import { CLOSINGS } from './closing.js';
import { memoryOf, openerOf } from './story.js';

// The years in which you meet people, counted from the fire, by act; and when the story ends and when the court sits.
const MET = [0, 3, 10];
const LATER = { end: 10, court: 19 };
export const yearsSince = (act, when) => LATER[when] - MET[act];

// The same person, so many years later: greyer, more lines, a little heavier and lower in the chair. Nothing else changes.
export function older(look, years) {
  if (!years) return look;
  const part = years / 20;
  return {
    ...look,
    grey: Math.min(0.8, part * (0.05 + look.lines * 0.9)),
    lines: Math.min(1.2, look.lines + part * 0.5),
    heavy: look.heavy + part * 0.012,
    sits: { ...look.sits, lean: look.sits.lean + part * 0.05 },
  };
}

// What can be seen of blows: those of this session, and what somebody did before you (hurt). Of that one eye is shut.
// Years later it has all healed.
export const injuries = ({ blows, harl }, { hurt = 0 } = {}, years = 0) => {
  const before = hurt > 0 && years === 0;
  return { wounds: blows + (harl ? 2 : 0) + (before ? 1 : 0), shut: before };
};

const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
// How far apart two colours are, from 0 to 441.
export const colourGap = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

// What tells two people apart at a glance: the kinds of thing that differ enough to be seen across a table.
export function apart(a, b) {
  const far = { tall: 0.06, wide: 0.1, heavy: 0.03, jaw: 0.08, lines: 0.3 };
  return [
    ...['style', 'beard', 'top'].filter(key => a[key] !== b[key]),
    ...['hair', 'skin', 'cloth'].filter(key => colourGap(a[key], b[key]) >= 50),
    ...Object.keys(far).filter(key => Math.abs(a[key] - b[key]) >= far[key]),
    ...(a.wears.includes('glasses') !== b.wears.includes('glasses') ? ['glasses'] : []),
  ];
}

const OTHERS = ['nell', 'anselm', 'jory', 'sela', 'pell', 'harl'];
// The picture for a story that has ended, with everybody in it alive, and as old as they are by then.
export function closingOf(tale) {
  const scene = CLOSINGS[`${tale.chapter}_${tale.end}`];
  const past = tale.past ?? tale;
  const gone = who => memoryOf(past, who) === 'dead';
  const spare = OTHERS.filter(who => !gone(who));
  const people = scene.people.flatMap(([who, ...place]) => {
    if (who === 'opener') {
      // Wyn has gone already, and left the door open.
      const friend = openerOf(tale);
      return friend === 'wyn' ? [] : [[friend, ...place]];
    }
    if (!tale.trial || !gone(who)) return [[who, ...place]];
    // Casp's brother stands as he did. In a row of faces somebody else has the place.
    const other = tale.end === 'witness' ? 'renn' : spare.shift();
    return other ? [[other, ...place]] : [];
  });
  return { ...scene, people };
}
