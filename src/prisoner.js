// ---- The people: jointed figures whose bodies say how things stand. Limbs are laid between points, so hands stay where they lie.
// What each of them looks like is data, in people.js. ----
const gauss = (x, y, a, b, w, h = w) => Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2);
const soft_ = THREE.MathUtils.smoothstep;
function headShape(look, cut) {
  const ball = new THREE.SphereGeometry(1, 128, 88);
  const points = ball.attributes.position;
  const v = new THREE.Vector3();
  const [size, width, hook] = look.nose;
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i);
    let { x, y, z } = v;
    const f = Math.max(0, z);
    const jaw = y < -0.1 ? 1 - look.jaw * Math.min(1, (-0.1 - y) / 0.8) : 1;
    x *= jaw * (1 - 0.07 * Math.max(0, y - 0.4)) * (1 + look.cheek * gauss(0, y, 0, -0.38, 1, 0.3));
    if (y < 0) z *= 1 - 0.1 * -y * (z < 0 ? 2.5 : 0.4);
    let out =
      0.2 * size * gauss(x, y, 0, -0.1, 0.125 * width, 0.17) +
      0.07 * hook * gauss(x, y, 0, 0.12, 0.09, 0.2) +
      0.045 * look.brow[0] * (gauss(x, y, -0.3, 0.27, 0.26, 0.08) + gauss(x, y, 0.3, 0.27, 0.26, 0.08)) -
      0.13 * (gauss(x, y, -0.37, 0.09, 0.19, 0.12) + gauss(x, y, 0.37, 0.09, 0.19, 0.12)) +
      (0.05 + look.cheek * 0.25) * (gauss(x, y, -0.5, -0.16, 0.2) + gauss(x, y, 0.5, -0.16, 0.2)) +
      0.09 * look.chin * gauss(x, y, 0, -0.78, 0.25, 0.16) +
      0.05 * gauss(x, y, 0, -0.47, 0.22, 0.1) -
      0.03 * gauss(x, y, 0, -0.62, 0.25, 0.05);
    if (f > 0) z += out * Math.min(1, f * 1.6);
    if (cut) {
      x *= cut;
      y = y * cut + 0.02;
      z *= cut;
    }
    points.setXYZ(i, x * 0.079, y * 0.112, z * 0.093);
  }
  ball.computeVertexNormals();
  return ball;
}

const LIMB = new THREE.CapsuleGeometry(1, 1, 8, 20);
const UP = new THREE.Vector3(0, 1, 0);
const ALONG = new THREE.Vector3(1, 0, 0);
const between = (m, a, b, r) => {
  const d = b.clone().sub(a);
  const n = d.length();
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(r, n / 3 + r * 0.6, r);
};

const part = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
};

const tube = (points, r, n = 16) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(a => new THREE.Vector3(...a))), n, r, 8);

// ---- The body and what is worn on it. The trunk is turned on a lathe; clothes are strips around it, from one angle to another,
// where 0 is the middle of the chest. ----
const TRUNK = [
  [0.001, -0.06],
  [0.15, -0.05],
  [0.165, 0.02],
  [0.15, 0.14],
  [0.158, 0.26],
  [0.178, 0.37],
  [0.178, 0.44],
  [0.145, 0.5],
  [0.08, 0.535],
  [0.05, 0.55],
  [0.001, 0.552],
];

