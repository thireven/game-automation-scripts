// FB Cpt Hook — a burst, then a short window of chains into his big head.
//
// After the cut-in the game leaves a big Hook head on the board that any Hook
// links to from anywhere. Each head pops after ~2.5s and the next appears at
// once, for the skill's whole length. Each chain sets off a burst, so the count
// of chains matters, not their length: the window is spent on short 3-chains,
// Hook, head, Hook, and lasts while a head is seen (`HookConfig.headLostMs`).
// The game takes a chain only between bursts, so each one is timed off the
// board's brightness (`hookPlayWindow`), not a fixed wait.
//
// Finding the small Hooks: the board is dimmed only for the head's first
// ~0.3s and after each burst, otherwise normal colour (device frames, 6.0b43).
// So each chain scans, takes the clusters near his board colour (`hookHooks`:
// the MyTsum library's, else `HookConfig.hookHsv`, its value scaled to the
// board's) and links Hook, head, Hook (`hookChain`). The head is never
// tapped alone: a bare tap on it seems to pop it and end the window.
//
// The head is the biggest patch of his skin colour (`hookReadFrame`), read off
// each scan's own frame (`watchScan`); a small Hook's face is a tenth of it.
// Its scan circles cluster bright too, so points on the head are left out.
//
// Each move is held a display frame: at 10ms a point the game reads every
// other one, and a 3-point chain loses its middle Hook.
//
// Timeline, measured on one 540x960 recording (tap = 0): the head shows over
// the board at 0.65s, the cut-in covers the board at 1.6-2.35s, the board goes
// dark, and the head is back at 2.8s. The window opens there.

// ---- Tuning data ----------------------------------------------------------

// Play-square units (200 across, `Config.screenResize`). Colours and sizes
// are off the recording, not yet a device capture: see ADDITIONS.md.
var HookConfig = {
  /** Skin colour of his face: the head reads ~(254, 200, 174). */
  skin: {minR: 200, minG: 140, maxG: 225, minB: 110, maxB: 205, minRminusB: 35},
  /** The frame is read every `gridStep` units. */
  gridStep: 4,
  /** Half-width of the box the head's skin is counted in. */
  headBox: 22,
  /**
   * Skin cells in that box (13x13 = 169 cells) for the head. The head read
   * 70-113 on the recording, a normal board's best 30 at most.
   */
  headMin: 45,
  /** Mean brightness (max channel) at or above which the cut-in covers the board. */
  cutInBright: 185,
  /** Brightness counts as the cut-in only this long after the tap (it came at 1.6s). */
  cutInFromMs: 1200,
  /** Two looks this close (units) agree on the head; the window opens on that. */
  headSteady: 12,
  /** Without a cut-in seen, the head counts only this long after the tap. */
  openWithoutCutInMs: 2600,
  /** Give up waiting for the head this long after the tap. */
  openWaitMs: 5000,
  /** Give up this long after the cut-in ends with no head (it came after 0.4s). */
  headAfterCutInMs: 1500,
  /**
   * When to check the tap fired: a fired gauge reads empty by then, and the
   * cut-in (1.6s) has not yet covered the button. A gauge still full means the
   * game ignored the tap (a refill during the window can read full early).
   */
  refusedCheckMs: [600, 1000],
  /** After an ignored tap, the play loop does not tap again for this long. */
  refusedHoldMs: 2000,
  /** Between looks while waiting. */
  pollMs: 30,
  /**
   * The window lasts while a head is on the board. Bursts hide it up to ~0.9s,
   * so it ends when none is seen this long...
   */
  headLostMs: 1500,
  /** ...or this long on a normal bright board (`endV`): the skill is over. */
  endLostMs: 400,
  endV: 170,
  /** Safety cap on one window (a skill ran ~8-10s on recordings). */
  windowCapMs: 15000,
  // When the game takes a chain, read off the board's median brightness
  // (max channel, 0-255) on three recordings, one played by hand. A taken chain
  // darkens the board at once (~65); the slash, "Wonderful", the head's pop and
  // the next head's dim arrival follow, and that head's board fades in 1.9s
  // after the chain, every time. Chains drawn in between are dropped. So each
  // head takes one chain, and the count comes from chaining it as its board
  // fades in.
  /** No chain this soon after the window opens: the first head is still arriving. */
  firstReadyMs: 700,
  /** A board this bright takes a chain (the fade-in's start). */
  readyV: 105,
  /** A chain was taken when the board falls under this within `acceptMs`. */
  darkV: 85,
  acceptMs: 400,
  /** After a taken chain, the next head's fade-in is looked for from this long on. */
  cycleMs: 1700,
  /** After any chain, the window does not end for this long (its slash hides the head ~0.9s). */
  burstMs: 1000,
  /**
   * The drag: each point held a few frames. At 20ms the game took the first
   * link (held 50ms) and dropped the last (recording, 6.0b43).
   */
  grabMs: 40,
  dwellMs: 50,
  releaseMs: 50,
  /** Board points this close to the head are the head itself (eyes, hook). */
  headClear: 42,
  /** A point this close to a Hook just linked is that Hook. */
  trackReach: 9,
  /** A Hook just linked is still clearing for this long; not linked again. */
  linkedMs: 900,
  /** A normal board's median value; his colour's value scales by median / this. */
  normalV: 195,
  /** His tsum on a normal board, HSV (device scans: h 12-16, s 45-65, v 155-180). */
  hookHsv: {b: 13, g: 55, r: 165},
  /**
   * Clusters this near his colour (chroma feature distance) are Hooks: real
   * ones read <= 24, a warm white tsum ~26-35.
   */
  hookReach: 28,
  /** ...and at least this saturated: keeps pale tsums out. */
  hookMinS: 35,
  /** The MyTsum library's colour is used only this near `hookHsv` (another tsum's row otherwise). */
  libraryReach: 30,
  /** Board median from which each tsum's face is read (in-skill boards sit ~150-200). */
  faceMinV: 175,
  /** A small Hook's read: cells each side of its centre (4 units each, so 5x5). */
  faceCells: 2,
  /** ...at least this many skin cells and this many black-hair cells. */
  faceMinSkin: 4,
  faceMinDark: 4,
  /** Hair: max(r, g, b) under this, after the dim scale, and blue no more than this over red. */
  hairMaxV: 75,
  hairMaxBlue: 12,
  /** The cluster gate before the face read: looser, as Hooks merge with near colours. */
  hookGateReach: 50,
};

