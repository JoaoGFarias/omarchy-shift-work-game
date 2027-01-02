// ---- The room: one room, dressed by whoever owns it, and your own two hands. Add-ons put another entry in ROOMS. ----
const DARK = PALETTE.mode === 'dark';
const col = c => new THREE.Color(c);
const blend_ = (a, b, k) => col(a).lerp(col(b), k);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const near_ = (from, to, speed, dt) => (calm() ? to : THREE.MathUtils.damp(from, to, speed, dt));
const matt = (color, rough = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...more });
const block = (parent, m, x, y, z, a, b, c, shade = true) => {
  const o = new THREE.Mesh(BOX_, m);
  o.position.set(x, y, z);
  o.scale.set(a, b, c);
  o.castShadow = shade;
  o.receiveShadow = true;
  parent.add(o);
  return o;
};

const turned = (parent, m, x, y, z, r, h, r2 = r) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 28), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
};

const BOX_ = new THREE.BoxGeometry(1, 1, 1);
const TOP = 0.76;
const drawn = (w, h, paint) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  paint(cv.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

// The light in dark themes comes from the lamp; in light themes it is a grey day and the lamp helps.
const ROOMS = {
  bureau: {
    wall: blend_(PALETTE.background, PALETTE.blue, 0.16).lerp(col(PALETTE.foreground), DARK ? 0.12 : 0.1),
    low: blend_(PALETTE.background, PALETTE.green, 0.3).lerp(col('#000000'), DARK ? 0.25 : 0.2),
    wood: '#6b5037',
    lamp: '#fff1d8',
    power: 1,
    flag: PALETTE.blue,
  },
  water: {
    wall: blend_(PALETTE.background, PALETTE.cyan, 0.2).lerp(col(PALETTE.foreground), DARK ? 0.1 : 0.08),
    low: blend_(PALETTE.background, PALETTE.blue, 0.35).lerp(col('#000000'), DARK ? 0.3 : 0.2),
    wood: '#5a4632',
    lamp: '#ffc98a',
    power: 0.75,
    flag: PALETTE.cyan,
  },
  carrow: {
    wall: blend_(PALETTE.background, PALETTE.red, 0.2).lerp(col(PALETTE.foreground), DARK ? 0.08 : 0.06),
    low: blend_(PALETTE.background, '#3a1d12', 0.75),
    wood: '#4a2c1c',
    lamp: '#ffd2a0',
    power: 1.05,
    flag: PALETTE.red,
  },
  quiet: {
    wall: blend_(PALETTE.background, PALETTE.foreground, 0.2),
    low: blend_(PALETTE.background, PALETTE.foreground, 0.1).lerp(col('#000000'), DARK ? 0.25 : 0.12),
    wood: '#5f4a38',
    lamp: '#ffe9c4',
    power: 0.7,
    flag: PALETTE.foreground,
  },
  court: {
    wall: blend_(PALETTE.background, PALETTE.foreground, DARK ? 0.28 : 0.1),
    low: blend_(PALETTE.background, '#5a3d28', 0.7),
    wood: '#7a5a3c',
    lamp: '#fff8ea',
    power: 1.15,
    flag: PALETTE.green,
  },
};

let dressed = null;
let dressing;
let lamp;
let lampShade;
let hangs;
let back;
let day;
let face_;
let bulb;
let mine_;
let hands;
let cup;
let folder;
let doorLeaf;
let corridor;
let skyPane;
let spots_ = [];
const plaster = (w, h, base, low) =>
  drawn(w, h, (ink, wide, high) => {
    ink.fillStyle = `#${base.getHexString()}`;
    ink.fillRect(0, 0, wide, high);
    ink.fillStyle = `#${low.getHexString()}`;
    ink.fillRect(0, high * 0.58, wide, high * 0.42);
    ink.fillStyle = 'rgba(0,0,0,.35)';
    ink.fillRect(0, high * 0.575, wide, 3);
    let n = 7;
    const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const x = chance() * wide;
      const y = chance() * high;
      const s = 20 + chance() * 90;
      const blot = ink.createRadialGradient(x, y, 0, x, y, s);
      blot.addColorStop(0, chance() < 0.6 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.05)');
      blot.addColorStop(1, 'rgba(0,0,0,0)');
      ink.fillStyle = blot;
      ink.fillRect(x - s, y - s, s * 2, s * 2);
    }
    ink.strokeStyle = 'rgba(0,0,0,.28)';
    for (let i = 0; i < 7; i++) {
      let x = chance() * wide;
      let y = chance() * high * 0.5;
      ink.lineWidth = 1 + chance();
      ink.beginPath();
      ink.moveTo(x, y);
      for (let k = 0; k < 7; k++) ink.lineTo((x += (chance() - 0.5) * 34), (y += chance() * 26));
      ink.stroke();
    }
  });
