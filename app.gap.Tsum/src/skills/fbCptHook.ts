// FB Cpt Hook — a burst, then a short window of chains into his big head.
//
// After the cut-in the game leaves a big Hook head on the board, and for about
// 1.8s any Hook links to it from anywhere. Each chain sets off a burst and grows
// the head, so the count of chains matters, not their length: the window is
// spent on short 3-chains of the head and two Hooks anywhere on the board.
// Which order the game takes (Hook-head-Hook or head-Hook-Hook) is measured: the
// first chains of each window read the game's chain counter, and the rest use
// the order that registered more.
//
// Two things are read off the board scan's own frame (`watchScan`) and clusters:
// - The head: the biggest patch of his skin colour (`hookReadFrame`). A small
//   Hook's face is a tenth of its patch.
// - The small Hooks: by their own colour signature, never learned per round
//   (`hookClusters`). The game dims every tsum but his in the window, so on a
//   dimmed board they are the clusters still lit at his hue; on a board a burst
//   lit whole, the clusters at his undimmed hue and saturation. Nothing that
//   fails both is chained: a drag into another kind only wastes the window.
//
// Each touch is held a display frame (`hookDraw`): at 10ms a point the game
// reads every other one, and a 3-point chain loses its middle Hook.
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
  /** A chain starts only with this much of the window left: grab, 3 dwells, release. */
  chainMs: 120,
  /** Hooks in each chain beside the head. 2 makes 3-chains, the game's usual minimum. */
  hooksPerChain: 2,
  /** The drag: each point held past one 60fps frame (16.7ms), as Cinderella's. */
  grabMs: 30,
  dwellMs: 20,
  releaseMs: 20,
  /**
   * Chains drawn with each order first in a window, reading the game's chain
   * counter before the release (~60ms settle and the read): the order whose
   * count was higher plays the rest. Hook-first goes first: it is the order
   * that registered chains on the device before.
   */
  probeEach: 1,
  /** Chains drawn off one scan before looking again: bursts move the board. */
  chainsPerScan: 3,
  /** Board points this close to the head are the head itself (eyes, hook). */
  headClear: 34,
  /** A point this close to a Hook just linked is that Hook. */
  trackReach: 9,
  /** A Hook just linked is still clearing for this long; not linked again. */
  linkedMs: 900,
  /**
   * His colour as the scan's clusters read it (h 0-180, s, v), off device logs.
   * Dimmed board (median value under `litDimV`): his clusters stay lit, h 7-10,
   * s 80-120, v 100-205, against ~40-60 for the rest. `litMinV` and `litRatio`
   * times the median set the lit floor. Undimmed: h 8-21, s 29-66, v 159-198
   * (fever tints it); the lion and coins share the hue at s ~90+.
   */
  litDimV: 90,
  litMinV: 100,
  litRatio: 1.8,
  /** Cap on the ratio floor: a partly flashed board must not lift it past lit Hooks. */
  litMaxFloor: 120,
  litHue: 9,
  litHueReach: 13,
  /** Lit Hooks read s 80-120; the dimmed lion at his hue s 139+. */
  litMaxS: 130,
  plainHue: 12,
  plainHueReach: 10,
  plainMinS: 25,
  plainMaxS: 70,
  plainMinV: 130,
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
 * The clusters that are Hook on this scan, by his colour (see `litDimV`), and
 * whether the board read dimmed. Empty when none match.
 */
function hookClusters(ts: Tsum, board: BoardPoint[]): {idxs: string[], dimmed: boolean} {
  const cfg = HookConfig;
  const groups = hookGroups(board);
  // Median value per tsum, not per cluster, over the tsums not at his hue: a
  // scan mostly of lit Hooks must still read dimmed.
  const perTsum: number[] = [];
  for (const idx in groups) {
    const c = ts.boardClusters[+idx];
    if (!c || hookHueDist(c.b, cfg.litHue) <= cfg.litHueReach) { continue; }
    for (let i = 0; i < groups[idx].length; i++) { perTsum.push(c.r); }
  }
  if (perTsum.length === 0) { return {idxs: [], dimmed: false}; }
  perTsum.sort(function(a, b) { return a - b; });
  const median = perTsum[perTsum.length >> 1];
  const dimmed = median < cfg.litDimV;
  const floor = Math.max(cfg.litMinV, Math.min(median * cfg.litRatio, cfg.litMaxFloor));
  const idxs: string[] = [];
  for (const idx in groups) {
    const c = ts.boardClusters[+idx];
    if (!c) { continue; }
    const his = dimmed
      ? c.r >= floor && c.g <= cfg.litMaxS && hookHueDist(c.b, cfg.litHue) <= cfg.litHueReach
      : hookHueDist(c.b, cfg.plainHue) <= cfg.plainHueReach
        && c.g >= cfg.plainMinS && c.g <= cfg.plainMaxS && c.r >= cfg.plainMinV;
    if (his) { idxs.push(idx); }
  }
  return {idxs: idxs, dimmed: dimmed};
}

// ---- Choreography ---------------------------------------------------------