// ---- State ----------------------------------------------------------------

interface HookLook {
  /** Head centre (square units), null when not seen. */
  head: Point | null;
  /** Skin cells in the head's box. */
  headCount: number;
  /** Mean of max(r, g, b) over the grid. */
  bright: number;
  /** Median of max(r, g, b) over the grid: the window's phase (`HookConfig.readyV`). */
  median: number;
  /** Skin per grid cell, row-major. */
  skin: boolean[];
  /** The grid's colours, row-major, for per-tsum reads (`hookLooksLikeHook`). */
  colors: Color[];
  cols: number;
  rows: number;
}

var gHook = {
  /** watchScan reads the frame only while set: the window and the look before the tap. */
  capture: false,
  /** The last frame read. */
  look: null as HookLook | null,
  /** No activation tap before this (`stillRunning`): the last one was ignored. */
  holdUntil: 0,
};

// ---- Readers --------------------------------------------------------------

function hookIsSkin(c: Color): boolean {
  const s = HookConfig.skin;
  return c.r > s.minR && c.g >= s.minG && c.g <= s.maxG
    && c.b >= s.minB && c.b <= s.maxB && c.r - c.b > s.minRminusB;
}

/** The grid's skin cells, its brightness and the head (densest skin box). */
function hookReadFrame(img: NativeImage): HookLook {
  const cfg = HookConfig;
  const size = getImageSize(img);
  const step = cfg.gridStep;
  const cols = Math.floor(size.width / step);
  const rows = Math.floor(size.height / step);
  const pts: Point[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pts.push({x: c * step + (step >> 1), y: r * step + (step >> 1)});
    }
  }
  const colors = getImageColors(img, pts);
  const skin: boolean[] = [];
  let bright = 0;
  const hist: number[] = new Array(256).fill(0);
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    const v = Math.max(c.r, c.g, c.b);
    bright += v;
    hist[Math.max(0, Math.min(255, Math.round(v)))]++;
    skin.push(hookIsSkin(c));
  }
  let median = 0;
  for (let seen = 0; median < 255; median++) {
    seen += hist[median];
    if (seen * 2 >= colors.length) { break; }
  }
  // Summed-area table, so each box count is four lookups.
  const w = cols + 1;
  const sat: number[] = new Array((rows + 1) * w).fill(0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      sat[(r + 1) * w + c + 1] = (skin[r * cols + c] ? 1 : 0)
        + sat[r * w + c + 1] + sat[(r + 1) * w + c] - sat[r * w + c];
    }
  }
  const k = Math.round(cfg.headBox / step);
  const box = (r: number, c: number): number[] => [
    Math.max(0, r - k), Math.max(0, c - k), Math.min(rows, r + k + 1), Math.min(cols, c + k + 1)];
  let best = 0, bestR = -1, bestC = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!skin[r * cols + c]) { continue; }
      const b = box(r, c);
      const n = sat[b[2] * w + b[3]] - sat[b[0] * w + b[3]] - sat[b[2] * w + b[1]] + sat[b[0] * w + b[1]];
      if (n > best) { best = n; bestR = r; bestC = c; }
    }
  }
  let head: Point | null = null;
  if (best >= cfg.headMin) {
    // The centroid of the box's skin: the middle of his face.
    const b = box(bestR, bestC);
    let sx = 0, sy = 0, n = 0;
    for (let r = b[0]; r < b[2]; r++) {
      for (let c = b[1]; c < b[3]; c++) {
        if (skin[r * cols + c]) { sx += pts[r * cols + c].x; sy += pts[r * cols + c].y; n++; }
      }
    }
    head = {x: sx / n, y: sy / n};
  }
  return {head: head, headCount: best, bright: bright / Math.max(1, colors.length), median: median,
    skin: skin, colors: colors, cols: cols, rows: rows};
}

