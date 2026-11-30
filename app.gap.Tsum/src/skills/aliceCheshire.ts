// Alice & Cheshire (Pair). A pair tsum whose two halves combine.
//
// One button split on the diagonal: Cheshire bottom-right (gameSkill1), Alice
// top-left (gameSkill2).
//   - Cheshire: the Cheshire tsums vanish for a while.
//   - Alice: the Alices on the board grow big. Used *during* Cheshire's skill
//     she alternates a centre clear that drops big Alices with a vertical-line
//     clear that drops small ones (cleared along with any chain).
//   - While Cheshire's skill lasts, chains make a Cheshire face (a violet disc
//     with a grin) that a tap clears like a Bomb.
//
// So, on top of Pair Tsum (`pickHalves`):
//   - Cheshire fires whenever full.
//   - Alice fires whenever full, except while Cheshire's gauge is almost full:
//     then she waits for Cheshire, at most `aliceHoldMaxMs`. After Cheshire's
//     tap the skill watches for her window and fires a full Alice the moment
//     it opens.
//   - "Full" is read off each half's own colour (`AliceCheshireButton`), on
//     top of the stock gauge read: that one reads anything but navy or light
//     blue as full, and the glow of one full half or the flash as it fills
//     made the other read full too.
//   - Each scan inside the window taps every face it sees (`watchScan`), and
//     one more look goes before each activation (`beforeActivate`): an
//     activation's cut-in took the face with it in the recording.
//
// The window is read off the screen, not timed: while it is open the game's
// background is a violet forest (`game_skill_eff_alicepr_bg_01`), seen either
// side of the timer. It lasted 28-32 s in the 2026-11-30 JP recording, far
// past the 8-14 s the skill text gives, because every Alice cut-in inside it
// stops its clock.


// ---- Tuning data ----------------------------------------------------------

var AliceCheshireConfig = {
  /**
   * No Alice this soon after Cheshire's tap: her cut-in, then her tail sweep
   * as her tsums vanish, which takes taps no more (~1.6 s on the emulator,
   * though the window shows from ~1.2 s). An Alice tap at 1.4 s was lost.
   */
  cheshireCutInMs: 1800,
  /** No Cheshire this soon after Alice's tap: her cut-in would take it. */
  aliceCutInMs: 2000,
  /** After Cheshire's tap, how long to watch for her window, and how often. */
  cheshireWindowWaitMs: 2500,
  windowPollMs: 80,
  /**
   * Least gap between taps on one half: it still shows full for a moment
   * after its tap. A tap that did not take is tried again after this.
   */
  cheshireRefireMs: 2500,
  aliceRefireMs: 1500,
  /**
   * The longest Alice waits for an almost full Cheshire, who took 3-7 s
   * from `almostLit` to full in the recording; this bounds a misread.
   */
  aliceHoldMaxMs: 10000,
  /** A face tapped at about this spot this recently is its own blast still showing. */
  faceRetapMs: 700,
  faceSameSpot: 12,
  /** After a pre-activation face tap, so its clear starts before the cut-in. */
  faceSettleMs: 200,
};

// Background left and right of the timer, in the 1080x1920 layout. All six
// read violet for the whole of each window in the recording and none outside
// one (normal, fever, cut-ins); on a device that letterboxes the background
// (black above y ~175) they still sit inside the game. Alice's clears can cover
// one side, so half of them is enough.
var AliceCheshireCurtain = {
  points: [{x: 56, y: 248}, {x: 56, y: 296}, {x: 56, y: 352},
    {x: 336, y: 272}, {x: 352, y: 256}, {x: 360, y: 280}] as Point[],
  minLit: 3,
  /** One-frame gaps (a cut-in flash) do not close the window. */
  closeAfterMs: 1500,
  /** A Cheshire fire with no window this long after it is logged once. */
  missingAfterMs: 4000,
};