/** One scan with the frame read alongside it. */
function hookScan(ts: Tsum): BoardPoint[] {
  gHook.capture = true;
  gHook.look = null;
  try {
    return ts.scanBoardQuick();
  } finally {
    gHook.capture = false;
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

/** Counter reads summed, an unread one as 0. */
function hookProbeScore(reads: (number | null)[]): number {
  let sum = 0;
  for (let i = 0; i < reads.length; i++) { sum += reads[i] || 0; }
  return sum;
}

/**
 * Draws one chain, each point held a frame. With `count`, reads the game's
 * chain counter before the release and returns it (null: unread). Returns
 * false if a pause cut the drag.
 */
function hookDraw(ts: Tsum, path: BoardPoint[], count: boolean): number | null | false {
  const cfg = HookConfig;
  if (!ts.mayTouchBoard()) { return false; }
  const pauses = ts.pauses;
  let x = 0, y = 0;
  let registered: number | null = null;
  for (let i = 0; i < path.length; i++) {
    x = Math.floor(ts.playOffsetX + (path[i].x + Config.tsumWidth / 2) * ts.playWidth / ts.playResizeWidth);
    y = Math.floor(ts.playOffsetY + (path[i].y + Config.tsumWidth / 2) * ts.playHeight / ts.playResizeHeight);
    if (i === 0) { tapDown(x, y, cfg.grabMs); } else { moveTo(x, y, cfg.dwellMs); }
    if (ts.pauses !== pauses) { break; }
  }
  if (count && ts.pauses === pauses) {
    ts.sleep(ChainCounterConfig.settleMs);
    registered = chainCounterRead(ts, chainRouteCentres(path)).value;
  }
  tapUp(x, y, cfg.releaseMs);
  return ts.pauses === pauses ? registered : false;
}

/** The window: short chains of the head and two Hooks until it closes. */
function hookPlayWindow(ts: Tsum, opensAt: number): void {
  const cfg = HookConfig;
  const closesAt = opensAt + cfg.windowMs;
  let head = gHook.look!.head!;
  const linked: {p: Point, at: number}[] = [];
  let chains = 0, scans = 0, lost = 0, lit = 0;
  // Counter reads per order: [Hook first, head first].
  const probes: (number | null)[][] = [[], []];
  let headFirst = false;
  while (ts.isRunning && Date.now() + cfg.chainMs <= closesAt) {
    const board = hookScan(ts);
    scans++;
    const look = gHook.look as HookLook | null;
    if (look && look.head) { head = look.head; }
    const now = Date.now();
    const free = board.filter(function(p) {
      const c = hookCentre(p);
      if (hookDist(c, head) <= cfg.headClear) { return false; }
      for (let i = 0; i < linked.length; i++) {
        if (now - linked[i].at < cfg.linkedMs && hookDist(c, linked[i].p) <= cfg.trackReach) { return false; }
      }
      return true;
    });
    const found = hookClusters(ts, free);
    const hooks = free.filter(function(p) { return found.idxs.indexOf(p.tsumIdx) >= 0; });
    if (hooks.length < cfg.hooksPerChain) { lost++; continue; }
    if (found.dimmed) { lit++; }
    // Far ones first: each burst clears round the head.
    hooks.sort(function(a, b) { return hookDist(hookCentre(b), head) - hookDist(hookCentre(a), head); });
    const headPt: BoardPoint = {tsumIdx: hooks[0].tsumIdx, x: head.x - Config.tsumWidth / 2, y: head.y - Config.tsumWidth / 2};
    for (let i = 0, drawn = 0; i < hooks.length && drawn < cfg.chainsPerScan; i += cfg.hooksPerChain, drawn++) {
      if (Date.now() + cfg.chainMs > closesAt) { break; }
      // No distance limit in the window: any two Hooks will do. A shorter chain (head and one Hook) is not proven to count.
      if (i + cfg.hooksPerChain > hooks.length) { break; }
      // Probe each order `probeEach` times, Hook first first; then the better one.
      const probing = probes[0].length < cfg.probeEach || probes[1].length < cfg.probeEach;
      if (probing) { headFirst = probes[0].length >= cfg.probeEach; }
      const path: BoardPoint[] = headFirst
        ? [headPt, hooks[i], hooks[i + 1]]
        : [hooks[i], headPt, hooks[i + 1]];
      const got = hookDraw(ts, path, probing);
      if (got === false) { return; }
      chains++;
      if (probing) {
        probes[headFirst ? 1 : 0].push(got);
        logInfo(Log.Skill.HookProbe, { headFirst: headFirst, registered: got, planned: path.length });
        if (probes[0].length >= cfg.probeEach && probes[1].length >= cfg.probeEach) {
          headFirst = hookProbeScore(probes[1]) > hookProbeScore(probes[0]);
        }
      }
      for (let j = 0; j < path.length; j++) {
        if (path[j] !== headPt) { linked.push({p: hookCentre(path[j]), at: Date.now()}); }
      }
      logDebug(Log.Skill.HookChain, { chain: chains, hooks: path.length - 1,
        head: [Math.round(head.x), Math.round(head.y)], leftMs: closesAt - Date.now() });
    }
  }
  logInfo(Log.Skill.HookWindow, { open: false, chains: chains, scans: scans, litScans: lit,
    lostScans: lost, headFirst: headFirst, probes: probes });
}

registerSkill({
  types: [SkillType.FBCptHook],
  // The skill's own scans keep two more colours: the window spends Hooks two a
  // chain, and the smallest cluster past the slots is not on the board at all.
  extraClusterSlots: function() {
    return gHook.capture ? 2 : 0;
  },
  // Reads the frame only while the choreography asks (`gHook.capture`).
  watchScan: function(_ts, img) {
    if (gHook.capture) { gHook.look = hookReadFrame(img); }
    return false;
  },
  // How many Hooks the board holds before the tap: the log's check on the
  // colour signature against an undimmed board.
  beforeActivate: function(ts) {
    const board = hookScan(ts);
    const found = hookClusters(ts, board);
    logDebug(Log.Skill.HookFound, { clusters: found.idxs, dimmed: found.dimmed,
      hooks: board.filter(function(p) { return found.idxs.indexOf(p.tsumIdx) >= 0; }).length });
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