/**
 * Whether the tsum centred at `p` reads as a Hook on the frame: skin and black
 * hair together. Ducks (white), pink tsums (skin, no black) and the rest fail,
 * though their cluster colour can sit right on his. `scale` is the board's
 * brightness against a normal one, for a dimmed board.
 */
function hookLooksLikeHook(look: HookLook, p: Point, scale: number): boolean {
  const cfg = HookConfig;
  const step = cfg.gridStep;
  const k = cfg.faceCells;
  const r0 = Math.floor(p.y / step), c0 = Math.floor(p.x / step);
  const f = Math.max(0.15, scale);
  let skin = 0, dark = 0;
  for (let r = Math.max(0, r0 - k); r <= Math.min(look.rows - 1, r0 + k); r++) {
    for (let c = Math.max(0, c0 - k); c <= Math.min(look.cols - 1, c0 + k); c++) {
      const col = look.colors[r * look.cols + c];
      const n = {r: Math.min(255, col.r / f), g: Math.min(255, col.g / f), b: Math.min(255, col.b / f)};
      if (hookIsSkin(n)) { skin++; }
      // Black, not the navy board behind the tsums.
      if (Math.max(n.r, n.g, n.b) < cfg.hairMaxV && n.b - n.r < cfg.hairMaxBlue) { dark++; }
    }
  }
  return skin >= cfg.faceMinSkin && dark >= cfg.faceMinDark;
}

/** A board point's centre: board points are top-left corners. */
function hookCentre(p: BoardPoint): Point {
  return {x: p.x + Config.tsumWidth / 2, y: p.y + Config.tsumWidth / 2};
}

function hookDist(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
}

/** Members per cluster index. */
function hookGroups(board: BoardPoint[]): {[idx: string]: BoardPoint[]} {
  const groups: {[idx: string]: BoardPoint[]} = {};
  for (let i = 0; i < board.length; i++) {
    (groups[board[i].tsumIdx] = groups[board[i].tsumIdx] || []).push(board[i]);
  }
  return groups;
}

/**
 * The Hooks on a scan: points whose cluster is near his board colour. `median`
 * is the board's value.
 */
