// Alice & Cheshire (Pair). Plays as Pair Tsum, plus the Cheshire faces.
//
// One button split on the diagonal: Cheshire bottom-right (gameSkill1), Alice
// top-left (gameSkill2), each fired when ready as Pair Tsum does. While
// Cheshire's skill lasts, chains make a Cheshire face (a violet disc with a
// grin) that a tap clears like a Bomb. Each scan inside her window taps every
// face it sees (`watchScan`), and one more look goes before each activation
// (`beforeActivate`): an activation's cut-in took the face with it in the
// recording.
//
// The window is read off the screen: while it is open the game's background
// is a violet forest (`game_skill_eff_alicepr_bg_01`), seen either side of
// the timer. Faces are looked for only then.
//
// The fuller version (Alice held for Cheshire's window, each half's gauge read
// off its colour) is on the local branch `alice-cheshire-pickhalves`.

// ---- Tuning data ----------------------------------------------------------

// Background left and right of the timer, in the 1080x1920 layout. All six
// read violet for the whole of each window in the 2026-11-30 JP recording and
// none outside one (normal, fever, cut-ins); on a device that letterboxes the
// background (black above y ~175) they still sit inside the game. Alice's
// clears can cover one side, so half of them is enough.
var AliceCheshireCurtain = {
  points: [{x: 56, y: 248}, {x: 56, y: 296}, {x: 56, y: 352},
    {x: 336, y: 272}, {x: 352, y: 256}, {x: 360, y: 280}] as Point[],
  minLit: 3,
  /** One-frame gaps (a cut-in flash) do not close the window. */
  closeAfterMs: 1500,
};

// The face in the 200px play square (`Config.screenResize`), measured on the
// 2026-11-30 JP recording: a vivid violet disc ~46 px across, 60-124 grid hits
// at step 4, 11-14 cells square, at least 45% filled. Cut-in rays reach 65
// hits but are long and thin (7x20), which the aspect test drops.
var AliceCheshireFace = {
  gridStep: 4,
  minHits: 50,
  /** A component this wide or tall (cells) is a cut-in or a burst, not a face. */
  maxSpan: 22,
  minFill: 0.4,
  maxAspect: 1.6,
  /** A face tapped at about this spot this recently is its own blast still showing. */
  retapMs: 700,
  sameSpot: 12,
  /** After a pre-activation face tap, so its clear starts before the cut-in. */
  settleMs: 200,
};

// ---- State ----------------------------------------------------------------

var gAliceCheshire = {
  /** `ts.roundUid` this state belongs to; a new round starts it over. */
  round: '',
  /** When the window was last read open; 0 not this window. */
  curtainAt: 0,
  /** The window as last logged, so each change is logged once. */
  logged: false,
  /** The last face tap. */
  face: {x: 0, y: 0, at: 0},
};

function aliceCheshireState(ts: Tsum): typeof gAliceCheshire {
  const s = gAliceCheshire;
  if (s.round !== ts.roundUid) {
    s.round = ts.roundUid;
    s.curtainAt = 0;
    s.logged = false;
    s.face = {x: 0, y: 0, at: 0};
  }
  return s;
}

// ---- Window read ----------------------------------------------------------

/** The forest's violet: blue well over green and red; dark navy (8,11,128) counts. */
function aliceCheshireCurtainColor(c: Color): boolean {
  return c.b >= 90 && c.b - c.g >= 45 && c.b >= c.r + 20 && c.r >= c.g - 15;
}

/** Whether the background is the forest now, off one native crop round the timer. */
function aliceCheshireCurtainSeen(ts: Tsum): boolean {
  const pts = AliceCheshireCurtain.points;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const topLeft = ts.toRealXY(minX, minY);
  const bottomRight = ts.toRealXY(maxX, maxY);
  const x = Math.max(0, topLeft.x);
  const y = Math.max(0, topLeft.y);
  const img = getScreenshotModify(x, y, Math.max(1, bottomRight.x - x + 1),
    Math.max(1, bottomRight.y - y + 1), 0, 0, 100);
  try {
    const local = pts.map((p) => {
      const r = ts.toRealXY(p.x, p.y);
      return {x: r.x - x, y: r.y - y};
    });
    let lit = 0;
    for (const c of getImageColors(img, local)) {
      if (aliceCheshireCurtainColor(c)) { lit++; }
    }
    return lit >= AliceCheshireCurtain.minLit;
  } finally {
    releaseImage(img);
  }
}

