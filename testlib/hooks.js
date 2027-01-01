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
