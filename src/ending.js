// ---- The last picture of a story, before the words: the room as the ending leaves it. What it shows is data, in closing.js. ----
let closing = null; // { scene, t, left, group, chair, people } from the end of a story until the next one begins
const closingNow = () => !!closing && closing.left > 0;

const paperMatt = (paint, w = 128, h = 176) => matt('#ffffff', 0.95, { map: drawn(w, h, paint), side: THREE.DoubleSide });
const page_ = (ink, wide, high) => {
  ink.fillStyle = '#e9e3d2';
  ink.fillRect(0, 0, wide, high);
};

const written = (ink, wide, high) => {
  page_(ink, wide, high);
  ink.strokeStyle = '#3a3f55';
  ink.lineWidth = 1.6;
  for (let i = 0; i < 15; i++) {
    ink.beginPath();
    for (let x = 12; x < wide - 12 - ((i * 37) % 30); x += 3) ink.lineTo(x, 16 + i * 10.5 + Math.sin(x * 1.7 + i * 5) * 1.8);
    ink.stroke();
  }
};

const struckOut = (ink, wide, high) => {
  written(ink, wide, high);
  ink.strokeStyle = '#a3151b';
  ink.lineWidth = 4;
  for (let i = 0; i < 15; i++) {
    ink.beginPath();
    ink.moveTo(8, 17 + i * 10.5);
    ink.lineTo(wide - 8, 15 + i * 10.5 + (i % 3));
    ink.stroke();
  }
};

const sheet = (group, paint, x, y, z, turn, size = 1) => {
  const m = part(group, new THREE.PlaneGeometry(0.21 * size, 0.29 * size).rotateX(-Math.PI / 2), paperMatt(paint), x, y, z);
  m.rotation.y = turn;
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
};

const pile = (group, x, y, z, many) => {
  for (let i = 0; i < many; i++) {
    const f = block(group, matt(blend_('#b59a68', i % 2 ? '#8c6f45' : '#d3bd90', 0.4), 0.9), x, y + 0.016 + i * 0.03, z, 0.24, 0.026, 0.32);
    f.rotation.y = Math.sin(i * 2.3) * 0.25;
    block(f, matt('#e9e3d2', 0.95), 0.012, 0, 0.012, 1, 0.6, 1);
  }
};

const telephone = (group, x, z) => {
  const black = matt('#17181c', 0.3);
  const phone = new THREE.Group();
  block(phone, black, 0, 0.05, 0, 0.2, 0.1, 0.17);
  block(phone, black, 0, 0.125, -0.02, 0.24, 0.035, 0.05);
  for (const side of [-1, 1]) turned(phone, black, side * 0.1, 0.112, -0.02, 0.033, 0.03);
  const dial = turned(phone, matt('#a8803a', 0.35), 0, 0.07, 0.088, 0.045, 0.012);
  dial.rotation.x = Math.PI / 2 - 0.15;
  phone.position.set(x, TOP, z);
  phone.scale.setScalar(1.15);
  group.add(phone);
  return phone;
};

const coat_ = (group, colour, x, y, z, turn = 0) => {
  const wool = cloth_(colour);
  const coat = new THREE.Group();
  const body = part(coat, new THREE.CylinderGeometry(0.07, 0.19, 0.85, 24, 1, true), wool, 0, -0.45, 0);
  body.scale.z = 0.55;
  for (const side of [-1, 1]) {
    const sleeve = part(coat, LIMB, wool, side * 0.14, -0.34, 0.02);
    sleeve.scale.set(0.045, 0.17, 0.04);
    sleeve.rotation.z = side * 0.14;
  }
  coat.position.set(x, y, z);
  coat.rotation.y = turn;
  group.add(coat);
  return coat;
};