function bodyOf(look) {
  const around = (y, grow = 1) => {
    const at = Math.max(
      1,
      TRUNK.findIndex(([, top]) => top >= y),
    );
    const [[r0, y0], [r1, y1]] = [TRUNK[at - 1], TRUNK[at]];
    return (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + look.heavy * gauss(0, y, 0, 0.12, 1, 0.13)) * grow;
  };
  const scale = [1.08 * look.wide, 1, 0.68 * (1 + look.heavy * 2.5)];
  // A point on the clothes, in the measure of the chest.
  const at = (phi, y, grow = 1.05) => {
    const r = around(y, grow);
    return [r * Math.sin(phi) * scale[0], y * look.tall, r * Math.cos(phi) * scale[2]];
  };
  const strip = (from, to, y0, y1, grow) => {
    const [rows, steps] = [22, 36];
    const points = [];
    const uv = [];
    const index = [];
    for (let i = 0; i <= rows; i++) {
      const y = y0 + ((y1 - y0) * i) / rows;
      const [a, b] = [from, to].map(edge => (typeof edge === 'function' ? edge(y) : edge));
      for (let k = 0; k <= steps; k++) {
        points.push(...at(a + ((b - a) * k) / steps, y, grow));
        uv.push(k / steps, i / rows);
        if (i < rows && k < steps) {
          const n = i * (steps + 1) + k;
          index.push(n, n + 1, n + steps + 1, n + 1, n + steps + 2, n + steps + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  return { around, at, strip, scale };
}

const jersey = (a, b) =>
  drawn(8, 256, (ink, wide, high) => {
    ink.fillStyle = a;
    ink.fillRect(0, 0, wide, high);
    ink.fillStyle = b;
    for (let y = 0; y < high; y += 32) ink.fillRect(0, y, wide, 15);
  });
const cloth_ = colour => matt(blend_(colour, PALETTE.background, 0.08), 0.95, { side: THREE.DoubleSide });
// How each kind of jacket is open at the front: the angle at a height.
const OPEN = {
  coat: y => 0.1 + 0.75 * soft_(y, 0.24, 0.52),
  jacket: y => 0.02 + 0.8 * soft_(y, 0.16, 0.5),
  cardigan: y => 0.12 + 0.55 * soft_(y, 0.3, 0.53),
  waistcoat: y => 0.02 + 0.95 * soft_(y, 0.22, 0.5),
  robe: y => 0.03 + 0.5 * soft_(y, 0.36, 0.53),
};

// Dresses the trunk, and says what the arms are covered with.
function dress(chest, look, standing) {
  const body = bodyOf(look);
  const cloth = cloth_(look.cloth);
  const shirt = cloth_(look.shirt);
  const trim = cloth_(look.trim);
  const wears = name => look.wears.includes(name);
  const over = OPEN[look.top];
  const on = (from, to, y0, y1, grow, material) => {
    const m = part(chest, body.strip(from, to, y0, y1, grow), material);
    m.receiveShadow = true;
    return m;
  };
  const button = (phi, y, material, size = 0.0085) => {
    const b = part(chest, new THREE.SphereGeometry(size, 12, 8), material, ...body.at(phi, y, 1.06));
    b.scale.z = 0.5;
  };
  const inner =
    look.top === 'striped' ? matt('#ffffff', 0.95, { map: jersey(look.cloth, look.shirt) }) : over || look.top === 'apron' ? shirt : cloth;
  const trunk = part(
    chest,
    new THREE.LatheGeometry(
      TRUNK.map(([r, y]) => new THREE.Vector2(r < 0.01 ? r : body.around(y), y * look.tall)),
      40,
    ),
    inner,
  );
  trunk.scale.set(...body.scale);
  trunk.receiveShadow = true;
  const sleeve = look.top === 'striped' || over ? (look.top === 'waistcoat' ? shirt : cloth) : inner;
  const sleeves = look.top === 'striped' ? matt(look.cloth, 0.95) : sleeve;
  for (const x of [-1, 1]) {
    const s = part(
      chest,
      new THREE.SphereGeometry(0.056 * (0.6 + 0.4 * look.strong), 24, 18),
      sleeves,
      x * 0.168 * look.wide,
      0.438 * look.tall,
    );
    if (wears('straps')) {
      const strap = part(chest, BOX_, trim, x * 0.155 * look.wide, 0.492 * look.tall, 0);
      strap.scale.set(0.085, 0.012, 0.045);
      strap.rotation.z = -x * 0.35;
    }
    s.receiveShadow = true;
  }
  if (over) {
    on(over, y => Math.PI * 2 - over(y), -0.05, 0.525, 1.07, cloth);
    // Lapels: the edge of the cloth, folded back.
    if (look.top === 'coat' || look.top === 'jacket')
      for (const side of [-1, 1])
        on(
          y => side * over(y),
          y => side * (over(y) + 0.03 + 0.42 * gauss(0, y, 0, 0.42, 1, 0.1)),
          0.2,
          0.525,
          1.1,
          wears('collar') ? trim : matt(blend_(look.cloth, '#000000', 0.22), 0.95, { side: THREE.DoubleSide }),
        );
  }
  const band = part(chest, new THREE.TorusGeometry(0.052 * look.strong ** 0.5, 0.009, 12, 32).rotateX(Math.PI / 2), over ? shirt : cloth);
  band.position.set(0, 0.548 * look.tall, 0.006);
  band.scale.set(1, 1.2, 0.95);
  const wings = (material, size = 1) => {
    for (const side of [-1, 1]) {
      const wing = part(chest, BOX_, material, side * 0.03, 0.535 * look.tall, 0.056);
      wing.scale.set(0.045 * size, 0.022 * size, 0.005);
      wing.rotation.set(-0.5, side * 0.45, -side * 0.55);
    }
  };
  if (['jacket', 'waistcoat', 'shirt', 'blouse', 'apron', 'cardigan'].includes(look.top))
    wings(over || look.top === 'apron' ? shirt : cloth, look.top === 'blouse' ? 1.35 : 1);
  if (look.top === 'rollneck') {
    const roll = part(chest, new THREE.CylinderGeometry(0.05, 0.058, 0.07, 28), cloth, 0, 0.575 * look.tall, 0.006);
    roll.scale.z = 1.05;
  }
  if (look.top === 'jumper') {
    const knit = part(chest, new THREE.TorusGeometry(0.062, 0.014, 12, 32).rotateX(Math.PI / 2), trim, 0, 0.535 * look.tall, 0.008);
    knit.scale.set(1.05, 1.2, 1);
    on(0, Math.PI * 2, -0.05, 0.02, 1.05, trim);
  }
  if (look.top === 'apron') {
    on(-0.95, 0.95, -0.05, 0.36, 1.05, cloth);
    for (const side of [-1, 1]) on(side * 0.6, side * 0.72, 0.35, 0.52, 1.05, trim);
  }
  if (['shirt', 'blouse'].includes(look.top)) for (let i = 0; i < 4; i++) button(0, 0.46 - i * 0.085, trim);
  if (look.top === 'waistcoat') for (let i = 0; i < 4; i++) button(0.03, 0.2 - i * 0.055, trim, 0.0075);
  if (wears('buttons') && over) for (const phi of [-0.52, 0.52]) for (let i = 0; i < 4; i++) button(phi, 0.3 - i * 0.075, trim, 0.011);
  if (wears('tie')) {
    on(
      y => -0.06 - 0.1 * (1 - y / 0.5) ** 2,
      y => 0.06 + 0.1 * (1 - y / 0.5) ** 2,
      0.14,
      0.5,
      1.045,
      matt(blend_(look.trim, PALETTE.background, 0.05), 0.6, { side: THREE.DoubleSide }),
    );
    const knot = part(chest, new THREE.SphereGeometry(0.015, 14, 10), trim, 0, 0.525 * look.tall, 0.066);
    knot.scale.set(1, 1.2, 0.7);
  }
  if (wears('scarf')) {
    const wound = part(chest, new THREE.TorusGeometry(0.064, 0.024, 14, 32).rotateX(Math.PI / 2), trim, 0, 0.55 * look.tall, 0.008);
    wound.scale.set(1.05, 0.95, 1.1);
    wound.rotation.z = 0.07;
    on(0.12, 0.4, 0.28, 0.52, 1.14, trim);
  }
  if (wears('braces')) for (const side of [-1, 1]) on(side * 0.5, side * 0.66, -0.05, 0.5, 1.03, cloth_('#6b4a2c'));
  if (wears('patch')) on(-0.95, -0.68, 0.18, 0.28, 1.09, cloth_('#4a4f6b'));
  if (wears('flour'))
    for (const [phi, y, size] of [
      [1.02, 0.43, 0.1],
      [-0.8, 0.3, 0.2],
      [0.62, 0.16, 0.16],
      [-1.05, 0.44, 0.08],
    ])
      on(
        phi - size,
        phi + size,
        y - size * 0.18,
        y + size * 0.18,
        1.115,
        matt(blend_(look.cloth, look.trim, 0.6), 1, { side: THREE.DoubleSide }),
      );
  if (wears('pocket')) {
    on(0.62, 0.95, 0.3, 0.37, 1.085, trim);
    const pen = part(chest, BOX_, matt('#22405e', 0.4), ...body.at(0.72, 0.385, 1.1));
    pen.scale.set(0.006, 0.05, 0.006);
  }
  if (wears('handkerchief')) on(0.62, 0.82, 0.375, 0.405, 1.14, shirt);
  if (wears('brooch')) button(0.45, 0.45, matt('#d8b04a', 0.3), 0.014);
  if (wears('bands')) for (const side of [-1, 1]) on(side * 0.03, side * 0.17, 0.38, 0.52, 1.13, shirt);
  if (standing) {
    // Whoever stands is seen from top to toe: a long coat or an apron reaches the knees, a jacket only the hips.
    const long = { coat: 0.5, robe: 0.72, apron: 0.5, blouse: 0.62, jacket: 0.17, cardigan: 0.17 }[look.top] ?? 0;
    const round = body.around(-0.03, 1.07);
    if (long) {
      const skirt = part(chest, new THREE.CylinderGeometry(round, round + long * 0.09, long, 32, 1, true), cloth, 0, -0.03 - long / 2, 0);
      skirt.scale.set(body.scale[0], 1, Math.max(body.scale[2], 1.05));
    }
    const seat_ = part(chest, new THREE.SphereGeometry(0.15, 24, 18), matt('#2c2e34', 0.95), 0, -0.06, 0);
    seat_.scale.set(body.scale[0], 0.7, body.scale[2]);
  }
  return sleeves;
}

// ---- Hair: the head's own shape, a little larger, with the face cut out of it. Below the hair line it sinks under the skin, so
// the edge is a clean one. ----
// thick: how much larger. low: where it ends at the sides and behind. front: where it begins over the face.
const HAIR = {
  short: { thick: 1.1, low: -0.02, front: 0.066 },
  parted: { thick: 1.1, low: -0.012, front: 0.07 },
  crop: { thick: 1.045, low: 0.005, front: 0.066 },
  shaved: { thick: 1.022, low: 0.004, front: 0.07 },
  receding: { thick: 1.07, low: -0.022, front: 0.08 },
  ring: { thick: 1.1, low: -0.035, front: 0.3 },
  curls: { thick: 1.06, low: -0.01, front: 0.068 },
  waves: { thick: 1.12, low: -0.035, front: 0.072 },
  fringe: { thick: 1.11, low: -0.03, front: 0.058 },
  bob: { thick: 1.12, low: -0.07, front: 0.048 },
  set: { thick: 1.12, low: -0.06, front: 0.07 },
  bun: { thick: 1.06, low: -0.03, front: 0.072 },
  knot: { thick: 1.06, low: -0.045, front: 0.075 },
  braid: { thick: 1.09, low: -0.05, front: 0.068 },
  kerchief: { thick: 1.1, low: -0.06, front: 0.07 },
};

const hairLine = (style, x) => {
  const { front } = HAIR[style];
  if (style === 'parted') return front - Math.max(0, x + 0.02) * 0.35 - Math.max(0, Math.abs(x) - 0.046) * 2;
  if (style === 'fringe') return front - 0.016 * Math.sin((x + 0.035) * 40) - Math.max(0, Math.abs(x) - 0.055) * 2.2;
  if (style === 'bob') return front - Math.max(0, Math.abs(x) - 0.05) * 3;
  if (style === 'receding') return front + Math.min(Math.abs(x), 0.045) * 0.45 - Math.max(0, Math.abs(x) - 0.058) * 3.4;
  if (style === 'short') return front + 0.004 * Math.sin(x * 90 + 1) - Math.max(0, Math.abs(x) - 0.046) * 2.2;
  return front - Math.max(0, Math.abs(x) - 0.046) * 2.2;
};

const hairMatt = colour => matt(colour, 0.85, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
function shell(look, thick, shows) {
  const g = headShape(look, thick);
  const sunk = 0.88 / thick;
  const points = g.attributes.position;
  const seen = [];
  for (let i = 0; i < points.count; i++) {
    const [x, y, z] = [points.getX(i), points.getY(i), points.getZ(i)];
    const shown = shows(x, y, z);
    const k = sunk + (1 - sunk) * shown;
    seen.push(shown > 0);
    points.setXYZ(i, x * k, y * k, z * k);
  }
  // What lies wholly under the skin is left out.
  const all = [...g.index.array];
  g.setIndex(all.filter((_, n) => [0, 1, 2].some(at => seen[all[n - (n % 3) + at]])));
  g.computeVertexNormals();
  return g;
}

function growHair(head, look, colour) {
  const { style } = look;
  const { thick, low } = HAIR[style];
  const hair = hairMatt(style === 'shaved' ? blend_(colour, look.skin, 0.45) : colour);
  const cap = (th, line, material) =>
    part(
      head,
      shell(look, th, (x, y, z) => {
        const edge = THREE.MathUtils.lerp(low, line(x), soft_(z, -0.028, 0.03));
        const top = style === 'ring' ? 1 - soft_(y, 0.045, 0.06) : 1;
        return soft_(y, edge - 0.007, edge + 0.006) * top;
      }),
      material,
    );
  const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1) => {
    const b = part(head, new THREE.SphereGeometry(r, 20, 16), hair, x, y, z);
    b.scale.set(sx, sy, sz);
    return b;
  };
  if (style === 'kerchief') {
    cap(1.05, () => 0.058, hair);
    const scarf = hairMatt(look.trim);
    cap(thick, x => hairLine(style, x), scarf);
    // Tied in front, as for work.
    for (const side of [-1, 1]) {
      const end = part(head, new THREE.SphereGeometry(0.017, 16, 12), scarf, side * 0.02, 0.098, 0.066);
      end.scale.set(1.3, 0.55, 0.6);
      end.rotation.z = side * 0.6;
    }
    part(head, new THREE.SphereGeometry(0.0105, 14, 10), scarf, 0, 0.09, 0.07);
    return;
  }
  cap(thick, x => hairLine(style, x), hair);
  if (style === 'bun') ball(0, 0.128, -0.02, 0.042, 1.05, 0.85, 1);
  if (style === 'knot') {
    ball(0, -0.03, -0.112, 0.036);
    part(
      head,
      tube(
        [
          [0.02, 0.077, 0.07],
          [0.03, 0.1, 0.045],
          [0.034, 0.112, -0.01],
        ],
        0.008,
      ),
      hairMatt('#857d75'),
    );
  }
  if (style === 'parted') ball(0.02, 0.088, 0.03, 0.05, 1.15, 0.6, 1);
  if (style === 'fringe') {
    ball(-0.02, 0.09, 0.04, 0.048, 1.25, 0.6, 1);
    for (const [x, y, r] of [
      [-0.045, 0.06, 0.017],
      [-0.022, 0.056, 0.018],
      [0.004, 0.061, 0.017],
    ])
      ball(x, y, 0.079 - Math.abs(x) * 0.35, r, 1, 1.5, 0.6).rotation.z = 0.5;
    for (const x of [-1, 1]) ball(x * 0.079, 0, -0.01, 0.02, 0.6, 1.6, 1.3);
  }
  if (style === 'waves') {
    for (const [x, y, z, r] of [
      [-0.04, 0.092, 0.045, 0.036],
      [0.005, 0.1, 0.048, 0.04],
      [0.045, 0.088, 0.04, 0.034],
      [-0.075, 0.05, 0, 0.03],
      [0.077, 0.045, 0, 0.03],
      [-0.08, 0.005, -0.02, 0.027],
      [0.08, 0, -0.02, 0.027],
    ])
      ball(x, y, z, r, 1, 0.9, 1);
  }
  if (style === 'bob')
    for (const x of [-1, 1]) {
      const side = part(head, new THREE.CapsuleGeometry(0.026, 0.085, 8, 18), hair, x * 0.076, -0.03, 0.002);
      side.scale.set(0.75, 1, 1.9);
    }
  if (style === 'set')
    for (const x of [-1, 1])
      for (const [dx, y, z, r] of [
        [0.066, 0.06, 0.035, 0.026],
        [0.078, 0.028, 0.022, 0.026],
        [0.083, -0.006, 0.01, 0.025],
        [0.082, -0.04, 0.0, 0.026],
        [0.072, -0.07, -0.012, 0.025],
      ])
        ball(x * dx, y, z, r, 0.85, 0.75, 1.3);
  if (style === 'curls') {
    for (let i = 0; i < 90; i++) {
      // Evenly over the top of the head.
      const up = 1 - (i / 90) * 1.05;
      const turn_ = i * 2.39996;
      const r = Math.sqrt(1 - up * up);
      const [x, y, z] = [r * Math.sin(turn_) * 0.082, 0.004 + up * 0.112, r * Math.cos(turn_) * 0.09 - 0.004];
      if (z > 0.02 && y < hairLine('curls', x) + 0.006) continue;
      ball(x, y, z, 0.0165 + ((i * 7) % 5) * 0.0012);
    }
  }
  if (style === 'braid')
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      ball(
        0.05 + 0.055 * Math.sin(t * 2.6),
        -0.045 - t * 0.2,
        -0.085 + 0.155 * soft_(t, 0, 0.7),
        0.021 - t * 0.006,
        1.15,
        0.85,
        1,
      ).rotation.z = i % 2 ? 0.5 : -0.5;
    }
}

function growBeard(head, look, colour) {
  const { beard } = look;
  const hair = hairMatt(colour);
  if (['beard', 'long', 'goatee'].includes(beard)) {
    const goatee = beard === 'goatee';
    const g = shell(look, goatee ? 1.06 : 1.09, (x, y, z) => {
      const aside = Math.abs(x);
      const edge = goatee ? -0.07 : -0.071 + 0.062 * soft_(aside, 0.024, 0.062);
      return soft_(edge - y, -0.003, 0.006) * (goatee ? 1 - soft_(aside, 0.024, 0.031) : soft_(z, -0.03, 0));
    });
    if (beard === 'long') {
      const points = g.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const y = points.getY(i);
        if (y < -0.08) points.setY(i, y - (-0.08 - y) * 1.6);
      }
      g.computeVertexNormals();
    }
    part(head, g, hair);
  }
  if (['beard', 'long', 'goatee', 'moustache', 'walrus'].includes(beard))
    for (const side of [-1, 1]) {
      const big = beard === 'walrus';
      const m = part(
        head,
        tube(
          [
            [side * 0.001, -0.037, 0.0925],
            [side * 0.012, -0.0385, 0.0905],
            [side * 0.025, big ? -0.052 : -0.0455, 0.079],
            ...(big ? [[side * 0.032, -0.068, 0.07]] : []),
          ],
          big ? 0.0085 : beard === 'moustache' ? 0.0058 : 0.0048,
        ),
        hair,
      );
      m.scale.z = 1.02;
    }
}

function buildFace(head, look, skin, tone, colour) {
  const shape = headShape(look);
  const face = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  shape.setAttribute('color', new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3));
  face.castShadow = face.receiveShadow = true;
  head.add(face);
  for (const x of [-1, 1]) {
    const ear = part(head, new THREE.SphereGeometry(0.02 * look.ears, 18, 14), skin, x * 0.079, 0, -0.004);
    ear.scale.set(0.42, 1.2, 0.8);
    ear.rotation.y = x * (0.35 - (look.ears - 1) * 1.5);
  }
  const eyes = [];
  const lids = [];
  const brows = [];
  const white = matt('#e2dcd3', 0.25);
  const iris = matt(look.iris, 0.2);
  const pupil = new THREE.MeshBasicMaterial({ color: '#080606' });
  const [gap, size] = look.eye;
  for (const x of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(x * 0.0295 * gap, 0.0085, 0.0712);
    eye.scale.set(size, size, 1);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0128, 24, 18), white);
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 20), iris);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.003, 16), pupil);
    ring.position.z = 0.0127;
    dot.position.z = 0.013;
    const gaze = new THREE.Group();
    gaze.add(ball, ring, dot);
    eye.add(gaze);
    eyes.push(gaze);
    const lid = start => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.0138, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        matt(blend_(tone, '#6b2f22', 0.22), 0.8),
      );
      m.rotation.x = start;
      eye.add(m);
      return m;
    };
    lids.push([lid(-0.2), lid(Math.PI)]);
    head.add(eye);
    const bow = tube(
      [
        [-0.017, -0.001, -0.004],
        [-0.006, 0.003, 0.002],
        [0.006, 0.003, 0.002],
        [0.017, -0.002, -0.006],
      ],
      0.0028,
    );
    const brow = new THREE.Mesh(bow, matt(blend_(colour, '#000000', 0.15), 0.9));
    brow.position.set(x * 0.031 * gap, 0.033 + look.brow[2], 0.0905);
    brow.rotation.y = x * 0.35;
    brow.scale.set(1, look.brow[0] * 1.15, 0.7);
    head.add(brow);
    brows.push(brow);
  }
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.0515, 0.0875);
  const [, full, corner] = look.mouth;
  const lip = matt(blend_(tone, '#5a1f22', 0.45 + 0.2 * full), 0.5);
  const bend = y =>
    tube(
      [
        [-0.021, -0.0022 + corner, -0.0075],
        [-0.009, y, 0.0005],
        [0, y * 0.7, 0.0015],
        [0.009, y, 0.0005],
        [0.021, -0.0022 + corner, -0.0075],
      ],
      0.0031 * (0.45 + 0.55 * full),
      24,
    );
  const upper = new THREE.Mesh(bend(0.0016), lip);
  const under = new THREE.Mesh(bend(-0.0022), lip);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 24, 16), new THREE.MeshBasicMaterial({ color: '#1c0708' }));
  hole.scale.set(1, 0.1, 0.18);
  hole.position.z = -0.003;
  mouth.add(upper, under, hole);
  head.add(mouth);
  if (look.wears.includes('glasses')) {
    const wire = matt(look.style === 'bun' ? '#5a2f22' : '#22242a', 0.35);
    for (const x of [-1, 1]) {
      const lens = part(head, new THREE.TorusGeometry(0.0185, 0.0019, 8, 32), wire, x * 0.0295 * gap, 0.007, 0.0995);
      lens.rotation.y = x * 0.14;
      part(
        head,
        tube(
          [
            [x * 0.047, 0.01, 0.0965],
            [x * 0.074, 0.01, 0.045],
            [x * 0.083, 0.006, 0],
          ],
          0.0016,
        ),
        wire,
      );
    }
    part(
      head,
      tube(
        [
          [-0.0115, 0.009, 0.1005],
          [0, 0.014, 0.106],
          [0.0115, 0.009, 0.1005],
        ],
        0.0019,
      ),
      wire,
    );
  }
  return { face, eyes, lids, brows, mouth, upper, under, hole };
}

