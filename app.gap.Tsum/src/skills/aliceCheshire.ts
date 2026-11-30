// Alice & Cheshire (Pair). A pair tsum whose two halves combine.
//
// One button split on the diagonal: Cheshire bottom-right (gameSkill1), Alice
// top-left (gameSkill2).
//   - Cheshire: the Cheshire tsums vanish for a while (8-14 s by level).
//   - Alice: the Alices on the board grow big. Used *during* Cheshire's skill
//     she alternates a centre clear that drops big Alices with a vertical-line
//     clear that drops small ones (cleared along with any chain).
//   - While Cheshire's skill lasts, chains make a Cheshire face (a violet disc
//     with a grin) that a tap clears like a Bomb, and its clear stacks up.
//
// So, on top of Pair Tsum (`pickHalves`):
//   - Cheshire fires whenever full. Her gauge refills in ~7.5 s in fever, and
//     a refire inside the window kept it going in the 2026-11-30 recording.
//   - Alice is held until Cheshire's window is open (Cheshire's cut-in over,
//     `aliceMinLeftMs` left), then fires inside it. Both full: Cheshire first,
//     Alice on the play loop's next `useSkill`. A hold past `aliceHoldMaxMs`
//     fires her alone, so a misread Cheshire gauge cannot hold her all round.
//   - The face is left to stack: the Bubble Strategy may not pop it
//     (`watchBubbles`). It is tapped late in the window (`watchScan`) and right
//     before any activation (`beforeActivate`): the recording lost every face
//     to the next activation's cut-in.
//
// The window is a clock off the Cheshire tap, since nothing on screen marks it.
// The game's clock stops for cut-ins, so each Alice cut-in inside it moves
// its end on; faces are still tapped for `faceTrailMs` past that end.

// ---- Tuning data ----------------------------------------------------------

var AliceCheshireConfig = {
  /**
   * Cheshire's window by skill level, seconds. Only SL1 (8) and SL6 (14) are
   * known (the JP skill text); the steps between are a guess, kept low so the
   * late tap comes early rather than after the window.
   */
  cheshireSec: [8, 9, 10, 11, 12, 14],
  /** Cheshire's cut-in, tap to board back (~1 s in the recording). */
  cheshireCutInMs: 1200,
  /** Alice's cut-in, added to the window when she fires inside it. */
  aliceCutInMs: 1500,
  /** Alice fires inside the window only with at least this much of it left. */
  aliceMinLeftMs: 1500,
  /** Alice held full this long with no window fires her alone. */
  aliceHoldMaxMs: 20000,
  /** The late tap starts this long before the window's end... */
  faceLeadMs: 1500,
  /** ...and goes on this long past it, for a window longer than the clock. */
  faceTrailMs: 2500,
  /** Least gap between late taps: an exploding face stays violet a moment. */
  faceRetapMs: 700,
  /** After a pre-activation face tap, so its clear starts before the cut-in. */
  faceSettleMs: 200,
};

// The face in the 200px play square (`Config.screenResize`), measured on the
// 2026-11-30 JP recording: a vivid violet disc ~46px across, 61-124 grid hits
// at step 4 (fading at the window's end: 37). Nothing else on those boards
// passed 31, the fever's purple curtain included (it is less saturated).
var AliceCheshireFace = {
  gridStep: 4,
  minHits: 34,
  /** A component wider or taller than this (cells) is a cut-in or a burst, not a face. */
  maxSpan: 22,
  /** Bubble-pass circles: points at this share of the radius off the centre. */
  bubbleProbe: 0.4,
  bubbleMinViolet: 3,
};

// ---- State ----------------------------------------------------------------

var gAliceCheshire = {
  /** `ts.roundUid` this state belongs to; a new round starts it over. */
  round: '',
  /** When Cheshire was last tapped; 0 none this round. */
  cheshireAt: 0,
  /** When her window is expected to close (epoch ms); 0 none. */
  windowEnd: 0,
  /** When Alice was first read full and not fired; 0 not held. */
  aliceHeldSince: 0,
  /** The half `pickHalves` last chose, for `afterActivate`. */
  firing: '' as '' | 'cheshire' | 'alice',
  /** The last late face tap. */
  faceTapAt: 0,
};

function aliceCheshireState(ts: Tsum): typeof gAliceCheshire {
  const s = gAliceCheshire;
  if (s.round !== ts.roundUid) {
    s.round = ts.roundUid;
    s.cheshireAt = 0;
    s.windowEnd = 0;
    s.aliceHeldSince = 0;
    s.firing = '';
    s.faceTapAt = 0;
  }
  return s;
}

/** Cheshire's window in ms at this skill level. */
function aliceCheshireWindowMs(level: number): number {
  const table = AliceCheshireConfig.cheshireSec;
  const i = Math.max(1, Math.min(table.length, Math.round(level || 1))) - 1;
  return table[i] * 1000;
}

/** A face may be on the board: the window is open or just past its clock. */
function aliceCheshireFaceTime(s: typeof gAliceCheshire, now: number): boolean {
  return s.windowEnd > 0 && now <= s.windowEnd + AliceCheshireConfig.faceTrailMs;
}

