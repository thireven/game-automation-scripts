// FB Cpt Hook — a burst, then a short window of chains into his big head.
//
// After the cut-in the game leaves a big Hook head on the board, and for about
// 1.8s any Hook links to it from anywhere. Each chain sets off a burst and grows
// the head, so the count of chains matters, not their length: the window is
// spent on short chains drawn from the head to two Hooks anywhere on the board
// (`hooksPerChain`).
//
// Two things are read, both off the board scan's own frame (`watchScan`):
// - The head: the biggest patch of his skin colour (`hookReadFrame`). A small
//   Hook's face is a tenth of its patch.
// - The small Hooks: the game dims every tsum but his in the window, so they
//   are the clusters still lit (`hookLitClusters`; on a device, ~110-200 against
//   ~50). On a frame a burst lights up whole, the cluster whose members show his
//   face, else where Hooks were last seen, else their colour (`hookTrackCluster`).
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
  /** A chain starts only with this much of the window left: 3 touch events and a release. */
  chainMs: 60,
  /** Hooks in each chain after the head. 2 makes 3-chains, the game's usual minimum. */
  hooksPerChain: 2,
  /** Chains drawn off one scan before looking again: bursts move the board. */
  chainsPerScan: 3,
  /** Board points this close to the head are the head itself (eyes, hook). */
  headClear: 34,
  /** A point within this of a skin cell shows a face. */
  faceReach: 7,
  /** Share of a cluster's members that must show a face before the tap. */
  faceShareMin: 0.4,
  /** A point this close to a last-seen Hook is that Hook. */
  trackReach: 9,
  /** A Hook just linked is still clearing for this long; not linked again. */
  linkedMs: 900,
  /** Fallback colour match: farthest a cluster may be (chroma plane) to be his. */
  colorReach: 25,
  /**
   * The window's dim: a board whose median cluster value (the scan's `v`) is
   * under `litDimV` is dimmed, and a cluster at `litMinV` and `litRatio` times
   * that median or more is lit, so his. Device logs: dimmed ~40-60, Hooks 110-200.
   */
  litDimV: 90,
  litMinV: 100,
  litRatio: 1.8,
  /**
   * A lit cluster is his only this near his hue before the tap (0-180 scale):
   * a burst's sparkle lights teal and violet clusters too. Device: Hooks read
   * 2-15 before the tap, 6-9 lit.
   */
  litHueReach: 20,
  /** His hue when no cluster was found before the tap. */
  litHueDefault: 9,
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
  /** Hook centres last seen (square units). */
  known: [] as Point[],
  /** The Hooks' cluster colour (HSV as published by the scan), null until known. */
  color: null as Color | null,
  /** His cluster's hue before the tap, for `litHueReach`; -1 for not found. */
  hue: -1,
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

/** Whether a skin cell lies within `faceReach` of a square point. */
function hookShowsFace(look: HookLook, p: Point): boolean {
  const step = HookConfig.gridStep;
  const reach = HookConfig.faceReach;
  const r0 = Math.max(0, Math.floor((p.y - reach) / step));
  const r1 = Math.min(look.rows - 1, Math.floor((p.y + reach) / step));
  const c0 = Math.max(0, Math.floor((p.x - reach) / step));
  const c1 = Math.min(look.cols - 1, Math.floor((p.x + reach) / step));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (look.skin[r * look.cols + c]) { return true; }
    }
  }
  return false;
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

/** The cluster whose members show his face, or '' for none (an undimmed board). */
function hookFaceCluster(board: BoardPoint[], look: HookLook): string {
  const groups = hookGroups(board);
  let best = '', bestShare = HookConfig.faceShareMin;
  for (const idx in groups) {
    const g = groups[idx];
    if (g.length < 2) { continue; }
    let faces = 0;
    for (let i = 0; i < g.length; i++) {
      if (hookShowsFace(look, hookCentre(g[i]))) { faces++; }
    }
    if (faces / g.length >= bestShare) { bestShare = faces / g.length; best = idx; }
  }
  return best;
}

/** HSV (as `Tsum.boardClusters`) to the chroma plane, for a distance. */
function hookChroma(hsv: Color): Point & {v: number} {
  const a = hsv.b * Math.PI / 90;
  return {x: hsv.g * Math.cos(a), y: hsv.g * Math.sin(a), v: hsv.r};
}

/** On a dimmed board, the clusters still lit: his. Empty on an undimmed one. */
function hookLitClusters(ts: Tsum, board: BoardPoint[]): string[] {
  const cfg = HookConfig;
  const groups = hookGroups(board);
  const vs: {idx: string, v: number}[] = [];
  // Per tsum, not per cluster: a split lit cluster must not move the median.
  const perTsum: number[] = [];
  for (const idx in groups) {
    const c = ts.boardClusters[+idx];
    if (!c) { continue; }
    vs.push({idx: idx, v: c.r});
    for (let i = 0; i < groups[idx].length; i++) { perTsum.push(c.r); }
  }
  if (vs.length < 3) { return []; }
  perTsum.sort(function(a, b) { return a - b; });
  const median = perTsum[perTsum.length >> 1];
  if (median >= cfg.litDimV) { return []; }
  const floor = Math.max(cfg.litMinV, median * cfg.litRatio);
  const hue = gHook.hue >= 0 ? gHook.hue : cfg.litHueDefault;
  return vs.filter(function(x) {
    const d = Math.abs(ts.boardClusters[+x.idx].b - hue) % 180;
    return x.v >= floor && Math.min(d, 180 - d) <= cfg.litHueReach;
  }).map(function(x) { return x.idx; });
}