function buildArms(group, look, sleeve, skin) {
  const wears = name => look.wears.includes(name);
  const tips = wears('ink')
    ? matt(blend_(look.skin, '#14161f', 0.88), 0.6)
    : wears('redHands')
      ? matt(blend_(look.skin, '#a83222', 0.6), 0.7)
      : skin;
  const thumb = wears('inkThumb') ? matt('#2f7a4a', 0.6) : tips;
  const iron_ = matt('#8d939c', 0.3, { metalness: 0.7 });
  const irons = [];
  const arms = [-1, 1].map(side => {
    const upperArm = new THREE.Mesh(LIMB, sleeve);
    const fore = new THREE.Mesh(LIMB, wears('rolled') ? skin : sleeve);
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 18), wears('redHands') ? tips : skin);
    palm.scale.set(0.85, 0.42, 1.05);
    hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.05, 6, 12).rotateX(Math.PI / 2), tips);
      f.position.set((i - 1.5) * 0.0172, 0, 0.055 - Math.abs(i - 1.3) * 0.004);
      f.castShadow = true;
      hand.add(f);
      fingers.push(f);
    }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.034, 6, 12).rotateX(Math.PI / 2), side < 0 ? thumb : tips);
    th.position.set(-side * 0.036, 0, 0.022);
    th.rotation.y = -side * 0.6;
    hand.add(th);
    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.036 * look.strong ** 0.4, 0.0055, 10, 28), iron_);
    iron.position.z = -0.045;
    hand.add(iron);
    irons.push(iron);
    hand.scale.setScalar(0.55 + 0.45 * look.strong);
    for (const m of [upperArm, fore, palm]) m.castShadow = m.receiveShadow = true;
    group.add(upperArm, fore, hand);
    const garter = wears('garters') && part(group, new THREE.TorusGeometry(0.042 * look.strong, 0.006, 8, 24), cloth_(look.trim));
    return { side, upperArm, fore, hand, fingers, garter };
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 10).rotateZ(Math.PI / 2), iron_);
  group.add(bar);
  irons.push(bar);
  return { arms, bar, irons };
}