// What lies on the table. The Carrows write nothing down, and in the court it is not you who writes.
function layTable() {
  folder.visible = !['carrow', 'court'].includes(dressed);
  cup.visible = dressed !== 'court';
}

// A lit corridor, painted: floor, walls and a far lamp.
const passage = colours =>
  drawn(220, 510, (ink, wide, high) => {
    const shade = (k, to = '#000000') => `#${blend_(colours.wall, colours.lamp, 0.35).lerp(col(to), k).getHexString()}`;
    const shape = (fill, ...points) => {
      ink.fillStyle = fill;
      ink.beginPath();
      for (const [x, y] of points) ink.lineTo(x * wide, y * high);
      ink.fill();
    };
    const [l, r, t, b] = [0.34, 0.66, 0.4, 0.62];
    shape(shade(0.25), [0, 0], [l, t], [l, b], [0, 1]);
    shape(shade(0.35), [1, 0], [r, t], [r, b], [1, 1]);
    shape(shade(0.1), [0, 0], [1, 0], [r, t], [l, t]);
    shape(shade(0.55), [0, 1], [l, b], [r, b], [1, 1]);
    shape(shade(0.3, colours.lamp), [l, t], [r, t], [r, b], [l, b]);
    shape(shade(0.85, colours.lamp), [0.42, 0.2], [0.58, 0.2], [0.55, 0.24], [0.45, 0.24]);
  });