function hookHooks(ts: Tsum, board: BoardPoint[], look: HookLook | null): {hooks: BoardPoint[], median: number} {
  const cfg = HookConfig;
  const values: number[] = [];
  for (let i = 0; i < board.length; i++) {
    const c = ts.boardClusters[+board[i].tsumIdx];
    if (c) { values.push(c.r); }
  }
  values.sort(function(a, b) { return a - b; });
  const median = values.length ? values[values.length >> 1] : 0;
  // The board dims after each burst (and at the start); hue and saturation
  // hold, value falls with the rest of the board, so his value follows it.
  const lib = myTsumBoardColor(ts.myTsum);
  const base = lib && distance3D(chromaFeature(lib), chromaFeature(cfg.hookHsv)) <= cfg.libraryReach ? lib : cfg.hookHsv;
  const scale = Math.min(1, median / cfg.normalV);
  const target = chromaFeature({b: base.b, g: base.g, r: base.r * scale});
  // Near full brightness each tsum's face decides (warm-white tsums share his
  // cluster colour there). Below it the faces no longer read, but the dim
  // overlay turns those tsums blue, so the cluster colour holds.
  const faces = !!look && median >= cfg.faceMinV;
  const near: {[idx: string]: boolean} = {};
  for (let i = 0; i < ts.boardClusters.length; i++) {
    const c = ts.boardClusters[i];
    near[String(i)] = distance3D(chromaFeature(c), target) <= (faces ? cfg.hookGateReach : cfg.hookReach)
      && (faces || c.g >= cfg.hookMinS);
  }
  // With the frame, each tsum's own face decides; without it, the cluster colour.
  return {hooks: board.filter(function(p) {
    return near[String(+p.tsumIdx)] && (!faces || hookLooksLikeHook(look!, hookCentre(p), 1));
  }), median: median};
}

// ---- Choreography ---------------------------------------------------------

/** One scan with the frame read alongside it. */
function hookScan(ts: Tsum): BoardPoint[] {
  gHook.capture = true;
  gHook.look = null;
  // No edge-wash wait: it would hold the press up to 0.8s and stale the frame.
  const backoff = ts.edgeWashBackoffUntil;
  ts.edgeWashBackoffUntil = Infinity;
  try {
    return ts.scanBoardQuick();
  } finally {
    gHook.capture = false;
    ts.edgeWashBackoffUntil = backoff;
  }
}

/** Whether the game ignored the activation tap: its gauge still reads full. */
function hookTapIgnored(ts: Tsum, activatedAt: number): boolean {
  // Full at every check, read twice 30ms apart each time: a flash on the
  // button reads full too, so one look is not enough.
  const checks = HookConfig.refusedCheckMs;
  for (let k = 0; k < checks.length; k++) {
    const wait = activatedAt + checks[k] - Date.now();
    if (wait > 0) { ts.sleep(wait); }
    for (let i = 0; i < 2; i++) {
      if (ts.checkSkillReadinessFast() !== SkillReadiness.Active) { return false; }
      if (i === 0) { ts.sleep(30); }
    }
  }
  return true;
}

/** Waits out the cut-in for the head; when it came back, or 0 if it never did. */
function hookWaitForHead(ts: Tsum, activatedAt: number): number {
  const cfg = HookConfig;
  let cutIn = false;
  let brightPrev = false;
  let cutInEndedAt = 0;
  let prev: Point | null = null;
  let prevAt = 0;
  let bestCount = 0, maxBright = 0;
  while (ts.isRunning && Date.now() - activatedAt < cfg.openWaitMs
      && !(cutInEndedAt > 0 && Date.now() - cutInEndedAt > cfg.headAfterCutInMs)) {
    const at = Date.now();
    const img = ts.playScreenshotSquare();
    let look: HookLook;
    try {
      look = hookReadFrame(img);
    } finally {
      releaseImage(img);
    }
    maxBright = Math.max(maxBright, look.bright);
    if (cutIn) { bestCount = Math.max(bestCount, look.headCount); }
    // Two bright looks in a row, past the floor, are the cut-in.
    const bright = look.bright >= cfg.cutInBright && at - activatedAt >= cfg.cutInFromMs;
    if (bright && !brightPrev) {
      brightPrev = true;
      ts.sleep(cfg.pollMs);
      continue;
    }
    brightPrev = bright;
    if (bright) {
      cutIn = true;
      cutInEndedAt = 0;
      prev = null;
      ts.sleep(cfg.pollMs);
      continue;
    }
    if (cutIn && cutInEndedAt === 0) { cutInEndedAt = at; }
    if (look.head && (cutIn || at - activatedAt >= cfg.openWithoutCutInMs)) {
      if (prev && hookDist(prev, look.head) <= cfg.headSteady) {
        gHook.look = look;
        logInfo(Log.Skill.HookWindow, { open: true, cutIn: cutIn, afterTapMs: prevAt - activatedAt });
        return prevAt;
      }
      prev = look.head;
      prevAt = at;
    } else {
      prev = null;
    }
    ts.sleep(cfg.pollMs);
  }
  // bestCount against `headMin`, maxBright against `cutInBright`: which read missed.
  logWarn(Log.Skill.HookNoHead, { cutIn: cutIn, waitedMs: Date.now() - activatedAt,
    bestCount: bestCount, maxBright: Math.round(maxBright) });
  return 0;
}