const chairMatt = () => matt(ROOMS[dressed].wood, 0.7);
function buildChair(parent) {
  const wood = chairMatt();
  const chair = new THREE.Group();
  block(chair, wood, 0, 0.44, -0.86, 0.46, 0.04, 0.44);
  for (const x of [-0.2, 0.2]) {
    block(chair, wood, x, 0.7, -1.09, 0.04, 1.0, 0.04);
    block(chair, wood, x, 0.22, -0.68, 0.04, 0.44, 0.04);
  }
  for (const y of [0.78, 0.98, 1.14]) block(chair, wood, 0, y, -1.09, 0.4, 0.06, 0.025);
  parent.add(chair);
  return chair;
}

// One person, on the chair, or standing with the arms down.
function makePerson(id, { years = 0, standing = false } = {}) {
  const look = older(LOOKS[id], years);
  const colour = blend_(look.hair, '#c4c1ba', look.grey ?? 0);
  const tone = blend_(look.skin, PALETTE.foreground, 0.06);
  const skin = matt(tone, 0.6);
  const group = new THREE.Group();
  const chair = standing ? null : buildChair(group);
  const hips = new THREE.Group();
  if (standing) hips.position.set(0, 0.86 * look.tall, 0);
  else hips.position.set(look.sits.shift, 0.5, -0.84);
  group.add(hips);
  const chest = new THREE.Group();
  hips.add(chest);
  const sleeve = dress(chest, look, standing);
  const neck = new THREE.Group();
  neck.position.set(0, 0.53 * look.tall, 0);
  chest.add(neck);
  const thick = look.strong ** 0.6;
  const throat = part(neck, new THREE.CylinderGeometry(0.041 * thick, 0.05 * thick, 0.13, 24), skin, 0, 0.045, 0);
  throat.receiveShadow = true;
  const head = new THREE.Group();
  head.position.set(0, 0.192, 0.018);
  head.scale.set(1.13 * look.head[0], 1.13 * look.head[1], 1.13);
  neck.add(head);
  const face = buildFace(head, look, skin, tone, colour);
  growHair(head, look, colour);
  growBeard(head, look, colour);
  if (look.wears.includes('headband'))
    part(head, new THREE.TorusGeometry(0.098, 0.0055, 8, 40, Math.PI), hairMatt('#1e1a1c'), 0, 0.02, 0.012).scale.set(0.97, 1.12, 1.6);
  const { arms, bar, irons } = buildArms(group, look, sleeve, skin);
  const trousers = matt('#2c2e34', 0.95);
  for (const x of [-1, 1]) {
    const thigh = new THREE.Mesh(LIMB, trousers);
    const shin = new THREE.Mesh(LIMB, trousers);
    const at = (side, y, z) => new THREE.Vector3(x * side, y, z);
    const high = 0.86 * look.tall;
    if (standing) {
      between(thigh, at(0.085, high, 0), at(0.09, high / 2, 0.01), 0.068);
      between(shin, at(0.09, high / 2, 0.01), at(0.095, 0.05, 0), 0.05);
      part(group, new THREE.SphereGeometry(0.06, 18, 12), matt('#15161a', 0.5), x * 0.098, 0.035, 0.045).scale.set(0.75, 0.6, 1.7);
    } else {
      between(thigh, at(0.09, 0.5, -0.82), at(0.13, 0.5, -0.42), 0.075);
      between(shin, at(0.13, 0.48, -0.42), at(0.13, 0.06, -0.46), 0.055);
    }
    thigh.castShadow = shin.castShadow = true;
    group.add(thigh, shin);
  }
  let drape = null;
  if (look.wears.includes('coatOnArm') && !standing) {
    // The coat of somebody else, with burns on its sleeves.
    drape = new THREE.Group();
    const wool = cloth_('#6b5136');
    const burnt = matt('#17120f', 1);
    part(drape, LIMB, wool).scale.set(0.07, 0.1, 0.06);
    // It hangs down on both sides of the arm, folded once, with one sleeve over the edge.
    for (const [x, y, z, turn, wide, long] of [
      [0.01, 0.02, 0.055, 0.1, 0.075, 0.07],
      [0.02, -0.05, 0.05, -0.15, 0.06, 0.055],
      [0.07, 0.01, 0.02, 0.2, 0.045, 0.1],
    ]) {
      const fold = part(drape, LIMB, wool, x, y, z);
      fold.scale.set(wide, long, 0.03);
      fold.rotation.z = turn;
    }
    for (const [x, y, z, r] of [
      [0.03, 0.07, 0.075, 0.024],
      [-0.02, -0.02, 0.078, 0.03],
      [0.03, -0.08, 0.07, 0.02],
      [0.1, 0.03, 0.03, 0.022],
    ])
      part(drape, new THREE.SphereGeometry(r, 16, 12), burnt, x, y, z).scale.z = 0.4;
    group.add(drape);
  }
  const person = {
    id,
    years,
    standing,
    asks: false,
    free: false,
    group,
    chair,
    chest,
    neck,
    head,
    ...face,
    arms,
    bar,
    irons,
    drape,
    tone,
    skin,
    L: look,
    hairColour: colour,
    now: { fear: 0.4, trust: 0.2, strength: 0.8 },
    breath: 0,
    hit: 0,
    flinch: 0,
    talk: 0,
    blink: 2,
    away: 0,
    wounds: -1,
    dead: 0,
  };
  paintFace(0, false, person);
  return person;
}

