// ---- The prisoner: a jointed figure whose body says how things stand. Limbs are laid between points, so hands stay where they lie. ----
const LOOKS = {
  ilen: { skin: '#c99a7c', hair: '#3a2a20', style: 'short', cloth: '#3f566b', collar: '#d9d2c2', wide: 0.96, brow: '#33241b', age: 0 },
  oda: { skin: '#d9ae92', hair: '#5b5855', style: 'bun', cloth: '#5c4a55', collar: '#8a7a80', wide: 1.05, brow: '#6d665f', age: 1 },
  casp: { skin: '#8d5f43', hair: '#17120f', style: 'crop', cloth: '#6a5b3c', collar: '#b8ab8a', wide: 1, brow: '#17120f', age: 0 },
  sela: { skin: '#a87552', hair: '#2a1d18', style: 'long', cloth: '#87908f', collar: '#6f8c8c', wide: 0.95, brow: '#241914', age: 0.5 },
  pell: { skin: '#d8b49c', hair: '#8f8b84', style: 'crop', cloth: '#3a3d45', collar: '#e4e0d6', wide: 1.04, brow: '#8a857c', age: 1 },
  harl: { skin: '#c48f72', hair: '#4a3022', style: 'crop', cloth: '#4b5148', collar: '#5f665a', wide: 1.16, brow: '#3b271c', age: 0.7 },
  bram: { skin: '#b57f5c', hair: '#2b1c12', style: 'short', cloth: '#75684f', collar: '#c9bfa6', wide: 1.08, brow: '#2b1c12', age: 0.3 },
  teya: { skin: '#e0b99f', hair: '#7a5236', style: 'bun', cloth: '#5a6b74', collar: '#cfd4d2', wide: 0.98, brow: '#6a4a33', age: 0.9 },
  nell: { skin: '#c08a68', hair: '#1f1713', style: 'long', cloth: '#4d5a3f', collar: '#a59a7c', wide: 1.02, brow: '#1f1713', age: 0.3 },
  anselm: { skin: '#dcb8a2', hair: '#6d6a66', style: 'crop', cloth: '#4a4552', collar: '#ecebe6', wide: 0.92, brow: '#5f5b56', age: 0.9 },
  jory: { skin: '#d3a88c', hair: '#6b4a2c', style: 'short', cloth: '#6b3f3a', collar: '#d8c9a8', wide: 1.02, brow: '#5a3d25', age: 0.6 },
  wyn: { skin: '#9a6a4c', hair: '#241a16', style: 'bun', cloth: '#3e4a5e', collar: '#e2ddd0', wide: 0.93, brow: '#241a16', age: 0 },
  dov: { skin: '#b98565', hair: '#3b2f28', style: 'crop', cloth: '#6b4f36', collar: '#a08c6c', wide: 1.2, brow: '#33281f', age: 0.6 },
  ines: { skin: '#a46d4d', hair: '#201613', style: 'bun', cloth: '#5d4a63', collar: '#dcd3e0', wide: 0.94, brow: '#201613', age: 0.3 },
  matti: { skin: '#d6a98c', hair: '#c9c6bf', style: 'short', cloth: '#3c4f58', collar: '#9fa9a8', wide: 0.98, brow: '#b0aca4', age: 1 },
  tam: { skin: '#c59475', hair: '#6e3b22', style: 'short', cloth: '#4d5d49', collar: '#e6e1d2', wide: 0.92, brow: '#5a301c', age: 0 },
  stranger: { skin: '#cfa58b', hair: '#3a3430', style: 'short', cloth: '#2f3238', collar: '#dedbd2', wide: 1, brow: '#322c28', age: 0.4 },
};