/** Play-square point (top-left corner convention) to screen pixels, as `linkTsums`. */
function hookScreen(ts: Tsum, p: BoardPoint): Point {
  return {
    x: Math.floor(ts.playOffsetX + (p.x + Config.tsumWidth / 2) * ts.playWidth / ts.playResizeWidth),
    y: Math.floor(ts.playOffsetY + (p.y + Config.tsumWidth / 2) * ts.playHeight / ts.playResizeHeight),
  };
}

/**
 * One chain: scan, and when two Hooks are clear of the head, drag Hook, head,
 * Hook. `linked` is empty when it did not touch; `ok` false if a pause cut it.
 */
function hookChain(ts: Tsum, head: Point, avoid: (p: BoardPoint) => boolean):
    {ok: boolean, linked: BoardPoint[], head: Point | null, hooks: number, median: number} {
  const cfg = HookConfig;
  const pauses = ts.pauses;
  const board = hookScan(ts);
  const look = gHook.look as HookLook | null;
  const seenHead = look && look.head ? look.head : null;
  const at = seenHead || head;
  const read = hookHooks(ts, board.filter(function(p) {
    return hookDist(hookCentre(p), at) > cfg.headClear && !avoid(p);
  }), look);
  const linked: BoardPoint[] = [];
  const out = {ok: ts.pauses === pauses, linked: linked, head: seenHead, hooks: read.hooks.length, median: read.median};
  // No head on this scan (popping, or the next not yet up): nothing to link to.
  if (!seenHead || read.hooks.length < 2 || !out.ok || !ts.mayTouchBoard()) { return out; }
  // Far ones first: each burst clears round the head.
  const hooks = read.hooks.slice().sort(function(a, b) {
    return hookDist(hookCentre(b), at) - hookDist(hookCentre(a), at);
  });
  // Hook, head, Hook: only links to the head ignore distance, so the head goes
  // in the middle (head first stopped at one Hook whenever the two were apart).
  const mid = hookScreen(ts, {tsumIdx: '', x: at.x - Config.tsumWidth / 2, y: at.y - Config.tsumWidth / 2});
  let last = hookScreen(ts, hooks[0]);
  tapDown(last.x, last.y, cfg.grabMs);
  linked.push(hooks[0]);
  try {
    moveTo(mid.x, mid.y, cfg.dwellMs);
    last = hookScreen(ts, hooks[1]);
    moveTo(last.x, last.y, cfg.dwellMs);
    linked.push(hooks[1]);
  } finally {
    tapUp(last.x, last.y, cfg.releaseMs);
  }
  out.ok = ts.pauses === pauses;
  return out;
}

/** One look at the board: the head and the brightness. */
function hookLook(ts: Tsum): HookLook {
  const img = ts.playScreenshotSquare();
  try {
    return hookReadFrame(img);
  } finally {
    releaseImage(img);
  }
}

/**
 * The window: chains of the head and two Hooks until it closes. Each chain is
 * timed off the board's brightness (`HookConfig.readyV` and below): right as
 * the last chain's slash ends, or as a new head's board fades in.
 */