// Points inside each half of the button, clear of the faces, in the 1080x1920
// layout (measured on both recordings). A half fills light blue over navy and
// turns orange all at once when full; a flash, the other half's glow or a
// tsum flying over shows none of that orange.
var AliceCheshireButton = {
  cheshire: [{x: 224, y: 1576}, {x: 236, y: 1594}, {x: 248, y: 1612}, {x: 260, y: 1636},
    {x: 260, y: 1660}, {x: 128, y: 1714}, {x: 152, y: 1714}, {x: 176, y: 1720},
    {x: 200, y: 1714}, {x: 212, y: 1702}] as Point[],
  alice: [{x: 80, y: 1552}, {x: 110, y: 1546}, {x: 140, y: 1546}, {x: 170, y: 1552},
    {x: 56, y: 1600}, {x: 56, y: 1630}, {x: 68, y: 1660}, {x: 92, y: 1654},
    {x: 116, y: 1654}, {x: 140, y: 1648}] as Point[],
  /** Full: at least this many orange, and more orange than blue. */
  fullMin: 4,
  /** Cheshire almost full: this many lit (light blue or orange), 3-7 s before full. */
  almostLit: 7,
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
};

// ---- State ----------------------------------------------------------------

var gAliceCheshire = {
  /** `ts.roundUid` this state belongs to; a new round starts it over. */
  round: '',
  /** When Cheshire was last tapped; 0 none this round. */
  cheshireAt: 0,
  /** When Alice was last tapped; 0 none this round. */
  aliceAt: 0,
  /** When the window was last read open; 0 not this window. */
  curtainAt: 0,
  /** The window as last logged, so each change is logged once. */
  logged: false,
  /** The last Cheshire fire whose missing window was already logged. */
  missingLogged: 0,
  /** When Alice was first read full and not fired; 0 not held. */
  aliceHeldSince: 0,
  /**
   * Alice is waiting for an almost full Cheshire. Kept until Cheshire fires
   * or the cap: the burst as Cheshire fills covers her half and reads empty.
   */
  holding: false,
  /** The half `pickHalves` last chose, for `afterActivate`. */
  firing: '' as '' | 'cheshire' | 'alice',
  /** The last face tap. */
  face: {x: 0, y: 0, at: 0},
};