/** The late phase: tap the face before the window closes. */
function aliceCheshireLate(s: typeof gAliceCheshire, now: number): boolean {
  return aliceCheshireFaceTime(s, now)
    && now >= s.windowEnd - AliceCheshireConfig.faceLeadMs;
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
    if (n >= cfg.minHits && maxX - minX < cfg.maxSpan && maxY - minY < cfg.maxSpan) {
      faces.push({x: (sx / n) * step + step / 2, y: (sy / n) * step + step / 2});
    }
  }
  return faces;
}

/** Whether a bubble-pass circle sits on a face. */
function aliceCheshireOnFace(colors: Color[], at: number): boolean {
  let violet = 0;
  for (let k = 0; k < 5; k++) {
    if (aliceCheshireViolet(colors[at + k])) { violet++; }
  }
  return violet >= AliceCheshireFace.bubbleMinViolet;
}

/** Tap every face on `img` (a play-square frame). How many were tapped. */
function aliceCheshireTapFaces(ts: Tsum, img: NativeImage, from: string): number {
  if (!ts.mayTouchBoard()) { return 0; }
  const faces = aliceCheshireFindFaces(img);
  for (const f of faces) {
    tapGameBubble(ts, {x: f.x, y: f.y, r: 0});
    logInfo(Log.Skill.AliceCheshireFace, { x: Math.round(f.x), y: Math.round(f.y), from: from });
  }
  return faces.length;
}

// ---- Handler --------------------------------------------------------------

registerSkill({
  types: [SkillType.AliceCheshire],
  usesSecondButton: true,
  pickHalves: function(ts, cheshire, alice) {
    const cfg = AliceCheshireConfig;
    const s = aliceCheshireState(ts);
    const now = Date.now();
    const heldBefore = s.aliceHeldSince > 0;
    if (!alice) {
      s.aliceHeldSince = 0;
    } else if (s.aliceHeldSince === 0) {
      s.aliceHeldSince = now;
    }
    let pick: '' | 'cheshire' | 'alice' = '';
    if (cheshire) {
      pick = 'cheshire';
    } else if (alice) {
      const inWindow = s.cheshireAt > 0 && now >= s.cheshireAt + cfg.cheshireCutInMs
        && s.windowEnd - now >= cfg.aliceMinLeftMs;
      if (inWindow || now - s.aliceHeldSince >= cfg.aliceHoldMaxMs) {
        pick = 'alice';
      } else if (!heldBefore) {
        logInfo(Log.Skill.AliceCheshireHeld, { windowLeftMs: Math.max(0, s.windowEnd - now) });
      }
    }
    s.firing = pick;
    return {first: pick === 'cheshire', second: pick === 'alice'};
  },
  // The board scan's own bubble pass may find the face; it is the late tap's.
  watchBubbles: function(ts, img, bubbles) {
    const s = aliceCheshireState(ts);
    if (!aliceCheshireFaceTime(s, Date.now())) { return bubbles; }
    const p = AliceCheshireFace.bubbleProbe;
    const pts: Point[] = [];
    for (const b of bubbles) {
      const d = p * (b.r || GameBubbleConfig.minRadius);
      pts.push({x: Math.round(b.x), y: Math.round(b.y)},
        {x: Math.round(b.x - d), y: Math.round(b.y)}, {x: Math.round(b.x + d), y: Math.round(b.y)},
        {x: Math.round(b.x), y: Math.round(b.y - d)}, {x: Math.round(b.x), y: Math.round(b.y + d)});
    }
    const colors = getImageColors(img, pts);
    return bubbles.filter(function(b, i) { return !aliceCheshireOnFace(colors, i * 5); });
  },
  // Late in the window: tap the face off the scan's frame, then let it capture again.
  watchScan: function(ts, img) {
    const s = aliceCheshireState(ts);
    const now = Date.now();
    if (!aliceCheshireLate(s, now) || now - s.faceTapAt < AliceCheshireConfig.faceRetapMs) {
      return false;
    }
    if (aliceCheshireTapFaces(ts, img, 'late') === 0) { return false; }
    s.faceTapAt = now;
    return true;
  },
  // An activation's cut-in took the face with it in the recording: cash it first.
  beforeActivate: function(ts) {
    const s = aliceCheshireState(ts);
    if (!aliceCheshireFaceTime(s, Date.now())) { return; }
    const img = ts.playScreenshotSquare();
    let tapped = 0;
    try {
      tapped = aliceCheshireTapFaces(ts, img, s.firing || 'activate');
    } finally {
      releaseImage(img);
    }
    if (tapped > 0) {
      ts.sleep(AliceCheshireConfig.faceSettleMs);
    }
  },
  afterActivate: function(ts, board, activatedAt) {
    const cfg = AliceCheshireConfig;
    const s = aliceCheshireState(ts);
    const at = activatedAt || Date.now();
    const inWindow = s.windowEnd > at;
    if (s.firing === 'cheshire') {
      s.cheshireAt = at;
      s.windowEnd = at + cfg.cheshireCutInMs + aliceCheshireWindowMs(ts.skillLevel);
    } else if (s.firing === 'alice') {
      if (inWindow) { s.windowEnd += cfg.aliceCutInMs; }
      s.aliceHeldSince = 0;
    }
    logInfo(Log.Skill.AliceCheshireFire, { half: s.firing, inWindow: inWindow,
      windowLeftMs: s.windowEnd > at ? s.windowEnd - at : 0 });
    s.firing = '';
    skillRandomizeAndWait(ts);
  }
});
