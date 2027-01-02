// The last picture of each ending, as data: what stands in the room, who is there, the light, and the way the camera goes.
// No drawing: ending.js does that. Every ending of every chapter has one, and no two show the same.
// build.mjs puts this file into index.html without the word `export`.

export const CLOSING_SECONDS = 4.5;
export const CALM_SECONDS = 2; // one still picture
export const SKIP_AFTER = 0.6; // the key that chose the ending may still be down

// lamp, sun: how bright, from the start to the end. door: how far open. chair: as it was, pushed aside, or not there.
// things: what lies or hangs in the room. people: who stands where [who, x, z, turn, and what is carried].
// from, to: the camera; look: what it looks at.
export const CLOSINGS = {
  // The pen is put down, and the next file is on the table.
  base_kept: {
    lamp: [0.9, 0.9],
    sun: [0, 0],
    door: [0, 0],
    chair: 'set',
    hands: true,
    things: ['folder'],
    people: [],
    from: [0.25, 1.5, 1.75],
    to: [0.1, 1.44, 1.25],
    look: [0, 0.92, -0.6],
  },
  // The board under the window is off, and the files lie in the light.
  base_record: {
    lamp: [0, 0],
    sun: [0.5, 1],
    door: [0, 0],
    chair: 'set',
    things: ['hole', 'files'],
    people: [],
    from: [0.9, 1.65, 1],
    to: [-0.1, 1.5, 0.35],
    look: [-2.15, 0.72, -1.15],
  },
  // Somebody has come for you.
  base_door: {
    lamp: [0.35, 0.35],
    sun: [0, 0],
    door: [0.15, 1],
    chair: 'aside',
    things: [],
    people: [['opener', -1.5, -2.3, 0.35]],
    from: [0.3, 1.4, 0.7],
    to: [-0.55, 1.4, -0.35],
    look: [-1.45, 1.2, -2.4],
  },
  // A sheet with nothing on it. The hole under the window is empty too.
  base_nobody: {
    lamp: [0, 0],
    sun: [0.7, 0.7],
    door: [0, 0],
    chair: 'set',
    things: ['sheet', 'hole'],
    people: [],
    from: [1.35, 1.75, 1.15],
    to: [1, 1.65, 0.85],
    look: [-0.75, 0.72, -0.5],
  },
  // The lamp goes out over an empty chair.
  base_chair: {
    lamp: [1, 0.03],
    sun: [0, 0],
    door: [0, 0],
    chair: 'aside',
    things: [],
    people: [],
    from: [0, 1.35, 1.2],
    to: [0, 1.5, 2],
    look: [0, 0.95, -0.8],
  },
  // The price on the table, and Tam with both coats.
  quiet_paid: {
    lamp: [0.9, 0.9],
    sun: [0, 0],
    door: [1, 1],
    chair: 'set',
    things: ['money'],
    people: [
      ['tam', -0.75, -1.65, 0.3, 'coats'],
      ['guard', -1.55, -2.35, 0.3],
    ],
    from: [0.8, 1.6, 1.45],
    to: [0.55, 1.52, 1.1],
    look: [-0.35, 0.86, -1.1],
  },
  // Dov goes with them, and looks back.
  quiet_blame: {
    lamp: [0.5, 0.5],
    sun: [0, 0],
    door: [1, 1],
    chair: 'aside',
    things: ['typewriter'],
    people: [
      ['dov', -1.35, -1.75, 0.55],
      ['guard', -0.72, -2.05, -2.2],
      ['guard', -1.75, -2.4, 0.3],
    ],
    from: [0.65, 1.62, 1.35],
    to: [0.35, 1.58, 1.05],
    look: [-0.75, 1, -1.4],
  },
  // It gets light, and nobody is there.
  quiet_quiet: {
    lamp: [0.7, 0],
    sun: [0, 1],
    door: [0, 0],
    chair: 'set',
    things: [],
    people: [],
    from: [1, 1.55, 1.7],
    to: [1.25, 1.6, 1.9],
    look: [-0.35, 0.95, -1.1],
  },
  // All three have come, and find one typewriter.
  quiet_empty: {
    lamp: [1, 1],
    sun: [0, 0],
    door: [1, 1],
    chair: 'none',
    things: ['typewriter'],
    people: [
      ['edda', -0.72, -0.95, 0.3],
      ['voss', 0.02, -1.15, 0],
      ['osric', 0.75, -0.95, -0.3],
    ],
    from: [0, 1.5, 2.1],
    to: [0, 1.48, 1.75],
    look: [0, 1.15, -0.9],
  },
  // Two coats, three telephones, eleven coins.
  quiet_hollow: {
    lamp: [0.85, 0.85],
    sun: [0, 0],
    door: [0, 0],
    chair: 'none',
    things: ['hooks', 'coins'],
    people: [],
    from: [-0.45, 1.65, 1.75],
    to: [-0.3, 1.58, 1.4],
    look: [0.55, 0.98, -1.3],
  },
  // The judge reads the names.
  transcript_own: {
    lamp: [0.7, 0.7],
    sun: [0.3, 0.3],
    door: [0, 0],
    chair: 'set',
    things: ['files'],
    people: [['toll', 1.15, -2.42, -0.15]],
    from: [0.15, 1.5, 0.6],
    to: [0.6, 1.5, -0.35],
    look: [1.15, 1.45, -2.3],
  },
  // Everything you said, struck out.
  transcript_liar: {
    lamp: [0.8, 0.8],
    sun: [0, 0],
    door: [0, 0],
    chair: 'set',
    things: ['struck'],
    people: [],
    from: [0.15, 1.95, 0.75],
    to: [0.05, 1.6, 0.5],
    look: [0, 0.76, -0.08],
  },
  // A telephone, and a young man who was impressed.
  transcript_orders: {
    lamp: [0.9, 0.9],
    sun: [0.2, 0.2],
    door: [1, 1],
    chair: 'aside',
    things: ['telephone'],
    people: [['ministry', -1, -1.95, 0.35]],
    from: [0.85, 1.55, 1.35],
    to: [0.65, 1.48, 1.05],
    look: [-0.35, 0.88, -1.2],
  },
  // You walk out between people who say nothing.
  transcript_open: {
    lamp: [0.3, 0.3],
    sun: [0.8, 0.8],
    door: [1, 1],
    chair: 'aside',
    things: [],
    people: [
      ['oda', -2.3, -1.25, 1.25],
      ['ilen', -0.85, -2.1, -0.6],
      ['bram', -0.45, -1.6, -0.9],
      ['teya', -0.3, -0.95, -1.1],
    ],
    from: [-1.2, 1.5, 1.5],
    to: [-1.35, 1.5, 0.6],
    look: [-1.4, 1.3, -2.4],
  },
  // Casp holds the door for you.
  transcript_witness: {
    lamp: [0.6, 0.6],
    sun: [1, 1],
    door: [0.1, 1],
    chair: 'set',
    things: ['glass'],
    people: [['casp', -0.85, -2.15, 0.15]],
    from: [0.9, 1.5, 1.4],
    to: [0.65, 1.46, 1.05],
    look: [-0.6, 0.98, -1.5],
  },
};