/**
 * The cluster that is Hook on a scan not dimmed: the one showing his face, else
 * most members where Hooks were last seen, else nearest their colour. '' for none.
 */
function hookTrackCluster(ts: Tsum, board: BoardPoint[], look: HookLook | null): string {
  const cfg = HookConfig;
  const face = look ? hookFaceCluster(board, look) : '';
  if (face !== '') { return face; }
  const groups = hookGroups(board);
  let best = '', bestVotes = 0;
  for (const idx in groups) {
    let votes = 0;
    for (let i = 0; i < groups[idx].length; i++) {
      const c = hookCentre(groups[idx][i]);
      for (let j = 0; j < gHook.known.length; j++) {
        if (hookDist(c, gHook.known[j]) <= cfg.trackReach) { votes++; break; }
      }
    }
    if (votes > bestVotes) { bestVotes = votes; best = idx; }
  }
  if (bestVotes >= Math.min(2, gHook.known.length) && bestVotes > 0) { return best; }
  if (gHook.color) {
    const want = hookChroma(gHook.color);
    let bestD = cfg.colorReach;
    best = '';
    for (let i = 0; i < ts.boardClusters.length; i++) {
      const c = hookChroma(ts.boardClusters[i]);
      const d = Math.sqrt((c.x - want.x) * (c.x - want.x) + (c.y - want.y) * (c.y - want.y)
        + (c.v - want.v) * (c.v - want.v));
      if (d < bestD && groups[String(i)]) { bestD = d; best = String(i); }
    }
    if (best !== '') { return best; }
  }
  return '';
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

/** The window: short chains of Hooks through the head until it closes. */
function hookPlayWindow(ts: Tsum, opensAt: number): void {
  const cfg = HookConfig;
  const closesAt = opensAt + cfg.windowMs;
  let head = gHook.look!.head!;
  const linked: {p: Point, at: number}[] = [];
  let chains = 0, scans = 0, lost = 0, lit = 0;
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
    let idxs = hookLitClusters(ts, free);
    if (idxs.length > 0) {
      lit++;
    } else {
      const idx = hookTrackCluster(ts, free, look);
      if (idx === '') { lost++; continue; }
      idxs = [idx];
      // Only an undimmed colour: the lit one reads differently.
      gHook.color = ts.boardClusters[+idx] || gHook.color;
    }
    const hooks = free.filter(function(p) { return idxs.indexOf(p.tsumIdx) >= 0; });
    if (hooks.length === 0) { lost++; continue; }
    gHook.known = hooks.map(hookCentre);
    // Far ones first: each burst clears round the head.
    hooks.sort(function(a, b) { return hookDist(hookCentre(b), head) - hookDist(hookCentre(a), head); });
    const headPt: BoardPoint = {tsumIdx: idxs[0], x: head.x - Config.tsumWidth / 2, y: head.y - Config.tsumWidth / 2};
    for (let i = 0, drawn = 0; i < hooks.length && drawn < cfg.chainsPerScan; i += cfg.hooksPerChain, drawn++) {
      if (Date.now() + cfg.chainMs > closesAt) { break; }
      // From the head: no distance limit in the window, so any Hooks follow it.
      // A shorter chain (head and one Hook) is not proven to count.
      if (i + cfg.hooksPerChain > hooks.length) { break; }
      const path: BoardPoint[] = [headPt];
      for (let j = 0; j < cfg.hooksPerChain; j++) { path.push(hooks[i + j]); }
      const pauses = ts.pauses;
      ts.linkTsums(path);
      if (ts.pauses !== pauses) { return; }
      chains++;
      for (let j = 0; j < path.length; j++) {
        if (path[j] !== headPt) { linked.push({p: hookCentre(path[j]), at: Date.now()}); }
      }
      logDebug(Log.Skill.HookChain, { chain: chains, hooks: path.length - 1,
        head: [Math.round(head.x), Math.round(head.y)], leftMs: closesAt - Date.now() });
    }
  }
  logInfo(Log.Skill.HookWindow, { open: false, chains: chains, scans: scans, litScans: lit, lostScans: lost });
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
  // Which cluster is Hook, off an undimmed board just before the tap.
  beforeActivate: function(ts) {
    gHook.known = [];
    gHook.color = null;
    gHook.hue = -1;
    const board = hookScan(ts);
    const idx = gHook.look ? hookFaceCluster(board, gHook.look) : '';
    if (idx !== '') {
      gHook.known = board.filter(function(p) { return p.tsumIdx === idx; }).map(hookCentre);
      gHook.color = ts.boardClusters[+idx] || null;
      gHook.hue = gHook.color ? gHook.color.b : -1;
    }
    logDebug(Log.Skill.HookFound, { cluster: idx, hooks: gHook.known.length });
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