function dressRoom(owner) {
  if (dressed === owner) return;
  dressed = owner;
  if (dressing) scene.remove(dressing);
  const colours = ROOMS[owner];
  const group = (dressing = new THREE.Group());
  const wood = matt(colours.wood, 0.6);
  const dark = matt(blend_(colours.wood, '#000000', 0.5), 0.6);
  const metal = matt(blend_(PALETTE.foreground, '#30343c', 0.65), 0.4, { metalness: 0.5 });
  const brass = matt('#a8803a', 0.35, { metalness: 0.6 });
  const wallAt = (w, x, z, turn) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 2.9),
      matt('#ffffff', 0.95, { map: plaster(1024, 620, colours.wall, colours.low) }),
    );
    m.position.set(x, 1.45, z);
    m.rotation.y = turn;
    m.receiveShadow = true;
    group.add(m);
  };
  wallAt(5.2, 0, -2.6, 0);
  wallAt(6.4, -2.6, 0.6, Math.PI / 2);
  wallAt(6.4, 2.6, 0.6, -Math.PI / 2);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 6.4).rotateX(-Math.PI / 2),
    matt('#ffffff', 0.7, {
      map: drawn(512, 640, (ink, wide, high) => {
        for (let y = 0; y < 10; y++)
          for (let x = 0; x < 8; x++) {
            ink.fillStyle = `#${blend_(PALETTE.background, PALETTE.foreground, (x + y) % 2 ? 0.2 : 0.3)
              .lerp(col('#000000'), DARK ? 0.35 : 0.25)
              .getHexString()}`;
            ink.fillRect((x * wide) / 8, (y * high) / 10, wide / 8 - 1, high / 10 - 1);
          }
      }),
    }),
  );
  floor.position.z = 0.6;
  floor.receiveShadow = true;
  group.add(floor);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.4).rotateX(Math.PI / 2), matt(colours.wall));
  roof.position.set(0, 2.9, 0.6);
  group.add(roof);
  if (owner !== 'court') turned(group, metal, 0.95, 0.004, -0.9, 0.13, 0.012); // the drain
  // The door, with a small window to the corridor.
  block(group, dark, -1.55, 1.05, -2.57, 1.02, 2.14, 0.06);
  // Behind the leaf there is the corridor, which is seen only when the door stands open.
  corridor = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.04), new THREE.MeshBasicMaterial({ map: passage(colours) }));
  corridor.position.set(-1.55, 1.04, -2.535);
  group.add(corridor);
  doorLeaf = new THREE.Group();
  doorLeaf.position.set(-1.99, 0, -2.5);
  group.add(doorLeaf);
  block(doorLeaf, wood, 0.44, 1.04, -0.02, 0.88, 2.04, 0.06);
  const pane = new THREE.MeshBasicMaterial({ color: blend_(colours.lamp, PALETTE.background, 0.35) });
  block(doorLeaf, pane, 0.44, 1.62, 0.02, 0.26, 0.2, 0.02, false);
  for (const x of [-0.07, 0, 0.07]) block(doorLeaf, dark, 0.44 + x, 1.62, 0.035, 0.012, 0.2, 0.012);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), brass);
  knob.position.set(0.79, 1, 0.05);
  doorLeaf.add(knob);
  // The window is in the wall beside you, out of sight until a story ends.
  skyPane = new THREE.MeshBasicMaterial({ color: '#000000' });
  block(group, skyPane, -2.595, 1.75, -1.2, 0.01, 1.1, 0.86, false);
  for (const [y, z, h, d] of [
    [2.33, -1.2, 0.06, 1],
    [1.17, -1.2, 0.07, 1.06],
    [1.75, -1.66, 1.2, 0.06],
    [1.75, -0.74, 1.2, 0.06],
    [1.75, -1.2, 1.1, 0.03],
    [1.85, -1.2, 0.03, 0.86],
  ])
    block(group, wood, -2.575, y, z, 0.07, h, d);
  // The table.
  block(group, wood, 0, TOP - 0.025, 0, 1.7, 0.05, 0.86);
  for (const [x, z] of [
    [-0.78, -0.36],
    [0.78, -0.36],
    [-0.78, 0.36],
    [0.78, 0.36],
  ])
    block(group, dark, x, 0.36, z, 0.06, 0.72, 0.06);
  block(group, dark, 0, TOP - 0.1, -0.38, 1.56, 0.1, 0.03);
  if (owner === 'bureau') {
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 1.15),
      matt('#ffffff', 0.9, {
        map: drawn(256, 368, (ink, wide, high) => {
          ink.fillStyle = colours.flag;
          ink.fillRect(0, 0, wide, high);
          ink.fillStyle = PALETTE.background;
          ink.fillRect(wide * 0.36, 0, wide * 0.28, high);
          ink.strokeStyle = colours.flag;
          ink.lineWidth = 12;
          ink.beginPath();
          ink.arc(wide / 2, high * 0.36, 22, 0, 7);
          ink.moveTo(wide / 2, high * 0.36 + 22);
          ink.lineTo(wide / 2, high * 0.68);
          ink.moveTo(wide / 2, high * 0.62);
          ink.lineTo(wide / 2 + 22, high * 0.62);
          ink.stroke();
        }),
      }),
    );
    flag.position.set(1.05, 1.75, -2.58);
    flag.receiveShadow = true;
    group.add(flag);
    block(group, brass, 1.05, 2.34, -2.55, 0.92, 0.025, 0.025);
    for (const [i, x] of [1.85, 2.3].entries()) {
      block(group, metal, x, 0.62, -2.3, 0.42, 1.24, 0.5);
      for (let k = 0; k < 4; k++) {
        block(group, matt(blend_(PALETTE.foreground, '#30343c', 0.5)), x, 0.18 + k * 0.3, -2.04, 0.38, 0.27, 0.02);
        block(group, brass, x, 0.2 + k * 0.3, -2.025, 0.1, 0.02, 0.02);
      }
    }
    const clock = turned(group, metal, 0.05, 2.38, -2.55, 0.17, 0.05);
    clock.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 32),
      matt('#ffffff', 0.6, {
        map: drawn(128, 128, (ink, wide) => {
          ink.fillStyle = '#e9e5da';
          ink.fillRect(0, 0, wide, wide);
          ink.strokeStyle = '#1c1c1c';
          ink.lineWidth = 4;
          for (let i = 0; i < 12; i++) {
            const t = (i * Math.PI) / 6;
            ink.beginPath();
            ink.moveTo(64 + Math.cos(t) * 48, 64 + Math.sin(t) * 48);
            ink.lineTo(64 + Math.cos(t) * 57, 64 + Math.sin(t) * 57);
            ink.stroke();
          }
          ink.lineWidth = 6;
          ink.beginPath();
          ink.moveTo(64, 64);
          ink.lineTo(42, 40);
          ink.moveTo(64, 64);
          ink.lineTo(100, 52);
          ink.stroke();
        }),
      }),
    );
    face.position.set(0.05, 2.38, -2.52);
    group.add(face);
  }
  if (owner === 'quiet') {
    // What is left when everybody has gone: pale squares where flag and clock hung, a shelf of unclaimed boxes, three telephones.
    const pale = matt(blend_(colours.wall, PALETTE.foreground, 0.14));
    block(group, pale, 1.05, 1.75, -2.595, 0.8, 1.15, 0.006, false);
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), pale);
    ring.position.set(0.05, 2.38, -2.59);
    group.add(ring);
    block(group, wood, 1.9, 0.72, -2.35, 1.1, 0.04, 0.34);
    for (const x of [1.4, 2.4]) block(group, dark, x, 0.36, -2.35, 0.05, 0.72, 0.3);
    for (const x of [1.55, 1.9, 2.25]) {
      block(group, dark, x, 0.79, -2.33, 0.2, 0.1, 0.17);
      block(group, metal, x, 0.875, -2.33, 0.24, 0.035, 0.05);
      const dial = turned(group, brass, x, 0.79, -2.24, 0.045, 0.012);
      dial.rotation.x = Math.PI / 2;
    }
  }
  if (owner === 'court') {
    // The judge's desk behind the witness, the benches, a shelf with one file, and a window where the board was.
    block(group, wood, 1.15, 0.62, -2.15, 1.9, 1.24, 0.36);
    block(group, dark, 1.15, 1.26, -2.12, 2.0, 0.05, 0.46);
    block(group, matt('#efe6cf', 0.6), 1.45, 1.33, -2.1, 0.26, 0.08, 0.19);
    block(group, matt(colours.flag, 0.9), 1.15, 2.15, -2.58, 0.5, 0.62, 0.02);
    block(group, brass, 1.15, 2.2, -2.56, 0.05, 0.34, 0.02);
    block(group, brass, 1.15, 2.33, -2.555, 0.3, 0.03, 0.02);
    for (const side of [-1, 1]) turned(group, brass, 1.15 + side * 0.14, 2.24, -2.555, 0.06, 0.02, 0.03);
    block(group, wood, -2.2, 0.44, -1.1, 0.34, 0.05, 1.9);
    for (const z of [-1.9, -0.3]) block(group, dark, -2.2, 0.21, z, 0.3, 0.42, 0.06);
  }
  if (owner === 'water') {
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.2),
      matt('#ffffff', 0.95, {
        map: drawn(512, 362, (ink, wide, high) => {
          ink.fillStyle = `#${blend_(colours.flag, '#0a1a24', 0.35).getHexString()}`;
          ink.fillRect(0, 0, wide, high);
          ink.strokeStyle = PALETTE.background;
          ink.lineWidth = 16;
          for (const y of [0.62, 0.74, 0.86]) {
            ink.beginPath();
            for (let x = -10; x < wide + 20; x += 8) ink.lineTo(x, high * y + Math.sin(x / 26) * 9);
            ink.stroke();
          }
          ink.fillStyle = PALETTE.yellow;
          ink.beginPath();
          ink.arc(wide / 2, high * 0.32, 44, 0, 7);
          ink.fill();
          ink.fillRect(wide / 2 - 26, high * 0.32 + 38, 52, 16);
        }),
      }),
    );
    cloth.position.set(1.05, 1.72, -2.57);
    cloth.rotation.z = -0.03;
    group.add(cloth);
    // Where the Bureau's clock hung the paint is still clean, and little flags go across all of it.
    const pale = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), matt(blend_(colours.wall, PALETTE.foreground, 0.16)));
    pale.position.set(0.05, 2.38, -2.59);
    group.add(pale);
    turned(group, metal, 0.05, 2.38, -2.575, 0.008, 0.03).rotation.x = Math.PI / 2;
    for (let i = 0; i < 13; i++) {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.1, 3, -Math.PI / 2),
        matt([colours.flag, PALETTE.yellow, PALETTE.foreground][i % 3], 0.95, { side: THREE.DoubleSide }),
      );
      m.position.set(-2.4 + i * 0.4, 2.62 - Math.sin(((i % 6) / 6) * Math.PI) * 0.12, -2.55);
      group.add(m);
    }
    block(group, wood, 1.6, 0.42, -2.2, 1.6, 0.05, 0.36);
    for (const x of [0.95, 2.25]) block(group, dark, x, 0.2, -2.2, 0.06, 0.4, 0.3);
    for (const [x, z] of [
      [-0.62, -0.24],
      [0.68, -0.28],
      [1.5, -2.2],
    ]) {
      const y = x === 1.5 ? 0.45 : TOP;
      turned(group, matt('#efe6cf', 0.5), x, y + 0.06, z, 0.022, 0.12);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd37a' }));
      f.scale.y = 2;
      f.position.set(x, y + 0.145, z);
      group.add(f);
    }
  }
  if (owner === 'carrow') {
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3).rotateX(-Math.PI / 2),
      matt('#ffffff', 1, {
        map: drawn(512, 426, (ink, wide, high) => {
          ink.fillStyle = `#${blend_(PALETTE.red, '#1a0808', 0.6).getHexString()}`;
          ink.fillRect(0, 0, wide, high);
          ink.strokeStyle = PALETTE.yellow;
          ink.lineWidth = 6;
          ink.strokeRect(18, 18, wide - 36, high - 36);
          ink.lineWidth = 2;
          ink.strokeRect(34, 34, wide - 68, high - 68);
          for (let i = 0; i < 9; i++)
            for (let j = 0; j < 7; j++) {
              ink.save();
              ink.translate(70 + i * 46, 60 + j * 50);
              ink.rotate(Math.PI / 4);
              ink.strokeRect(-9, -9, 18, 18);
              ink.restore();
            }
        }),
      }),
    );
    rug.position.set(0, 0.006, -0.6);
    rug.receiveShadow = true;
    group.add(rug);
    block(group, brass, 1.05, 1.72, -2.57, 1.02, 0.78, 0.05);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.66),
      matt('#ffffff', 0.5, {
        map: drawn(256, 188, (ink, wide, high) => {
          const s = ink.createLinearGradient(0, 0, 0, high);
          s.addColorStop(0, '#3b4754');
          s.addColorStop(1, '#8a7b5c');
          ink.fillStyle = s;
          ink.fillRect(0, 0, wide, high);
          ink.fillStyle = '#20241f';
          ink.beginPath();
          ink.moveTo(0, high);
          ink.lineTo(0, 120);
          ink.quadraticCurveTo(80, 84, 140, 126);
          ink.quadraticCurveTo(200, 100, wide, 130);
          ink.lineTo(wide, high);
          ink.fill();
        }),
      }),
    );
    art.position.set(1.05, 1.72, -2.54);
    group.add(art);
    // The pupil's chair by the wall, and a warm lamp over the drinks.
    block(group, dark, -0.55, 0.45, -2.3, 0.42, 0.05, 0.4);
    block(group, dark, -0.55, 0.78, -2.48, 0.42, 0.62, 0.04);
    for (const [x, z] of [
      [-0.73, -2.13],
      [-0.37, -2.13],
      [-0.73, -2.47],
      [-0.37, -2.47],
    ])
      block(group, dark, x, 0.22, z, 0.035, 0.44, 0.035);
    const shade = turned(
      group,
      new THREE.MeshBasicMaterial({ color: blend_(colours.lamp, PALETTE.background, 0.2) }),
      2.05,
      1.62,
      -2.42,
      0.12,
      0.16,
      0.08,
    );
    shade.castShadow = false;
    turned(group, brass, 2.05, 1.5, -2.42, 0.012, 0.12);
    block(group, wood, 1.7, 0.4, -2.15, 0.9, 0.8, 0.45);
    for (const [x, h] of [
      [1.5, 0.26],
      [1.68, 0.2],
      [1.86, 0.3],
    ]) {
      turned(group, matt(blend_(PALETTE.orange, '#3a1a08', 0.5), 0.15), x, 0.8 + h / 2, -2.12, 0.045, h, 0.03);
      turned(group, brass, x, 0.8 + h + 0.03, -2.12, 0.014, 0.06);
    }
  }
  if (folder) layTable();
  scene.add(group);
  lamp.color.set(colours.lamp);
  bulb.color.set(colours.lamp);
  lampShade.material.color.copy(blend_(owner === 'carrow' ? PALETTE.red : '#2f3a34', '#000000', 0.25));
  renderer.shadowMap.needsUpdate = true;
}

