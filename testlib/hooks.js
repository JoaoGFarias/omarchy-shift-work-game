window.T = {
  face: () => {
    const [a, b] = [0.14, -0.14].map(y => man.head.localToWorld(new THREE.Vector3(0, y, 0)).project(camera));
    return { x: ((a.x + 1) / 2) * innerWidth, top: ((1 - a.y) / 2) * innerHeight, bottom: ((1 - b.y) / 2) * innerHeight };
  },
  tick(n) {
    for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120);
  },
  get tale() {
    return tale;
  },
  get state() {
    return state;
  },
  get card() {
    return shownCard;
  },
  get busy() {
    return busyFor > 0;
  },
  get closing() {
    return closingNow();
  },
  // The story ends like this: its last picture, held at the end of its way.
  close(chapter, end, hold = true, past) {
    endClosing();
    tale = {
      ...newTale(5, 'base'),
      ...tale,
      chapter,
      end,
      phase: 'end',
      ...(chapter === 'transcript' && { trial: { counts: [], said: [] }, past: past ?? { files: [], ends: [] } }),
    };
    warned = true;
    beginClosing();
    if (hold) closing.t = 99;
    paint();
  },
  // What the camera sees, as a small picture: 32 by 18 points.
  picture() {
    renderer.render(scene, camera);
    const ink = Object.assign(document.createElement('canvas'), { width: 32, height: 18 }).getContext('2d');
    ink.drawImage(renderer.domElement, 0, 0, 32, 18);
    return [...ink.getImageData(0, 0, 32, 18).data];
  },
  view: () => ({ eye: camera.position.toArray(), door: doorLeaf.rotation.y, others: !!closing }),
  // Everybody side by side on chairs, for a picture to compare them: rows of names.
  sheet(rows, { years = 0, wounds = 0, standing = false, far = 7.2, apart = 0.72 } = {}) {
    renderer.setAnimationLoop(null);
    for (const o of scene.children) if (!o.isLight) o.visible = false;
    for (const e of document.body.children) if (e.tagName !== 'CANVAS') e.style.display = 'none';
    lamp.parent.visible = true;
    hangs.position.set(0, 4.2, 1.5);
    lamp.intensity = 34;
    lamp.angle = 1.2;
    back.position.set(1.5, 3, 5);
    back.intensity = 14;
    const pose = { fear: 30, trust: 40, strength: 85, blows: wounds, harl: false, died: false };
    rows.forEach((names, row) =>
      names.forEach((id, i) => {
        const p = makePerson(id, { years, standing });
        p.group.position.set((i - (names.length - 1) / 2) * apart, -row * 1.45, 0);
        scene.add(p.group);
        for (let n = 0; n < 40; n++) livePrisoner(1 / 30, pose, false, p);
      }),
    );
    camera.clearViewOffset();
    camera.fov = 24;
    camera.updateProjectionMatrix();
    camera.position.set(0, 1 - (rows.length - 1) * 0.72, far);
    camera.lookAt(0, 0.95 - (rows.length - 1) * 0.72, -0.8);
    renderer.render(scene, camera);
    renderer.render(scene, camera);
  },
  seatOf: (...all) => seat(...all),
  look: LOOKS,
  go,
  show,
  end: () => show('over'),
  calm,
  moves: () => moves(tale),
  name: NAME,
  words: WORDS[LANG],
  set tale(t) {
    tale = t;
    warned = true;
    if (t.phase === 'chair') seat(askerOf(t), true);
    else if (t.session) {
      seat(caseOf(t).who);
      man.group.visible = true;
    }
    paint();
  },
  newTale,
  move,
  movesOf: moves,
  record,
  reset(seed, chapter, past) {
    if (seed === undefined) return reset();
    tale = newTale(seed, chapter, past);
    warned = true;
    paint();
  },
};