let man = null;
// In the last chapter someone else sits there and asks: no handcuffs, and the lamp keeps the face dark. In the court nobody
// across from you wears them either (free), and years have gone by.
function seat(id, asks = false, free = asks, years = 0) {
  if (man?.id === id && man.asks === asks && man.free === free && man.years === years && man.room === dressed) return;
  if (man) scene.remove(man.group);
  man = makePerson(id, { years });
  Object.assign(man, { asks, free, room: dressed });
  scene.add(man.group);
  if (free) for (const o of man.irons) o.visible = false;
  if (!asks) return;
  const dark = new THREE.MeshBasicMaterial({ color: '#101014' });
  const lit = new Set();
  for (const { hand } of man.arms) hand.traverse(o => lit.add(o));
  man.chair.traverse(o => lit.add(o));
  man.group.traverse(o => {
    if (o.isMesh && !lit.has(o)) o.material = dark;
  });
  for (const o of [...man.eyes, ...man.brows, man.mouth]) o.visible = false;
}

// Skin, with bruises and blood that stay for as long as the session does.
function paintFace(wounds, less, man_ = man) {
  const key = less ? 0 : wounds;
  if (man_.wounds === key) return;
  man_.wounds = key;
  const { face, L: look, tone } = man_;
  const points = face.geometry.attributes.position;
  const colours = face.geometry.attributes.color;
  const colour = new THREE.Color();
  const bruising = key && Math.min(1, 0.55 + key * 0.15);
  const bruise = blend_(tone, '#3d1240', 0.85);
  const blood = col('#8a0d10');
  const deep = blend_(tone, '#6b2f22', 0.45);
  const stubble = blend_(man_.hairColour, '#2a2420', 0.4);
  const freckle = col('#9a5430');
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / 0.079;
    const y = points.getY(i) / 0.112;
    const front = points.getZ(i) > 0.01 ? 1 : 0;
    colour.copy(tone);
    colour.lerp(
      deep,
      front *
        (0.4 * (gauss(x, y, -0.37, 0.05, 0.2, 0.12) + gauss(x, y, 0.37, 0.05, 0.2, 0.12)) +
          0.28 * gauss(x, y, 0, -0.1, 0.13) +
          0.16 * (gauss(x, y, -0.5, -0.2, 0.2) + gauss(x, y, 0.5, -0.2, 0.2))),
    );
    if (look.lines)
      for (const at of [-1, 1])
        colour.lerp(
          deep,
          front *
            0.5 *
            look.lines *
            (gauss(x - at * 0.02 + (y + 0.3) * at * 0.5, y, at * 0.33, -0.34, 0.035, 0.18) +
              0.6 * gauss(x, y, at * 0.36, -0.06, 0.18, 0.022) +
              0.4 * gauss(x, y, 0, 0.5, 0.35, 0.018)),
        );
    // A shadow of a beard, under the cheeks and around the mouth.
    if (look.beard === 'stubble') colour.lerp(stubble, 0.42 * front * soft_(-y, 0.12, 0.42) * (1 - gauss(x, y, 0, -0.46, 0.26, 0.07)));
    if (look.wears.includes('freckles')) {
      const spot = Math.sin(x * 61 + Math.sin(y * 47) * 2) * Math.sin(y * 71 + Math.sin(x * 39) * 2);
      colour.lerp(freckle, 0.5 * front * soft_(spot, 0.45, 0.8) * gauss(0, y, 0, -0.06, 1, 0.2));
    }
    if (bruising) {
      colour.lerp(
        bruise,
        clamp(
          front *
            bruising *
            (gauss(x, y, 0.4, 0.07, 0.24, 0.2) +
              (key > 1 ? 0.8 * gauss(x, y, -0.5, -0.33, 0.24) : 0) +
              (key > 2 ? 0.7 * gauss(x, y, -0.3, 0.45, 0.2) : 0)),
          0,
          0.9,
        ),
      );
      const run = clamp(
        front *
          (1.8 * gauss(x, y, 0.08, -0.33, 0.065, 0.13) +
            (key > 1 ? 1.5 * gauss(x + (y - 0.2) * 0.12, y, 0.5, 0.2, 0.055, 0.26) + 1.3 * gauss(x, y, 0.2, -0.6, 0.055, 0.16) : 0)),
        0,
        1,
      );
      colour.lerp(blood, run);
    }
    colours.setXYZ(i, colour.r, colour.g, colour.b);
  }
  colours.needsUpdate = true;
  for (const lid of man_.lids[1]) lid.material.color.copy(blend_(tone, '#6b2f22', 0.22)).lerp(bruise, bruising * 0.7);
}