const lightNow = { on: 1 };
function buildRoom() {
  const [sky] = scene.children.filter(o => o.isHemisphereLight);
  sky.intensity = DARK ? 0.32 : 0.85;
  sun.intensity = 0;
  sun.castShadow = false;
  scene.fog = null;
  camera.near = 0.05;
  hangs = new THREE.Group();
  hangs.position.set(0, 2.9, -0.28);
  scene.add(hangs);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 8), matt('#15161a'));
  cord.position.y = -0.31;
  lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.25, 0.17, 40, 1, true), matt('#2f3a34', 0.5, { side: THREE.DoubleSide }));
  lampShade.position.y = -0.68;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff1d8' }));
  glow.position.y = -0.73;
  bulb = glow.material;
  hangs.add(cord, lampShade, glow);
  lamp = new THREE.SpotLight('#fff1d8', 1, 7, 0.95, 0.55, 1.6);
  lamp.position.set(0, -0.72, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.015;
  lamp.shadow.radius = 5;
  lamp.shadow.camera.near = 0.1;
  hangs.add(lamp, lamp.target);
  lamp.target.position.set(0, -3, 0);
  // A light behind you throws your shadow at the wall across the room. The figure stands behind the camera and is never seen itself.
  back = new THREE.SpotLight('#ffffff', 1, 12, 0.6, 0.5, 1);
  back.position.set(1.5, 1.75, 3.5);
  back.target.position.set(-0.5, 1.35, -2.6);
  back.castShadow = true;
  back.shadow.mapSize.set(1024, 1024);
  back.shadow.bias = -0.0008;
  back.shadow.normalBias = 0.02;
  back.shadow.radius = 7;
  scene.add(back, back.target);
  mine_ = new THREE.Group();
  const black = matt('#000000');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 8, 20), black);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), black);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.1, 24), black);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.012, 28), black);
  body.scale.set(1.15, 1, 0.7);
  body.position.y = 1.06;
  head.position.y = 1.52;
  hat.position.y = 1.65;
  brim.position.y = 1.6;
  mine_.add(body, head, hat, brim);
  mine_.position.set(0.98, 0, 2.05);
  for (const m of mine_.children) m.castShadow = true;
  scene.add(mine_);
  day = new THREE.PointLight(DARK ? PALETTE.blue : '#ffffff', DARK ? 0.5 : 2.2, 8, 1.4);
  day.position.set(-1.9, 2.3, 1.2);
  scene.add(day);
  face_ = new THREE.PointLight('#ffe9cf', 0.2, 1.6, 1.2);
  face_.position.set(0.12, 1.02, -0.18);
  scene.add(face_); // what the table throws back into a face
  buildHands();
  const drop = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const red = matt('#5d0a0c', 0.25);
  for (const [x, z, r] of [
    [0.05, -0.2, 0.016],
    [0.1, -0.13, 0.009],
    [-0.03, -0.1, 0.02],
    [0.16, -0.24, 0.012],
    [-0.12, -0.18, 0.008],
    [0.02, -0.02, 0.011],
    [0.21, -0.1, 0.007],
    [-0.07, -0.26, 0.024],
  ]) {
    const m = new THREE.Mesh(drop, red);
    m.position.set(x, TOP + 0.0015, z);
    m.scale.set(r, 1, r * 1.25);
    m.visible = false;
    scene.add(m);
    spots_.push(m);
  }
}