function hookPlayWindow(ts: Tsum, opensAt: number): void {
  const cfg = HookConfig;
  const closesAt = opensAt + cfg.windowCapMs;
  let headSeenAt = Date.now();
  let head = gHook.look!.head!;
  const recent: {p: Point, at: number}[] = [];
  // Hooks just linked are still clearing; they stay lit a moment, so skip them.
  const avoid = function(p: BoardPoint): boolean {
    const c = hookCentre(p);
    const now = Date.now();
    for (let i = 0; i < recent.length; i++) {
      if (now - recent[i].at < cfg.linkedMs && hookDist(c, recent[i].p) <= cfg.trackReach) { return true; }
    }
    return false;
  };
  // No chain before this: the first head arriving, or the last chain's burst.
  let readyAt = opensAt + cfg.firstReadyMs;
  // The window does not end before this: a chain's burst hides the head and flashes bright.
  let burstUntil = 0;
  let lastChainAt = 0;
  let chains = 0, taken = 0, looks = 0, fires = 0;
  const pauses0 = ts.pauses;
  while (ts.isRunning && Date.now() < closesAt && ts.pauses === pauses0) {
    const wait = readyAt - Date.now();
    if (wait > 0) { ts.sleep(Math.min(wait, 200)); }
    const look = hookLook(ts);
    looks++;
    const now = Date.now();
    const v = look.median;
    if (look.head || now < burstUntil) {
      if (look.head) { head = look.head; }
      headSeenAt = now;
    } else if (now - headSeenAt > cfg.headLostMs || (v >= cfg.endV && now - headSeenAt > cfg.endLostMs)) {
      break;
    }
    if (now < readyAt || v < cfg.readyV || !look.head) {
      ts.sleep(cfg.pollMs);
      continue;
    }
    fires++;
    const r = hookChain(ts, head, avoid);
    if (!r.ok) { break; }
    if (r.head) { head = r.head; headSeenAt = Date.now(); }
    if (r.linked.length === 0) { continue; }
    chains++;
    const end = Date.now();
    // Taken or not, a burst may follow (its dark can be missed).
    burstUntil = end + cfg.burstMs;
    // Taken: the board goes dark at once. Dropped: try again straight away.
    let darkV = 255;
    while (Date.now() - end < cfg.acceptMs && ts.pauses === pauses0) {
      const after = hookLook(ts);
      if (after.head) { head = after.head; headSeenAt = Date.now(); }
      darkV = Math.min(darkV, after.median);
      if (darkV < cfg.darkV) { break; }
    }
    const took = darkV < cfg.darkV;
    if (took) {
      taken++;
      readyAt = end + cfg.cycleMs;
      // Only a taken chain clears its Hooks; a dropped one's are tried again.
      for (let j = 0; j < r.linked.length; j++) { recent.push({p: hookCentre(r.linked[j]), at: end}); }
    }
    // picks: [x, y, h, s, v] of each Hook linked, to check them against a recording.
    const picks = r.linked.map(function(p) {
      const c = ts.boardClusters[+p.tsumIdx];
      const q = hookCentre(p);
      return [Math.round(q.x), Math.round(q.y), Math.round(c.b), Math.round(c.g), Math.round(c.r)];
    });
    // v: the brightness that fired it; darkV: the darkest look after it.
    logDebug(Log.Skill.HookChain, { chain: chains, took: took, v: v, darkV: darkV, hooks: r.hooks, picks: picks,
      head: [Math.round(head.x), Math.round(head.y)], atMs: end - opensAt,
      sinceMs: lastChainAt ? end - lastChainAt : 0 });
    if (took) { lastChainAt = end; }
  }
  // taken: chains the board went dark after; fires: tries (a scan, with or without a chain).
  logInfo(Log.Skill.HookWindow, { open: false, chains: chains, taken: taken, fires: fires, looks: looks,
    lastedMs: Date.now() - opensAt });
}

registerSkill({
  types: [SkillType.FBCptHook],
  // The skill's own scans keep two more colours, so a few lit Hooks are never
  // the cluster past the last slot and left off the board.
  extraClusterSlots: function() {
    return gHook.capture ? 2 : 0;
  },
  // Reads the frame only while the choreography asks (`gHook.capture`).
  watchScan: function(_ts, img) {
    if (gHook.capture) { gHook.look = hookReadFrame(img); }
    return false;
  },
  // Holds the tap after one the game ignored, so the loop does not retry every turn.
  stillRunning: function() {
    return Date.now() < gHook.holdUntil;
  },
  afterActivate: function(ts, _board, activatedAt) {
    const tappedAt = activatedAt || Date.now();
    if (hookTapIgnored(ts, tappedAt)) {
      gHook.holdUntil = Date.now() + HookConfig.refusedHoldMs;
      logInfo(Log.Skill.HookTapIgnored, { holdMs: HookConfig.refusedHoldMs });
      return false;
    }
    const opensAt = hookWaitForHead(ts, tappedAt);
    if (opensAt > 0) { hookPlayWindow(ts, opensAt); }
  }
});