const gauss = (x, y, a, b, w, h = w) => Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2);
function headShape(scale, cut) {
  const ball = new THREE.SphereGeometry(1, 128, 88);
  const points = ball.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i);
    let { x, y, z } = v;
    const f = Math.max(0, z);
    const jaw = y < -0.1 ? 1 - 0.3 * Math.min(1, (-0.1 - y) / 0.8) : 1;
    x *= jaw * (1 - 0.07 * Math.max(0, y - 0.4));
    if (y < 0) z *= 1 - 0.1 * -y * (z < 0 ? 2.5 : 0.4);
    let out =
      0.2 * gauss(x, y, 0, -0.1, 0.1, 0.17) +
      0.07 * gauss(x, y, 0, 0.12, 0.09, 0.2) +
      0.045 * (gauss(x, y, -0.3, 0.27, 0.26, 0.08) + gauss(x, y, 0.3, 0.27, 0.26, 0.08)) -
      0.13 * (gauss(x, y, -0.37, 0.09, 0.19, 0.12) + gauss(x, y, 0.37, 0.09, 0.19, 0.12)) +
      0.05 * (gauss(x, y, -0.5, -0.16, 0.2) + gauss(x, y, 0.5, -0.16, 0.2)) +
      0.09 * gauss(x, y, 0, -0.78, 0.25, 0.16) +
      0.05 * gauss(x, y, 0, -0.47, 0.22, 0.1) -
      0.03 * gauss(x, y, 0, -0.62, 0.25, 0.05);
    if (f > 0) z += out * Math.min(1, f * 1.6);
    if (cut) {
      x *= cut;
      y = y * cut + 0.02;
      z *= cut;
    }
    points.setXYZ(i, x * 0.079 * scale, y * 0.112, z * 0.093);
  }
  ball.computeVertexNormals();
  return ball;
}

const LIMB = new THREE.CapsuleGeometry(1, 1, 8, 20);
const UP = new THREE.Vector3(0, 1, 0);
const between = (m, a, b, r) => {
  const d = b.clone().sub(a);
  const n = d.length();
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(r, n / 3 + r * 0.6, r);
};

