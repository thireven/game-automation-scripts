// FB Cpt Hook — a burst, then a short window of chains into his big head.
//
// After the cut-in the game leaves a big Hook head on the board, and for about
// 1.8s any Hook links to it from anywhere. Each chain sets off a burst and grows
// the head, so the count of chains matters, not their length: the window is
// spent on short 3-chains, the head and two Hooks anywhere on the board.
//
// Finding the small Hooks: the window dims every tsum, his included, and only
// the head stays lit -- so colour alone cannot tell them apart. But pressing a
// tsum makes the game light its own kind and dim the rest, as in any drag. So
// each chain presses the head first, scans the board under the finger, and
// drags to two of the tsums that lit up (`hookPressChain`, `hookLitUnderPress`).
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
  /** How long Hooks link to the head. The user's own reading. */
  windowMs: 1800,
  /** A chain starts only with this much left (or the last chain's time, if longer). */
  chainMs: 160,
  /** The drag: each point held past one 60fps frame (16.7ms), as Cinderella's. */
  grabMs: 30,
  dwellMs: 20,
  releaseMs: 20,
  /** After the press, before the scan: the game lights his kind on the next frames. */
  lightMs: 40,
  /** The press counts as on the head when the scan finds the head this near it. */
  pressReach: 20,
  /** A press that linked nothing lets go this far above the head, off it. */
  offHead: 60,
  /** Board points this close to the head are the head itself (eyes, hook). */
  headClear: 34,
  /** A point this close to a Hook just linked is that Hook. */
  trackReach: 9,
  /** A Hook just linked is still clearing for this long; not linked again. */
  linkedMs: 900,
  /**
   * Lit under the press: a cluster whose value (the scan's `v`) is at least
   * `litMinV` and `litRatio` times the median of the rest (capped at
   * `litMaxFloor`, so a partly flashed board cannot lift it past them), near his
   * hue and not as saturated as the lion and coins at that hue (s 139+). The
   * press reads only on a dimmed board: median under `litDimV` (dimmed tsums
   * read ~40-60 on the device). Hues: his face 7-21 lit or undimmed.
   */
  litDimV: 90,
  litMinV: 100,
  litRatio: 1.8,
  litMaxFloor: 120,
  litHue: 12,
  litHueReach: 15,
  litMaxS: 130,
};

// ---- State ----------------------------------------------------------------

interface HookLook {
  /** Head centre (square units), null when not seen. */
  head: Point | null;
  /** Skin cells in the head's box. */
  headCount: number;
  /** Mean of max(r, g, b) over the grid. */
  bright: number;
  /** Skin per grid cell, row-major. */
  skin: boolean[];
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
  /** Diagnostic: frames left to save (held press + after release), and where the next goes. */
  shotsLeft: 16,
  shotPath: null as string | null,
};

/** Diagnostic: names the next held-press frame, while shots are left. */
function hookShotName(tag: string): string | null {
  if (gHook.shotsLeft <= 0) { return null; }
  gHook.shotsLeft--;
  return getStoragePath() + '/tmp/hook-' + Date.now() + '-' + tag + '.jpg';
}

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
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    bright += Math.max(c.r, c.g, c.b);
    skin.push(hookIsSkin(c));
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
  return {head: head, headCount: best, bright: bright / Math.max(1, colors.length),
    skin: skin, cols: cols, rows: rows};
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

function hookHueDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d);
}

/**
 * The tsums lit on a scan taken while the head is pressed: his. `median` is
 * the value of the rest; `dimmed` false means the board was too bright to read
 * (a burst's flash), and nothing is returned.
 */