const THINGS = {
  // The next file is the folder that always lies there.
  folder: () => {},
  hole(group) {
    const wood = matt(blend_(ROOMS[dressed].wood, '#000000', 0.15), 0.8);
    block(group, new THREE.MeshBasicMaterial({ color: '#050505' }), -2.59, 0.78, -1.2, 0.012, 0.24, 0.72, false);
    for (const y of [0.63, 0.93]) block(group, wood, -2.58, y, -1.2, 0.03, 0.06, 0.9);
    const board = block(group, wood, -2.38, 0.32, -0.55, 0.03, 0.72, 0.24);
    board.rotation.set(0.1, 0, -0.5);
  },
  files(group) {
    if (dressed === 'court') {
      pile(group, 0.72, 1.285, -2.1, 5);
      pile(group, 1.72, 1.285, -2.1, 3);
      return;
    }
    pile(group, -2.3, 0, -1.35, 9);
    pile(group, -1.95, 0, -1.05, 5);
    pile(group, -2.25, 0, -0.92, 3);
    for (const [x, z, turn] of [
      [-1.6, -1.3, 0.5],
      [-1.5, -0.85, -0.4],
      [-1.85, -0.65, 1.2],
    ])
      sheet(group, written, x, 0.012, z, turn);
  },
  sheet(group) {
    sheet(group, page_, 0, TOP + 0.003, 0.05, 0.1, 1.2);
    const pen = part(group, new THREE.CylinderGeometry(0.0055, 0.0055, 0.15, 12), matt('#14161c', 0.3), 0.22, TOP + 0.006, 0.07);
    pen.rotation.set(Math.PI / 2, 0, 0.25);
  },
  money(group) {
    const note = paperMatt(
      (ink, wide, high) => {
        ink.fillStyle = '#b9c7a4';
        ink.fillRect(0, 0, wide, high);
        ink.strokeStyle = '#4d6a4a';
        ink.lineWidth = 5;
        ink.strokeRect(7, 7, wide - 14, high - 14);
        ink.beginPath();
        ink.arc(wide / 2, high / 2, 17, 0, 7);
        ink.stroke();
      },
      150,
      72,
    );
    const envelope = part(group, new THREE.PlaneGeometry(0.27, 0.16).rotateX(-Math.PI / 2), matt('#e8dcc0', 0.95), 0.16, TOP + 0.004, 0.13);
    envelope.rotation.y = 0.35;
    for (let i = 0; i < 5; i++) {
      const m = part(
        group,
        new THREE.PlaneGeometry(0.17, 0.08).rotateX(-Math.PI / 2),
        note,
        0.04 - i * 0.03,
        TOP + 0.007 + i * 0.002,
        0.08 - i * 0.012,
      );
      m.rotation.y = 0.35 + i * 0.16;
    }
  },
  typewriter(group) {
    const metal = matt('#2c3a36', 0.4);
    const machine = new THREE.Group();
    block(machine, metal, 0, 0.04, 0, 0.34, 0.08, 0.32);
    block(machine, metal, 0, 0.11, -0.07, 0.32, 0.08, 0.15);
    const roller = turned(machine, matt('#111214', 0.6), 0, 0.17, -0.09, 0.024, 0.4);
    roller.rotation.z = Math.PI / 2;
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9; i++) turned(machine, matt('#d9d6cc', 0.5), (i - 4) * 0.032, 0.088, 0.045 + row * 0.036, 0.011, 0.012);
    const paper = part(machine, new THREE.PlaneGeometry(0.21, 0.2), paperMatt(written, 128, 120), 0, 0.27, -0.11);
    paper.rotation.x = -0.15;
    // It is turned to whoever sits here.
    machine.position.set(0, TOP, 0.05);
    machine.rotation.y = 0.12;
    group.add(machine);
  },
  hooks(group) {
    block(group, matt(blend_(ROOMS[dressed].wood, '#000000', 0.3), 0.7), 0.55, 1.78, -2.57, 0.9, 0.09, 0.03);
    for (const x of [0.3, 0.8]) turned(group, matt('#a8803a', 0.4), x, 1.76, -2.52, 0.014, 0.08).rotation.x = Math.PI / 2;
    coat_(group, '#3f6b4f', 0.3, 1.74, -2.47);
    coat_(group, '#3b3f4a', 0.8, 1.74, -2.47);
  },
  coins(group) {
    const silver = matt('#c9ccd2', 0.3);
    for (let i = 0; i < 11; i++)
      turned(group, silver, 0.1 + ((i * 7) % 11) * 0.028, TOP + 0.004, -0.2 + ((i * 5) % 7) * 0.03, 0.014, 0.005);
  },
  struck(group) {
    for (const [x, z, turn] of [
      [-0.5, -0.08, 0.14],
      [-0.25, 0.02, -0.08],
      [0, -0.06, 0.05],
      [0.26, 0.03, -0.12],
      [0.51, -0.05, 0.1],
    ])
      sheet(group, struckOut, x, TOP + 0.003 + Math.abs(x) * 0.002, z, turn, 1.1);
    const pen = part(group, new THREE.CylinderGeometry(0.006, 0.006, 0.16, 12), matt('#a3151b', 0.4), 0.16, TOP + 0.012, 0.26);
    pen.rotation.set(0, 0.5, Math.PI / 2);
  },
  telephone(group) {
    telephone(group, 0.08, 0.12);
  },
  glass(group) {
    const glass = matt('#cfe3ea', 0.1, { transparent: true, opacity: 0.45 });
    turned(group, glass, 0.15, TOP + 0.06, -0.2, 0.032, 0.12, 0.036);
    turned(group, matt('#9fc3d0', 0.1, { transparent: true, opacity: 0.6 }), 0.15, TOP + 0.04, -0.2, 0.029, 0.075);
  },
};