function aliceCheshireState(ts: Tsum): typeof gAliceCheshire {
  const s = gAliceCheshire;
  if (s.round !== ts.roundUid) {
    s.round = ts.roundUid;
    s.cheshireAt = 0;
    s.aliceAt = 0;
    s.curtainAt = 0;
    s.logged = false;
    s.missingLogged = 0;
    s.aliceHeldSince = 0;
    s.holding = false;
    s.firing = '';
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
  const cfg = AliceCheshireCurtain;
  const now = Date.now();
  if (aliceCheshireCurtainSeen(ts)) { s.curtainAt = now; }
  const open = s.curtainAt > 0 && now - s.curtainAt < cfg.closeAfterMs;
  if (open !== s.logged) {
    s.logged = open;
    logInfo(Log.Skill.AliceCheshireWindow, { open: open });
  }
  // The read never matched after a Cheshire fire: say so once, it holds Alice.
  if (s.cheshireAt > 0 && s.missingLogged !== s.cheshireAt && s.curtainAt < s.cheshireAt
      && now - s.cheshireAt > cfg.missingAfterMs) {
    s.missingLogged = s.cheshireAt;
    logWarn(Log.Skill.AliceCheshireNoWindow, { sinceMs: now - s.cheshireAt });
  }
  return open;
}

// ---- Button read ---------------------------------------------------------

interface AliceCheshireHalves {
  cheshireFull: boolean;
  aliceFull: boolean;
  /** Cheshire's points lit (light blue or orange). */
  cheshireLit: number;
}

/** Both halves off one native crop of the button. */
function aliceCheshireButtonRead(ts: Tsum): AliceCheshireHalves {
  const cfg = AliceCheshireButton;
  const pts = cfg.cheshire.concat(cfg.alice);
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
  let colors: Color[];
  try {
    colors = getImageColors(img, pts.map((p) => {
      const r = ts.toRealXY(p.x, p.y);
      return {x: r.x - x, y: r.y - y};
    }));
  } finally {
    releaseImage(img);
  }
  const count = function(from: number, to: number) {
    let orange = 0, blue = 0;
    for (let i = from; i < to; i++) {
      const c = colors[i];
      if (c.r >= 200 && c.g >= 90 && c.g <= 215 && c.b <= 110) {
        orange++;
      } else if (c.r <= 140 && c.b >= 80 && (c.g >= 150 ? c.b >= 180 : c.g <= 120 && c.b <= 190)) {
        blue++;  // light blue (filling) or navy (empty)
      }
    }
    return {orange: orange, blue: blue};
  };
  const n = cfg.cheshire.length;
  const ch = count(0, n);
  const al = count(n, pts.length);
  let lit = 0;
  for (let i = 0; i < n; i++) {
    const c = colors[i];
    if ((c.r >= 200 && c.g >= 90 && c.g <= 215 && c.b <= 110)
        || (c.g >= 150 && c.b >= 180 && c.r <= 140)) { lit++; }
  }
  return {
    cheshireFull: ch.orange >= cfg.fullMin && ch.orange > ch.blue,
    aliceFull: al.orange >= cfg.fullMin && al.orange > al.blue,
    cheshireLit: lit,
  };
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
  const cfg = AliceCheshireConfig;
  const now = Date.now();
  let tapped = 0;
  for (const f of aliceCheshireFindFaces(img)) {
    const dx = f.x - s.face.x, dy = f.y - s.face.y;
    if (now - s.face.at < cfg.faceRetapMs && dx * dx + dy * dy <= cfg.faceSameSpot * cfg.faceSameSpot) {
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
  pickHalves: function(ts, cheshire, alice) {
    const cfg = AliceCheshireConfig;
    const s = aliceCheshireState(ts);
    const now = Date.now();
    // The stock read says either half may be full; the halves' colours say
    // which really is.
    const button = cheshire || alice ? aliceCheshireButtonRead(ts) : undefined;
    cheshire = cheshire && !!button && button.cheshireFull
      && (s.cheshireAt === 0 || now - s.cheshireAt >= cfg.cheshireRefireMs);
    alice = alice && !!button && button.aliceFull
      && (s.aliceAt === 0 || now - s.aliceAt >= cfg.aliceRefireMs);
    if (!alice) {
      s.aliceHeldSince = 0;
      s.holding = false;
    } else if (s.aliceHeldSince === 0) {
      s.aliceHeldSince = now;
    }
    let pick: '' | 'cheshire' | 'alice' = '';
    if (cheshire && now - s.aliceAt >= cfg.aliceCutInMs) {
      pick = 'cheshire';
    } else if (alice && now - s.cheshireAt >= cfg.cheshireCutInMs) {
      // Inside Cheshire's window: at once. Outside it: at once, unless
      // Cheshire is almost full and worth waiting for.
      pick = 'alice';
      const lit = button ? button.cheshireLit : 0;
      if ((s.holding || lit >= AliceCheshireButton.almostLit)
          && now - s.aliceHeldSince < cfg.aliceHoldMaxMs && !aliceCheshireLook(ts, s)) {
        pick = '';
        if (!s.holding) {
          s.holding = true;
          logInfo(Log.Skill.AliceCheshireHeld, { cheshireLit: lit });
        }
      }
    }
    s.firing = pick;
    return {first: pick === 'cheshire', second: pick === 'alice'};
  },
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
      tapped = aliceCheshireTapFaces(ts, s, img, s.firing || 'activate');
    } finally {
      releaseImage(img);
    }
    if (tapped > 0) {
      ts.sleep(AliceCheshireConfig.faceSettleMs);
    }
  },
  afterActivate: function(ts, board, activatedAt) {
    const s = aliceCheshireState(ts);
    const at = activatedAt || Date.now();
    const inWindow = s.curtainAt > 0 && at - s.curtainAt < AliceCheshireCurtain.closeAfterMs;
    const half = s.firing;
    s.firing = '';
    logInfo(Log.Skill.AliceCheshireFire, { half: half, inWindow: inWindow });
    if (half !== 'cheshire') {
      if (half === 'alice') {
        s.aliceAt = at;
        s.aliceHeldSince = 0;
        s.holding = false;
      }
      skillRandomizeAndWait(ts);
      return;
    }
    // Cheshire: watch for her window rather than settle the board, then let a
    // held Alice fire the moment it opens. Through `useSkill` itself, since
    // `maybeAutoTapSkill` returns to a chain batch, not to the loop's
    // `while (useSkill)`.
    s.cheshireAt = at;
    s.holding = false;
    const cfg = AliceCheshireConfig;
    while (ts.isRunning && Date.now() - at < cfg.cheshireWindowWaitMs) {
      if (aliceCheshireLook(ts, s)) {
        // Open, but her tail sweep may still be taking taps.
        const left = at + cfg.cheshireCutInMs - Date.now();
        if (left > 0) { ts.sleep(left); }
        ts.useSkill(board);
        return;
      }
      ts.sleep(cfg.windowPollMs);
    }
  }
});