const scratchShoulder = new THREE.Vector3();
const scratchWrist = new THREE.Vector3();
// Everybody moves by the same rules, from their own way of sitting.
function livePrisoner(dt, session, less, sitter = man) {
  const now = sitter.now;
  const { L: look } = sitter;
  const own_ = look.sits;
  const ease = (k, to) => {
    now[k] = near_(now[k], to, 2.5, dt);
  };
  ease('fear', session.fear / 100);
  ease('trust', session.trust / 100);
  ease('strength', session.strength / 100);
  sitter.dead = near_(sitter.dead, session.died ? 1 : 0, 3, dt);
  const dead = sitter.dead;
  const live = 1 - dead;
  const still = calm();
  sitter.breath += dt * (1.5 + now.fear * 2.6 + (1 - now.strength) * 0.6) * live;
  sitter.hit = Math.max(0, sitter.hit - dt * 1.6);
  sitter.flinch = Math.max(0, sitter.flinch - dt * 1.2);
  sitter.talk = Math.max(0, sitter.talk - dt);
  sitter.blink -= dt;
  if (sitter.blink < -0.14) sitter.blink = 1.2 + Math.random() * 3.5;
  const inhale = still ? 0 : Math.sin(sitter.breath) * live;
  const shake_ = still ? 0 : (Math.sin(sitter.breath * 9.1) + Math.sin(sitter.breath * 13.7)) * 0.0022 * now.fear * live;
  const weak = 1 - now.strength;
  const hit = Math.sin(sitter.hit * Math.PI) * (still ? 0.25 : 1);
  const shy = sitter.flinch;
  sitter.chest.rotation.set(
    0.05 + own_.lean * (1 - sitter.dead) + weak * 0.3 + now.trust * 0.06 - shy * 0.2 - now.fear * 0.03 + dead * 0.38,
    own_.turn + hit * 0.24,
    hit * 0.1 + weak * 0.05 + shake_,
  );
  sitter.chest.scale.set(1 + inhale * 0.008, 1 + inhale * 0.01, 1 + inhale * 0.03);
  sitter.chest.position.y = now.fear * 0.008 - dead * 0.03;
  // Fear turns the eyes away; trust brings them back.
  const turn = (1 - now.trust) * (0.16 + 0.16 * now.fear);
  if (Math.random() < dt * (0.5 + now.fear)) sitter.away = (Math.random() - 0.5) * 2;
  const gaze = sitter.away * turn * live;
  now.gaze = near_(now.gaze ?? 0, gaze, 6, dt);
  sitter.neck.rotation.set(
    0.06 + own_.nod - own_.lean * 0.7 + weak * 0.24 + now.fear * 0.14 - now.trust * 0.12 - shy * 0.06 + dead * 0.75 - inhale * 0.012,
    now.gaze - own_.turn * 0.75 + hit * 0.75 + shy * 0.3,
    own_.tip * live + hit * 0.4 + shy * 0.12 + weak * 0.08 + dead * 0.32,
  );
  sitter.head.rotation.x = -weak * 0.05 + shake_ * 4;
  const wide =
    clamp(0.6 + now.fear * 0.62 - weak * 0.45 - shy * 0.9 - hit * 0.9, 0.04, 1.3) * (sitter.blink < 0 ? 0.05 : 1) * (1 - dead * 0.75);
  const { wounds, shut } = injuries(session, PEOPLE[sitter.id], sitter.years);
  const swollen = shut ? 0 : sitter.wounds > 1 ? 0.45 : 1;
  sitter.lids.forEach(([top, low], i) => {
    const o = wide * (i ? swollen : 1);
    top.rotation.x = 0.5 - o * 0.95;
    low.rotation.x = Math.PI + 0.42 + o * 0.12;
    // An eye that is shut from a blow is swollen too.
    for (const lid of [top, low]) lid.scale.set(...(i && shut && !sitter.asks ? [1.4, 1.3, 1.22] : [1, 1, 1]));
  });
  for (const e of sitter.eyes) e.rotation.set(weak * 0.1 + (1 - now.trust) * 0.16 - 0.05, now.gaze * 0.9, 0);
  sitter.brows.forEach((b, i) => {
    const x = i ? 1 : -1;
    b.rotation.z = x * (-0.12 - look.brow[1] - now.fear * 0.42 - hit * 0.3 + (shy + hit) * 0.35) * live;
    b.position.y = 0.033 + look.brow[2] + now.fear * 0.004 * live - (hit + shy) * 0.005;
  });
  const open = clamp(
    (sitter.talk > 0 && !still ? 0.35 + 0.35 * Math.sin(sitter.talk * 17) * Math.sin(sitter.talk * 7.3) : 0) +
      now.fear * 0.12 +
      weak * 0.14 +
      hit * 0.5 +
      dead * 0.2,
    0,
    1,
  );
  sitter.upper.position.y = 0.0012 + open * 0.003;
  sitter.under.position.y = -0.0012 - open * 0.0085;
  sitter.hole.scale.y = 0.05 + open * 0.38;
  sitter.hole.position.y = -open * 0.003;
  sitter.mouth.scale.x = look.mouth[0] * (1 - open * 0.14 + shy * 0.1);
  if (sitter.standing) {
    hangArms(sitter);
    return;
  }
  paintFace(sitter.asks ? 0 : wounds, less);
  // Arms: the shoulder moves with the body, the hand stays on the table, the elbow finds its place between them.
  sitter.group.updateMatrixWorld(true);
  const pull = now.fear * 0.05 + shy * 0.07 + hit * 0.05;
  const room = Math.max(own_.hands, (cup.userData.given ?? 0) * 0.088); // a cup between the hands needs its place
  for (const { side, upperArm, fore, hand, fingers, garter } of sitter.arms) {
    const shoulder = sitter.group.worldToLocal(
      sitter.chest.localToWorld(scratchShoulder.set(side * 0.178 * look.wide, 0.435 * look.tall, 0)).clone(),
    );
    const wrist = scratchWrist
      .set(
        side * (room - now.fear * 0.01) + own_.shift * 0.5 + shake_ * 1.5,
        TOP + 0.024,
        -0.26 + own_.reach + side * own_.skew - pull - dead * 0.02 - weak * 0.03,
      )
      .clone();
    const to = wrist.clone().add(new THREE.Vector3(side * 0.012, 0.012, -0.05));
    const span = to.clone().sub(shoulder);
    const far = Math.min(span.length(), 0.6);
    const mid = shoulder.clone().add(to).multiplyScalar(0.5);
    const out = Math.sqrt(Math.max(0, 0.305 ** 2 - (far / 2) ** 2));
    const elbow = mid.add(new THREE.Vector3(side * 0.75, -0.62, -0.2).normalize().multiplyScalar(out));
    elbow.y = Math.max(elbow.y, to.y - 0.02 + Math.max(0, elbow.z + 0.48) * 0.2);
    between(upperArm, shoulder, elbow, 0.047 * look.strong);
    between(fore, elbow, to, 0.036 * look.strong);
    if (garter) {
      garter.position.copy(shoulder).lerp(elbow, 0.75);
      garter.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), elbow.clone().sub(shoulder).normalize());
    }
    if (sitter.drape && side > 0) {
      sitter.drape.position.copy(elbow).lerp(to, 0.5);
      sitter.drape.position.y += 0.012;
      sitter.drape.quaternion.setFromUnitVectors(UP, to.clone().sub(elbow).normalize());
    }
    hand.position.copy(wrist);
    hand.rotation.set(0.05, -side * (0.25 + now.fear * 0.1), 0);
    fingers.forEach((finger, i) => {
      finger.rotation.x = 0.1 + now.fear * 0.55 * live + (i % 2) * 0.05;
      finger.position.y = -now.fear * 0.008;
    });
  }
  // The bar reaches from one wrist to the other, however far apart they lie.
  const [left, right] = sitter.arms.map(({ hand }) =>
    new THREE.Vector3(0, 0, -0.045).multiply(hand.scale).applyEuler(hand.rotation).add(hand.position),
  );
  const reach = right.clone().sub(left);
  sitter.bar.position.copy(left).add(right).multiplyScalar(0.5);
  sitter.bar.scale.x = Math.max(0.1, reach.length() - 0.05) / 0.2;
  sitter.bar.quaternion.setFromUnitVectors(ALONG, reach.normalize());
}

// Somebody who stands lets the arms hang, or holds them in front to carry something.
function hangArms(sitter) {
  const { L: look, group, chest, holds } = sitter;
  group.updateMatrixWorld(true);
  for (const { side, upperArm, fore, hand, fingers } of sitter.arms) {
    const at = (x, y, z) => new THREE.Vector3(side * x * look.wide, y * look.tall, z);
    const shoulder = group.worldToLocal(chest.localToWorld(new THREE.Vector3(side * 0.178 * look.wide, 0.435 * look.tall, 0)));
    const elbow = holds ? at(0.22, 1.02, 0) : at(0.235, 1.01, -0.03);
    const wrist = holds ? at(0.09, 1.04, 0.24) : at(0.235, 0.78, 0.04);
    between(upperArm, shoulder, elbow, 0.047 * look.strong);
    between(fore, elbow, wrist, 0.036 * look.strong);
    hand.position.copy(wrist);
    hand.rotation.set(holds ? 0 : 1.45, holds ? -side * 0.6 : 0, 0);
    for (const finger of fingers) finger.rotation.x = 0.2;
  }
}