const HOME = { back: [1.5, 1.75, 3.5], aim: [-0.5, 1.35, -2.6], day: [-1.9, 2.3, 1.2], face: [0.12, 1.02, -0.18] };
function beginClosing() {
  endClosing();
  dressRoom(roomNow());
  const scene_ = closingOf(tale);
  const group = new THREE.Group();
  const when = tale.trial ? 'court' : tale.chapter === 'base' ? 'end' : null;
  for (const thing of scene_.things) THINGS[thing](group);
  if (scene_.chair !== 'none') {
    const chair = buildChair(group);
    if (scene_.chair === 'aside') {
      chair.rotation.y = -0.55;
      chair.position.set(0.3, 0, -0.35);
    }
  }
  const people = scene_.people.map(([who, x, z, turn, carries]) => {
    const act_ = CHAPTERS[0].acts.findIndex(a => a.cases.some(id => CASES[id].who === who));
    const years = when && act_ >= 0 ? yearsSince(act_, when) : 0;
    const person = makePerson(who, { years, standing: true });
    for (const o of person.irons) o.visible = false;
    person.group.position.set(x, 0, z);
    person.group.rotation.y = turn;
    person.holds = !!carries;
    if (carries) {
      coat_(person.group, '#3f6b4f', -0.1, 1.1, 0.25, 0.3).scale.setScalar(0.8);
      coat_(person.group, '#3b3f4a', 0.12, 1.1, 0.27, -0.2).scale.setScalar(0.8);
    }
    group.add(person.group);
    return person;
  });
  scene.add(group);
  closing = { scene: scene_, group, people, t: 0, left: calm() ? CALM_SECONDS : CLOSING_SECONDS };
  corridor.visible = true;
}

// Everything goes back to its place for the next story.
function endClosing() {
  if (!closing) return;
  scene.remove(closing.group);
  closing = null;
  doorLeaf.rotation.y = 0;
  skyPane.color.set('#000000');
  back.position.set(...HOME.back);
  back.target.position.set(...HOME.aim);
  day.position.set(...HOME.day);
  day.color.set(DARK ? PALETTE.blue : '#ffffff');
  back.color.set('#ffffff');
  face_.position.set(...HOME.face);
  face_.distance = 1.6;
  for (const hand of hands) hand.visible = true;
  layTable();
}

// Time passes only while the picture is alone on the screen. A key or a click goes on to the words.
function stepClosing(dt) {
  closing.t += dt;
  closing.left -= dt;
  if (closing.t > SKIP_AFTER && (wasPressed('action') || wasClicked(0))) closing.left = 0;
  if (closing.left <= 0) paint();
}

const between_ = ([a, b], k) => a + (b - a) * k;
function drawClosing(dt) {
  const { scene: now, people } = closing;
  const k = calm() ? 1 : soft_(closing.t, 0, CLOSING_SECONDS * 0.85);
  camera.position.set(...now.from.map((v, i) => between_([v, now.to[i]], k)));
  camera.lookAt(...now.look);
  // A narrow window sees less to the sides: it steps back.
  camera.translateZ(clamp(1.6 - innerWidth / innerHeight, 0, 1.1) * 1.9);
  camera.setViewOffset(innerWidth, innerHeight, 0, 0, innerWidth, innerHeight);
  const fade = calm() ? 1 : soft_(closing.t, 0, 0.5);
  const lit = between_(now.lamp, k) * fade;
  const sunny = between_(now.sun, k) * fade;
  const open = between_(now.door, k);
  lamp.intensity = ROOMS[dressed].power * (DARK ? 8.5 : 8) * lit;
  bulb.color.set(ROOMS[dressed].lamp).multiplyScalar(0.12 + 0.88 * Math.min(1, lit));
  doorLeaf.rotation.y = -1.45 * open;
  skyPane.color.set(DARK ? '#aebfd6' : '#f2f5f8').multiplyScalar(0.06 + 0.94 * sunny);
  // By day the light comes in through the window; otherwise a little of it stands behind you.
  if (now.sun[1] > 0) {
    back.position.set(-4.6, 2.9, -1);
    back.target.position.set(0.3, 0.3, -0.9);
    back.color.set('#fff3dc');
    back.intensity = (DARK ? 34 : 26) * sunny;
  } else back.intensity = (DARK ? 7 : 4) * (0.25 + 0.5 * Math.min(1, lit)) * fade;
  const through = now.door[1] > 0;
  if (through) {
    day.position.set(-1.1, 2.3, -1.6);
    day.color.set(ROOMS[dressed].lamp);
  }
  day.intensity = through ? 2.4 * open * fade : (DARK ? 0.8 : 2.2) * (0.25 + 0.75 * Math.max(lit, sunny)) * fade;
  // What light there is finds the face of the one it is about.
  const [first] = people;
  if (first) {
    face_.position.set(first.group.position.x + 0.5, 1.6, first.group.position.z + 0.9);
    face_.distance = 3.2;
  }
  face_.intensity = (first ? (DARK ? 1.6 : 0.8) : 0) * fade;
  for (const hand of hands) hand.visible = !!now.hands;
  folder.visible = now.things.includes('folder');
  cup.visible = false;
  const still = { fear: 20, trust: 70, strength: 100, blows: 0, harl: false, died: false };
  for (const person of people) livePrisoner(dt, still, true, person);
  hangs.rotation.z = calm() ? 0 : Math.sin(performance.now() / 1300) * 0.006;
}