let man = null;
// In the last chapter someone else sits there and asks: no handcuffs, and the lamp keeps the face dark. In the court nobody
// across from you wears them either (free).
function seat(id, asks = false, free = asks) {
  if (man?.id === id && man.asks === asks && man.free === free) return;
  if (man) scene.remove(man.group);
  const appearance = LOOKS[id];
  const tone = blend_(appearance.skin, PALETTE.foreground, 0.06);
  const skin = matt(tone, 0.6);
  const cloth = matt(blend_(appearance.cloth, PALETTE.background, 0.12), 0.95);
  const collar = matt(blend_(appearance.collar, appearance.cloth, 0.45), 0.9);
  const hair = matt(appearance.hair, 0.85, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const wood = matt(ROOMS[dressed].wood, 0.7);
  const group = new THREE.Group();
  scene.add(group);
  const chair = new THREE.Group();
  block(chair, wood, 0, 0.44, -0.86, 0.46, 0.04, 0.44);
  for (const x of [-0.2, 0.2]) {
    block(chair, wood, x, 0.7, -1.09, 0.04, 1.0, 0.04);
    block(chair, wood, x, 0.22, -0.68, 0.04, 0.44, 0.04);
  }
  for (const y of [0.78, 0.98, 1.14]) block(chair, wood, 0, y, -1.09, 0.4, 0.06, 0.025);
  group.add(chair);
  const hips = new THREE.Group();
  hips.position.set(0, 0.5, -0.84);
  group.add(hips);
  const trunk = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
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
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      40,
    ),
    cloth,
  );
  trunk.scale.set(1.08 * appearance.wide, 1, 0.68);
  trunk.castShadow = trunk.receiveShadow = true;
  const chest = new THREE.Group();
  chest.add(trunk);
  hips.add(chest);
  for (const x of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.056, 24, 18), cloth);
    s.position.set(x * 0.168 * appearance.wide, 0.438, 0);
    s.castShadow = true;
    chest.add(s);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 12, 32).rotateX(Math.PI / 2), collar);
  band.position.set(0, 0.548, 0.006);
  band.scale.set(1, 1.2, 0.95);
  chest.add(band);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 8), collar);
    b.scale.z = 0.4;
    b.position.set(0, 0.45 - i * 0.085, [0.12, 0.12, 0.109, 0.104][i] + 0.002);
    chest.add(b);
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.53, 0.0);
  chest.add(neck);
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.05, 0.13, 24), skin);
  throat.position.y = 0.045;
  throat.castShadow = true;
  neck.add(throat);
  const head = new THREE.Group();
  head.position.set(0, 0.192, 0.018);
  head.scale.setScalar(1.13);
  neck.add(head);
  const faceGeo = headShape(appearance.wide);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  faceGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(faceGeo.attributes.position.count * 3), 3));
  face.castShadow = face.receiveShadow = true;
  head.add(face);
  for (const x of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 18, 14), skin);
    ear.scale.set(0.42, 1.2, 0.8);
    ear.position.set(x * 0.079 * appearance.wide, 0.0, -0.004);
    ear.rotation.y = x * 0.35;
    head.add(ear);
  }
  // Hair is the head's own shape, a little larger, with the face cut out of it.
  // Below the hair line it sinks under the skin, so the edge is a clean one.
  const thick = appearance.style === 'crop' ? 1.045 : 1.1;
  const cap = headShape(appearance.wide * 1.02, thick);
  const sunk = 0.88 / thick;
  const cp = cap.attributes.position;
  const low = { short: -0.02, crop: 0.005, bun: -0.045, long: -0.1 }[appearance.style];
  const soft = THREE.MathUtils.smoothstep;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    const front = 0.066 + (appearance.style === 'short' ? 0.004 * Math.sin(x * 90 + 1) : 0) - Math.max(0, Math.abs(x) - 0.046) * 2.2;
    const line = THREE.MathUtils.lerp(low, front, soft(z, -0.028, 0.03));
    const k = sunk + (1 - sunk) * soft(y, line - 0.007, line + 0.006);
    cp.setXYZ(i, x * k, y * k, z * k);
  }
  cap.computeVertexNormals();
  const hairs = new THREE.Mesh(cap, hair);
  hairs.castShadow = true;
  head.add(hairs);
  if (appearance.style === 'bun') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 18), hair);
    b.position.set(0, 0.075, -0.1);
    b.castShadow = true;
    head.add(b);
  }
  if (appearance.style === 'long')
    for (const x of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.12, 8, 18), hair);
      b.position.set(x * 0.072, -0.055, -0.04);
      b.rotation.z = x * 0.08;
      b.scale.set(0.8, 1, 1.5);
      b.castShadow = true;
      head.add(b);
    }
  const eyes = [];
  const lids = [];
  const brows = [];
  const white = matt('#e2dcd3', 0.25);
  const iris = matt(appearance.age ? '#4d6470' : '#3a2718', 0.2);
  const pupil = new THREE.MeshBasicMaterial({ color: '#080606' });
  for (const x of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(x * 0.0295, 0.0085, 0.0712);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0128, 24, 18), white);
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 20), iris);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.003, 16), pupil);
    ring.position.z = 0.0127;
    dot.position.z = 0.013;
    const look = new THREE.Group();
    look.add(ball, ring, dot);
    eye.add(look);
    eyes.push(look);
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
    const bow = new THREE.CatmullRomCurve3(
      [
        [-0.017, -0.001, -0.004],
        [-0.006, 0.003, 0.002],
        [0.006, 0.003, 0.002],
        [0.017, -0.002, -0.006],
      ].map(a => new THREE.Vector3(...a)),
    );
    const brow = new THREE.Mesh(new THREE.TubeGeometry(bow, 16, 0.0028, 8), matt(appearance.brow, 0.9));
    brow.position.set(x * 0.031, 0.033, 0.0905);
    brow.rotation.y = x * 0.35;
    brow.scale.z = 0.7;
    head.add(brow);
    brows.push(brow);
  }
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.0515, 0.0875);
  const lip = matt(blend_(tone, '#5a1f22', 0.55), 0.5);
  const bend = y =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [-0.021, -0.0022, -0.0075],
          [-0.009, y, 0.0005],
          [0, y * 0.7, 0.0015],
          [0.009, y, 0.0005],
          [0.021, -0.0022, -0.0075],
        ].map(a => new THREE.Vector3(...a)),
      ),
      24,
      0.0031,
      8,
    );
  const upper = new THREE.Mesh(bend(0.0016), lip);
  const under = new THREE.Mesh(bend(-0.0022), lip);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 24, 16), new THREE.MeshBasicMaterial({ color: '#1c0708' }));
  hole.scale.set(1, 0.1, 0.18);
  hole.position.z = -0.003;
  mouth.add(upper, under, hole);
  head.add(mouth);
  const arms = [-1, 1].map(side => {
    const upperArm = new THREE.Mesh(LIMB, cloth);
    const fore = new THREE.Mesh(LIMB, cloth);
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 18), skin);
    palm.scale.set(0.85, 0.42, 1.05);
    hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.05, 6, 12).rotateX(Math.PI / 2), skin);
      f.position.set((i - 1.5) * 0.0172, 0, 0.055 - Math.abs(i - 1.3) * 0.004);
      f.castShadow = true;
      hand.add(f);
      fingers.push(f);
    }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.034, 6, 12).rotateX(Math.PI / 2), skin);
    th.position.set(-side * 0.036, 0, 0.022);
    th.rotation.y = -side * 0.6;
    hand.add(th);
    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0055, 10, 28), matt('#8d939c', 0.3, { metalness: 0.7 }));
    iron.position.z = -0.045;
    hand.add(iron);
    for (const m of [upperArm, fore, palm]) m.castShadow = m.receiveShadow = true;
    group.add(upperArm, fore, hand);
    return { side, upperArm, fore, hand, fingers };
  });
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.2, 10).rotateZ(Math.PI / 2),
    matt('#8d939c', 0.3, { metalness: 0.7 }),
  );
  group.add(bar);
  for (const x of [-1, 1]) {
    const thigh = new THREE.Mesh(LIMB, matt('#2c2e34', 0.95));
    const shin = new THREE.Mesh(LIMB, thigh.material);
    between(thigh, new THREE.Vector3(x * 0.09, 0.5, -0.82), new THREE.Vector3(x * 0.13, 0.5, -0.42), 0.075);
    between(shin, new THREE.Vector3(x * 0.13, 0.48, -0.42), new THREE.Vector3(x * 0.13, 0.06, -0.46), 0.055);
    thigh.castShadow = shin.castShadow = true;
    group.add(thigh, shin);
  }
  man = {
    id,
    asks,
    free,
    group,
    chest,
    neck,
    head,
    face,
    eyes,
    lids,
    brows,
    mouth,
    upper,
    under,
    hole,
    arms,
    bar,
    tone,
    skin,
    L: appearance,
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
  paintFace(0, false);
  if (free)
    group.traverse(o => {
      if (o.material?.metalness > 0.3) o.visible = false;
    });
  if (!asks) return;
  const dark = new THREE.MeshBasicMaterial({ color: '#101014' });
  const lit = new Set(
    arms.flatMap(a => {
      const all = [];
      a.hand.traverse(o => all.push(o));
      return all;
    }),
  );
  group.traverse(o => {
    if (o.isMesh && !lit.has(o) && !chair.children.includes(o)) o.material = dark;
  });
  for (const o of [...eyes, ...brows, mouth]) o.visible = false;
}