/** Read the window now and remember it. True while it is open. */
function aliceCheshireLook(ts: Tsum, s: typeof gAliceCheshire): boolean {
  const now = Date.now();
  if (aliceCheshireCurtainSeen(ts)) { s.curtainAt = now; }
  const open = s.curtainAt > 0 && now - s.curtainAt < AliceCheshireCurtain.closeAfterMs;
  if (open !== s.logged) {
    s.logged = open;
    logInfo(Log.Skill.AliceCheshireWindow, { open: open });
  }
  return open;
}

// ---- Face read ------------------------------------------------------------

/** The face's violet: blue high, green low, red between (pink tsums have red over blue). */
function aliceCheshireViolet(c: Color): boolean {
  return c.b >= 190 && c.g <= 80 && c.b - c.g >= 140 && c.r >= 70 && c.r <= 200;
}

/** Face centres on a play-square frame, in its px. One colour read on a grid. */
function aliceCheshireFindFaces(img: NativeImage): Point[] {
  const cfg = AliceCheshireFace;
  const size = getImageSize(img);
  const step = cfg.gridStep;
  const cols = Math.floor(size.width / step);
  const rows = Math.floor(size.height / step);
  const pts: Point[] = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      pts.push({x: gx * step + (step >> 1), y: gy * step + (step >> 1)});
    }
  }
  const colors = getImageColors(img, pts);
  const hit = new Uint8Array(cols * rows);
  for (let i = 0; i < hit.length; i++) { hit[i] = aliceCheshireViolet(colors[i]) ? 1 : 0; }
  // 8-connected components; `hit` doubles as the seen mark (set to 2).
  const faces: Point[] = [];
  const stack: number[] = [];
  for (let start = 0; start < hit.length; start++) {
    if (hit[start] !== 1) { continue; }
    hit[start] = 2;
    stack.push(start);
    let n = 0, sx = 0, sy = 0;
    let minX = cols, maxX = 0, minY = rows, maxY = 0;
    while (stack.length > 0) {
      const k = stack.pop()!;  // guarded by the loop condition
      const x = k % cols, y = (k - x) / cols;
      n++; sx += x; sy += y;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= cols || Y >= rows) { continue; }
          const j = Y * cols + X;
          if (hit[j] === 1) { hit[j] = 2; stack.push(j); }
        }
      }
    }
    const w = maxX - minX + 1, h = maxY - minY + 1;
    if (n >= cfg.minHits && w < cfg.maxSpan && h < cfg.maxSpan && n >= cfg.minFill * w * h
        && Math.max(w, h) <= cfg.maxAspect * Math.min(w, h)) {
      faces.push({x: (sx / n) * step + step / 2, y: (sy / n) * step + step / 2});
    }
  }
  return faces;
}

/** Tap every face on `img` (a play-square frame), less one just tapped. How many. */
function aliceCheshireTapFaces(ts: Tsum, s: typeof gAliceCheshire, img: NativeImage, from: string): number {
  if (!ts.mayTouchBoard()) { return 0; }
  const cfg = AliceCheshireFace;
  const now = Date.now();
  let tapped = 0;
  for (const f of aliceCheshireFindFaces(img)) {
    const dx = f.x - s.face.x, dy = f.y - s.face.y;
    if (now - s.face.at < cfg.retapMs && dx * dx + dy * dy <= cfg.sameSpot * cfg.sameSpot) {
      continue;
    }
    tapGameBubble(ts, {x: f.x, y: f.y, r: 0});
    s.face = {x: f.x, y: f.y, at: now};
    tapped++;
    logInfo(Log.Skill.AliceCheshireFace, { x: Math.round(f.x), y: Math.round(f.y), from: from });
  }
  return tapped;
}

// ---- Handler --------------------------------------------------------------

registerSkill({
  types: [SkillType.AliceCheshire],
  usesSecondButton: true,
  // Reads the window every scan; inside it, taps the faces off the scan's frame.
  watchScan: function(ts, img) {
    const s = aliceCheshireState(ts);
    if (!aliceCheshireLook(ts, s)) { return false; }
    return aliceCheshireTapFaces(ts, s, img, 'scan') > 0;
  },
  // A face seen between the last scan and this activation goes before its cut-in.
  beforeActivate: function(ts) {
    const s = aliceCheshireState(ts);
    if (!aliceCheshireLook(ts, s)) { return; }
    const img = ts.playScreenshotSquare();
    let tapped = 0;
    try {
      tapped = aliceCheshireTapFaces(ts, s, img, 'activate');
    } finally {
      releaseImage(img);
    }
    if (tapped > 0) {
      ts.sleep(AliceCheshireFace.settleMs);
    }
  },
  afterActivate: function(ts) {
    skillRandomizeAndWait(ts);
  }
});