// Your hands: sleeves, palms and fingers, moved between a few positions.
function buildHands() {
  const skin = matt(blend_('#b98a6e', PALETTE.foreground, 0.12), 0.65);
  const cloth = matt(blend_('#23262d', PALETTE.background, 0.25), 0.95);
  const cuff = matt('#d9d6cc', 0.8);
  hands = [];
  for (const side of [-1, 1]) {
    const hand = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.075, 1.1, 20).rotateX(Math.PI / 2), cloth);
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.037, 0.03, 20).rotateX(Math.PI / 2), cuff);
    arm.position.z = 0.65;
    edge.position.z = 0.09;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 18), skin);
    palm.scale.set(0.86, 0.42, 1.05);
    palm.position.z = 0.03;
    hand.add(arm, edge, palm);
    hand.userData.fingers = [];
    for (let i = 0; i < 5; i++) {
      const thumb = i === 4;
      const root = new THREE.Group();
      const long = thumb ? 0.026 : [0.028, 0.032, 0.03, 0.024][i];
      const thick = thumb ? 0.0105 : 0.0092;
      root.position.set(
        thumb ? -side * 0.04 : (i - 1.5) * 0.0195 * side,
        thumb ? -0.004 : 0.004,
        thumb ? 0.022 : -0.012 - (i === 1 || i === 2 ? 0.005 : 0),
      );
      if (thumb) root.rotation.y = side * 0.75;
      let at = root;
      for (let k = 0; k < 2; k++) {
        const bone = new THREE.Mesh(new THREE.CapsuleGeometry(thick * (1 - k * 0.1), long, 6, 12).rotateX(Math.PI / 2), skin);
        const joint = new THREE.Group();
        bone.position.z = -long / 2 - 0.004;
        bone.castShadow = true;
        at.add(bone);
        joint.position.z = -long - 0.008;
        at.add(joint);
        at = joint;
        if (k === 0) root.userData.joint = joint;
      }
      hand.add(root);
      hand.userData.fingers.push(root);
    }
    for (const m of [arm, edge, palm]) m.castShadow = m.receiveShadow = true;
    hand.userData.side = side;
    scene.add(hand);
    hands.push(hand);
  }
  hands.skin = skin;
  hands.clean = skin.color.clone();
  cup = new THREE.Group();
  const tin = matt(blend_(PALETTE.foreground, '#8a9098', 0.6), 0.35, { metalness: 0.4, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.08, 28, 1, true), tin);
  const wet = new THREE.Mesh(new THREE.CircleGeometry(0.034, 24).rotateX(-Math.PI / 2), matt('#3a4a52', 0.1));
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 10, 24), tin);
  wall.position.y = 0.04;
  wet.position.y = 0.062;
  ear.position.set(0.042, 0.042, 0);
  wall.castShadow = true;
  cup.add(wall, wet, ear);
  cup.position.set(0.5, TOP, 0.12);
  scene.add(cup);
  folder = new THREE.Group();
  block(folder, matt('#b59a68', 0.9), 0, 0.006, 0, 0.27, 0.012, 0.36);
  for (let i = 0; i < 3; i++) {
    const p = block(
      folder,
      matt(blend_('#a9a392', PALETTE.background, i * 0.03), 0.95),
      0.006 * i,
      0.014 + i * 0.002,
      0.004 * i,
      0.235,
      0.002,
      0.32,
    );
    p.rotation.y = (i - 1) * 0.05;
  }
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), matt('#14161c', 0.3));
  pen.rotation.set(0, 0.7, Math.PI / 2);
  pen.position.set(0.02, 0.026, 0.02);
  folder.add(pen);
  folder.position.set(-0.13, TOP, 0.2);
  folder.rotation.y = 0.12;
  scene.add(folder);
}