// Skin, with bruises and blood that stay for as long as the session does.
function paintFace(wounds, less) {
  const key = less ? 0 : wounds;
  if (man.wounds === key) return;
  man.wounds = key;
  const { face, L: appearance, tone } = man;
  const points = face.geometry.attributes.position;
  const colours = face.geometry.attributes.color;
  const colour = new THREE.Color();
  const bruising = key && Math.min(1, 0.55 + key * 0.15);
  const bruise = blend_(tone, '#3d1240', 0.85);
  const blood = col('#8a0d10');
  const deep = blend_(tone, '#6b2f22', 0.45);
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
    if (appearance.age)
      for (const at of [-1, 1])
        colour.lerp(
          deep,
          front *
            0.5 *
            appearance.age *
            (gauss(x - at * 0.02 + (y + 0.3) * at * 0.5, y, at * 0.33, -0.34, 0.035, 0.18) +
              0.6 * gauss(x, y, at * 0.36, -0.06, 0.18, 0.022) +
              0.4 * gauss(x, y, 0, 0.5, 0.35, 0.018)),
        );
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
  for (const lid of man.lids[1]) lid.material.color.copy(blend_(tone, '#6b2f22', 0.22)).lerp(bruise, bruising * 0.7);
}

const scratchShoulder = new THREE.Vector3();
const scratchWrist = new THREE.Vector3();
function livePrisoner(dt, session, less) {
  const sitter = man;
  const now = sitter.now;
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
    0.05 + weak * 0.3 + now.trust * 0.06 - shy * 0.2 - now.fear * 0.03 + dead * 0.38,
    hit * 0.24,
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
    0.06 + weak * 0.24 + now.fear * 0.14 - now.trust * 0.12 - shy * 0.06 + dead * 0.75 - inhale * 0.012,
    now.gaze + hit * 0.75 + shy * 0.3,
    hit * 0.4 + shy * 0.12 + weak * 0.08 + dead * 0.32,
  );
  sitter.head.rotation.x = -weak * 0.05 + shake_ * 4;
  const wide =
    clamp(0.6 + now.fear * 0.62 - weak * 0.45 - shy * 0.9 - hit * 0.9, 0.04, 1.3) * (sitter.blink < 0 ? 0.05 : 1) * (1 - dead * 0.75);
  const swollen = sitter.wounds > 1 ? 0.45 : 1;
  sitter.lids.forEach(([top, low], i) => {
    const o = wide * (i ? swollen : 1);
    top.rotation.x = 0.5 - o * 0.95;
    low.rotation.x = Math.PI + 0.42 + o * 0.12;
  });
  for (const e of sitter.eyes) e.rotation.set(weak * 0.1 + (1 - now.trust) * 0.16 - 0.05, now.gaze * 0.9, 0);
  sitter.brows.forEach((b, i) => {
    const x = i ? 1 : -1;
    b.rotation.z = x * (-0.12 - now.fear * 0.42 - hit * 0.3 + (shy + hit) * 0.35) * live;
    b.position.y = 0.033 + now.fear * 0.004 * live - (hit + shy) * 0.005;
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
  sitter.mouth.scale.x = 1 - open * 0.14 + shy * 0.1;
  paintFace(sitter.asks ? 0 : session.blows + (session.harl ? 2 : 0) + (PEOPLE[sitter.id].hurt ? 1 : 0), less);
  // Arms: the shoulder moves with the body, the hand stays on the table, the elbow finds its place between them.
  sitter.group.updateMatrixWorld(true);
  const pull = now.fear * 0.05 + shy * 0.07 + hit * 0.05;
  for (const { side, upperArm, fore, hand, fingers } of sitter.arms) {
    const shoulder = sitter.chest.localToWorld(scratchShoulder.set(side * 0.178 * sitter.L.wide, 0.435, 0)).clone();
    const wrist = scratchWrist
      .set(side * (0.095 - now.fear * 0.012) + shake_ * 1.5, TOP + 0.024, -0.26 - pull - dead * 0.02 - weak * 0.03)
      .clone();
    const to = wrist.clone().add(new THREE.Vector3(side * 0.012, 0.012, -0.05));
    const span = to.clone().sub(shoulder);
    const far = Math.min(span.length(), 0.6);
    const mid = shoulder.clone().add(to).multiplyScalar(0.5);
    const out = Math.sqrt(Math.max(0, 0.305 ** 2 - (far / 2) ** 2));
    const elbow = mid.add(new THREE.Vector3(side * 0.75, -0.62, -0.2).normalize().multiplyScalar(out));
    elbow.y = Math.max(elbow.y, to.y - 0.02 + Math.max(0, elbow.z + 0.48) * 0.2);
    between(upperArm, shoulder, elbow, 0.047);
    between(fore, elbow, to, 0.036);
    hand.position.copy(wrist);
    hand.rotation.set(0.05, -side * (0.25 + now.fear * 0.1), 0);
    fingers.forEach((finger, i) => {
      finger.rotation.x = 0.1 + now.fear * 0.55 * live + (i % 2) * 0.05;
      finger.position.y = -now.fear * 0.008;
    });
  }
  sitter.bar.position.copy(sitter.arms[0].hand.position).add(sitter.arms[1].hand.position).multiplyScalar(0.5);
  sitter.bar.position.z -= 0.045;
  sitter.bar.scale.x = 0.7;
}