function hookLitUnderPress(ts: Tsum, board: BoardPoint[]): {hooks: BoardPoint[], median: number, dimmed: boolean} {
  const cfg = HookConfig;
  // The median leaves his hue out, so a board full of lit Hooks still reads dimmed.
  const values: number[] = [];
  for (let i = 0; i < board.length; i++) {
    const c = ts.boardClusters[+board[i].tsumIdx];
    if (c && hookHueDist(c.b, cfg.litHue) > cfg.litHueReach) { values.push(c.r); }
  }
  if (values.length === 0) { return {hooks: [], median: 0, dimmed: false}; }
  values.sort(function(a, b) { return a - b; });
  const median = values[values.length >> 1];
  if (median >= cfg.litDimV) { return {hooks: [], median: median, dimmed: false}; }
  const floor = Math.max(cfg.litMinV, Math.min(median * cfg.litRatio, cfg.litMaxFloor));
  const hooks = board.filter(function(p) {
    const c = ts.boardClusters[+p.tsumIdx];
    return !!c && c.r >= floor && c.g <= cfg.litMaxS && hookHueDist(c.b, cfg.litHue) <= cfg.litHueReach;
  });
  return {hooks: hooks, median: median, dimmed: true};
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
 * One chain: press the head, scan while it is held (his kind lights up), drag
 * to two lit Hooks, release. Returns the Hooks linked (none when the press read
 * nothing), the head as that scan saw it, and false for `ok` if a pause cut it.
 */
function hookPressChain(ts: Tsum, head: Point, avoid: (p: BoardPoint) => boolean):
    {ok: boolean, linked: BoardPoint[], head: Point | null, lit: number, median: number} {
  const cfg = HookConfig;
  const none = {ok: false, linked: [] as BoardPoint[], head: null as Point | null, lit: 0, median: 0};
  if (!ts.mayTouchBoard()) { return none; }
  const pauses = ts.pauses;
  const headPt: BoardPoint = {tsumIdx: '', x: head.x - Config.tsumWidth / 2, y: head.y - Config.tsumWidth / 2};
  const down = hookScreen(ts, headPt);
  let last = down;
  const linked: BoardPoint[] = [];
  let lit = 0, median = 0, seenHead: Point | null = null;
  tapDown(down.x, down.y, cfg.grabMs);
  // Released on every path, a throwing scan included.
  try {
    // Native sleep: ts.sleep could run a Take over with the finger down.
    sleep(cfg.lightMs);
    gHook.shotPath = hookShotName('held');
    const board = hookScan(ts);
    const look = gHook.look as HookLook | null;
    seenHead = look && look.head ? look.head : null;
    const read = hookLitUnderPress(ts, board.filter(function(p) {
      return hookDist(hookCentre(p), seenHead || head) > cfg.headClear && !avoid(p);
    }));
    // Only on the head: a press that missed it lit some other kind. A scan that
    // did not find the head trusts the press (it moves little in one chain).
    const onHead = !seenHead || hookDist(seenHead, head) <= cfg.pressReach;
    if (onHead && read.hooks.length >= 2 && ts.pauses === pauses) {
      // Far ones first: each burst clears round the head.
      const hooks = read.hooks.slice().sort(function(a, b) {
        return hookDist(hookCentre(b), head) - hookDist(hookCentre(a), head);
      });
      for (let j = 0; j < 2; j++) {
        last = hookScreen(ts, hooks[j]);
        moveTo(last.x, last.y, cfg.dwellMs);
        linked.push(hooks[j]);
        if (ts.pauses !== pauses) { break; }
      }
    }
    lit = read.hooks.length;
    median = read.median;
  } finally {
    // Never let go on the head: a bare tap there seems to pop it and end the window.
    if (linked.length === 0) {
      last = hookScreen(ts, {tsumIdx: '', x: headPt.x, y: Math.max(0, headPt.y - cfg.offHead)});
      moveTo(last.x, last.y, cfg.dwellMs);
    }
    tapUp(last.x, last.y, cfg.releaseMs);
  }
  const after = hookShotName('after');
  if (after) {
    sleep(60);
    const img = ts.playScreenshotSquare();
    try { saveImage(img, after); } finally { releaseImage(img); }
  }
  return {ok: ts.pauses === pauses, linked: linked, head: seenHead, lit: lit, median: median};
}

/** The window: press-lit chains of the head and two Hooks until it closes. */
function hookPlayWindow(ts: Tsum, opensAt: number): void {
  const cfg = HookConfig;
  const closesAt = opensAt + cfg.windowMs;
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
  let chains = 0, presses = 0, empty = 0, missed = 0, bright = 0;
  // A chain needs the longer of chainMs and the last one's own time.
  let needMs = cfg.chainMs;
  while (ts.isRunning && Date.now() + needMs <= closesAt) {
    presses++;
    const t0 = Date.now();
    const r = hookPressChain(ts, head, avoid);
    needMs = Math.max(cfg.chainMs, Date.now() - t0);
    if (!r.ok) { break; }
    if (r.linked.length > 0) {
      chains++;
      for (let j = 0; j < r.linked.length; j++) { recent.push({p: hookCentre(r.linked[j]), at: Date.now()}); }
      logDebug(Log.Skill.HookChain, { chain: chains, lit: r.lit, median: r.median,
        head: [Math.round(head.x), Math.round(head.y)], leftMs: closesAt - Date.now() });
    } else if (r.head && hookDist(r.head, head) > cfg.pressReach) {
      missed++;
    } else if (r.median >= cfg.litDimV) {
      bright++;
    } else {
      empty++;
    }
    // The head moves as it grows: press where this scan saw it next time.
    if (r.head) { head = r.head; }
  }
  // missed: the press was off the head; bright: a flash hid the lit Hooks;
  // empty: fewer than two lit Hooks.
  logInfo(Log.Skill.HookWindow, { open: false, chains: chains, presses: presses,
    missed: missed, bright: bright, empty: empty });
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
    if (gHook.shotPath) { saveImage(img, gHook.shotPath); gHook.shotPath = null; }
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