// Where your hands go for each way of asking: [x, y above the table, z, turn, tilt, curl] for left and right.
const REST = [
  [-0.24, 0.035, 0.33, 0.25, 0, 0.35],
  [0.2, 0.035, 0.33, -0.3, 0, 0.45],
];
const HANDS = {
  patience: [
    [-0.05, 0.035, 0.36, -0.75, 0, 0.55],
    [0.06, 0.05, 0.37, 0.75, 0, 0.55],
  ],
  kindness: [REST[0], [0.2, 0.055, 0.0, 0.1, 0, 0.75]],
  bargain: [REST[0], [0.12, 0.09, 0.02, 0, 0.5, 0.05]],
  trick: [
    [-0.16, 0.06, 0.06, 0.1, 0, 0.2],
    [0.02, 0.06, 0.12, -0.3, 0, 0.3],
  ],
  pressure: [
    [-0.34, 0.035, 0.02, 0.15, 0, 0.1],
    [0.34, 0.035, 0.02, -0.15, 0, 0.1],
  ],
  threat: [
    [-0.34, 0.035, 0.14, 0.2, 0, 1.3],
    [0.24, 0.05, -0.1, -0.2, 0, 1.45],
  ],
};

const act = { way: null, t: 9, struck: 0 };
const SECONDS_ = 1.5; // what you are doing now, and for how long
function moveHands(dt, less) {
  act.t += dt;
  const busy = act.t < SECONDS_;
  const blow = busy && act.way === 'pain';
  const k = busy && !blow && act.way ? Math.sin(Math.min(1, act.t / SECONDS_) * Math.PI) ** 0.6 : 0;
  hands.forEach((hand, i) => {
    const rest = REST[i];
    const to = HANDS[act.way]?.[i] ?? rest;
    const pose = rest.map((v, n) => v + (to[n] - v) * k);
    const fingers = hand.userData.fingers;
    if (blow && i === 1 && !less) {
      const t = (act.t % 0.6) / 0.6;
      const out = act.t < 1.2 ? (t < 0.35 ? (-0.25 * t) / 0.35 : t < 0.5 ? -0.25 + (1.25 * (t - 0.35)) / 0.15 : 1 - (t - 0.5) / 0.5) : 0;
      pose[0] = 0.36 - 0.24 * out;
      pose[1] = 0.3 + 0.17 * out;
      pose[2] = 0.3 - 0.84 * Math.max(-0.3, out);
      pose[3] = 0.5;
      pose[4] = 0.5;
      pose[5] = 1.5;
    }
    const speed = calm() ? 30 : blow ? 40 : 11;
    hand.position.set(
      near_(hand.position.x, pose[0], speed, dt),
      near_(hand.position.y, TOP + pose[1], speed, dt),
      near_(hand.position.z, pose[2], speed, dt),
    );
    hand.rotation.set(pose[4] + 0.12, near_(hand.rotation.y, pose[3], speed, dt), 0);
    fingers.forEach((root, n) => {
      const curl = pose[5] * (n === 4 ? 0.4 : 1);
      root.rotation.x = near_(root.rotation.x, -curl * 0.8, speed, dt);
      root.userData.joint.rotation.x = root.rotation.x * 1.2;
    });
  });
}
