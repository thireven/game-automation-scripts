// ---------------------------------------------------------------------------
// The game process's health, for the logs: how it last exited, and how it is
// doing round by round.
//
// `app.exit` is Android's own record of the game's last death (`dumpsys
// activity exit-info`): a native crash, the low-memory killer, a force-stop.
// It is read whenever the game is found dead and logged once per new record,
// with the crash buffer's lines for a crash.
//
// `app.health` is one line per round: the frame rate mid-round (SurfaceFlinger's
// frame times for the game's surface), and at game over its memory, threads,
// CPU share and age. Players report the frame rate sinking over hours until a
// relaunch restores it; this is what shows which of those grows with it.
//
// Read-only shell calls, all as the shell user; none needs root.
// ---------------------------------------------------------------------------

/** How far into a round the frame rate is sampled: past the opening, mid-play. */
const HealthFpsAtMs = 20000;
/** Crash buffer lines kept with an `app.exit`, and how long before the exit they may be. */
const ExitCrashLines = 60;
const ExitCrashWindowMs = 30000;
/** Clock ticks per second in `/proc/<pid>/stat` (USER_HZ, 100 on every Android). */
const ProcTicksPerSec = 100;

/** One `ApplicationExitInfo` record, as `dumpsys activity exit-info` prints it. */
interface GameExit {
  at: string;
  pid: number;
  reason: string;
  subreason: string;
  status: number;
  importance: number;
  pss: string;
  rss: string;
  description: string;
}

/** The game process's newest exit record, or null when there is none or the shell cannot say. */
function lastGameExit(pkg: string): GameExit | null {
  let dump: string;
  try {
    dump = execute('dumpsys activity exit-info ' + pkg);
  } catch (e) {
    return null;
  }
  let newest: GameExit | null = null;
  // One `key=value` per line; `#0` is each uid's newest, but the game's
  // webview sandbox has its own uid, so every record is read and the newest kept.
  for (const block of dump.split(/ApplicationExitInfo #\d+:/).slice(1)) {
    const f: { [key: string]: string } = {};
    for (const line of block.split('\n')) {
      const m = /^\s*(\w+)=(.*)$/.exec(line);
      if (m !== null && !(m[1] in f)) {
        f[m[1]] = m[2].trim();
      }
    }
    if (f.process !== pkg || !f.timestamp) {
      continue;
    }
    if (newest === null || f.timestamp > newest.at) {
      // "2 (SIGNALED)" -> "SIGNALED"
      const named = (v: string) => { const n = /\((.*)\)/.exec(v || ''); return n ? n[1] : v || ''; };
      newest = {
        at: f.timestamp,
        pid: parseInt(f.pid, 10) || 0,
        reason: named(f.reason),
        subreason: named(f.subreason),
        status: parseInt(f.status, 10) || 0,
        importance: parseInt(f.importance, 10) || 0,
        pss: f.pss || '',
        rss: f.rss || '',
        description: f.description === 'null' ? '' : f.description || '',
      };
    }
  }
  return newest;
}

/** Whether an exit was the game failing rather than being stopped. */
function exitIsCrash(exit: GameExit): boolean {
  return exit.reason === 'CRASH' || exit.reason === 'CRASH_NATIVE' || exit.reason === 'ANR'
    || exit.reason === 'INITIALIZATION_FAILURE'
    // A signal of its own (11 SIGSEGV, 6 SIGABRT, 7 SIGBUS, 4 SIGILL), not a kill (9).
    || (exit.reason === 'SIGNALED' && exit.status !== 9);
}

/**
 * The crash buffer's lines from just before `at` ("YYYY-MM-DD HH:MM:SS.mmm",
 * device time), newest last. `-v time` stamps lines "MM-DD HH:MM:SS", so the
 * window is compared as text (a year boundary is the one thing it misses).
 */
function crashLinesBefore(at: string): string[] {
  // Both clocks are the device's local time, so the sums are done as if UTC.
  const end = Date.parse(at.substring(0, 19).replace(' ', 'T') + 'Z');
  if (isNaN(end)) {
    return [];
  }
  const stamp = (ms: number) => new Date(ms).toISOString().substring(5, 19).replace('T', ' ');
  const from = stamp(end - ExitCrashWindowMs);
  const to = stamp(end + 2000);
  let out: string;
  try {
    out = execute('logcat -b crash -d -v time -t 400');
  } catch (e) {
    return [];
  }
  const lines: string[] = [];
  for (const line of out.split('\n')) {
    const t = line.substring(0, 14);
    if (t >= from && t <= to) {
      lines.push(line.substring(0, 240));
    }
  }
  return lines.slice(-ExitCrashLines);
}

/**
 * Log the game's newest exit record if it is one not logged yet. `seen` says
 * where the script noticed: `run` (the last death before this run), `launch`,
 * `restart` (`catchUpBoot`), `round` (`loseRound`). A crash is a warning and
 * carries the crash buffer; a stop or a kill at run start is info.
 */
Tsum.prototype.checkGameExit = function(seen: string) {
  const exit = lastGameExit(GamePackages[this.gameBuild()]);
  if (exit === null || exit.at === this.gameExitSeen) {
    return;
  }
  this.gameExitSeen = exit.at;
  const crash = exitIsCrash(exit);
  const data: { [key: string]: unknown } = { seen: seen, crash: crash, ...exit };
  if (crash) {
    data.crashLog = crashLinesBefore(exit.at);
  }
  // A force-stop the script made is routine; so is the record left before the run.
  if (seen === 'run' || exit.reason === 'USER REQUESTED' || exit.reason === 'USER_REQUESTED') {
    logInfo(Log.App.Exit, 'The game last exited: ' + exit.reason, data);
  } else {
    logWarn(Log.App.Exit, 'The game died: ' + exit.reason, data);
  }
};

/** The game's main process: its pid, start time and CPU time so far (`/proc/<pid>/stat`). */
interface GameStat {
  pid: number;
  /** Start time in clock ticks since boot (field 22): with `pid`, names the process. */
  start: string;
  /** utime + stime, in clock ticks. */
  cpuTicks: number;
}

function gameStat(build: GameBuild): GameStat | null {
  try {
    const pids = execute('pidof ' + GamePackages[build]).trim().split(/\s+/)
      .filter(function(p) { return /^\d+$/.test(p); })
      .map(function(p) { return parseInt(p, 10); });
    if (pids.length === 0) {
      return null;
    }
    const pid = Math.min.apply(null, pids);
    const stat = execute('cat /proc/' + pid + '/stat');
    // Fields after the parenthesised name: utime 14, stime 15, starttime 22.
    const f = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    const start = f[19];
    if (!start || !/^\d+$/.test(start)) {
      return null;
    }
    return { pid: pid, start: start, cpuTicks: (parseInt(f[11], 10) || 0) + (parseInt(f[12], 10) || 0) };
  } catch (e) {
    return null;
  }
}

/** A round's mid-play sample, logged at game over. */
interface RoundHealth {
  sampled: boolean;
  /** Frames per second mid-round, and how many frames it was measured over; 0 when unread. */
  fps: number;
  frames: number;
  /** The game's CPU use from round start to the sample, % of one core; -1 when unread. */
  cpuPct: number;
  /** The process and its CPU time at round start. */
  base: GameStat | null;
  baseAt: number;
}

/** The game's SurfaceFlinger layer, per process: its name changes with the Android version. */
let gameLayer = { process: '', name: '' };

function gameLayerName(pkg: string, process: string): string {
  if (gameLayer.process === process && gameLayer.name !== '') {
    return gameLayer.name;
  }
  let name = '';
  try {
    // The game draws into a SurfaceView; on Android 12+ the buffers go to its (BLAST) child.
    const layers = execute('dumpsys SurfaceFlinger --list').split('\n')
      .map(function(l) { return l.trim(); })
      .filter(function(l) { return l.indexOf('SurfaceView[' + pkg + '/') === 0; });
    name = layers.find(function(l) { return l.indexOf('(BLAST)') !== -1; }) || layers[0] || '';
  } catch (e) {
    name = '';
  }
  gameLayer = { process: process, name: name };
  return name;
}

/**
 * Frames per second over the game's last ~127 frames, from the present times
 * `dumpsys SurfaceFlinger --latency` keeps; 0 when it cannot be read.
 */
function gameFps(build: GameBuild, process: string): { fps: number; frames: number } {
  const layer = gameLayerName(GamePackages[build], process);
  if (layer === '') {
    return { fps: 0, frames: 0 };
  }
  let out: string;
  try {
    out = execute("dumpsys SurfaceFlinger --latency '" + layer + "'");
  } catch (e) {
    return { fps: 0, frames: 0 };
  }
  const presents: number[] = [];
  // Line 1 is the refresh period; then "desired present acquired" in ns. A
  // frame not yet shown has 0 or INT64_MAX for present.
  for (const line of out.split('\n').slice(1)) {
    const f = line.trim().split(/\s+/);
    if (f.length !== 3) {
      continue;
    }
    const present = Number(f[1]);
    if (present > 0 && present < 9e18) {
      presents.push(present);
    }
  }
  if (presents.length < 10) {
    return { fps: 0, frames: presents.length };
  }
  const spanNs = presents[presents.length - 1] - presents[0];
  const fps = spanNs > 0 ? (presents.length - 1) / (spanNs / 1e9) : 0;
  return { fps: Math.round(fps * 10) / 10, frames: presents.length };
}

/** Called each play-loop turn: samples the round's frame rate and CPU share once, `HealthFpsAtMs` in. */
Tsum.prototype.sampleRoundHealth = function() {
  if (this.roundHealth.sampled || this.roundStartedAt === 0
      || Date.now() - this.roundStartedAt < HealthFpsAtMs) {
    return;
  }
  this.roundHealth.sampled = true;
  const build = this.gameBuild();
  const stat = gameStat(build);
  if (stat === null) {
    return;
  }
  const process = stat.pid + '/' + stat.start;
  const fps = gameFps(build, process);
  this.roundHealth.fps = fps.fps;
  this.roundHealth.frames = fps.frames;
  const base = this.roundHealth.base;
  if (base !== null && base.pid === stat.pid && base.start === stat.start) {
    const secs = (Date.now() - this.roundHealth.baseAt) / 1000;
    this.roundHealth.cpuPct = secs > 0
      ? Math.round((stat.cpuTicks - base.cpuTicks) / ProcTicksPerSec / secs * 100) : 0;
  }
};

/** At round start: forget the last round's sample and take the CPU baseline. */
Tsum.prototype.resetRoundHealth = function() {
  this.roundHealth = {
    sampled: false, fps: 0, frames: 0, cpuPct: -1,
    base: gameStat(this.gameBuild()), baseAt: Date.now(),
  };
};

/** `dumpsys meminfo`'s App Summary rows, in KB; missing rows are left out. */
function gameMemory(pkg: string): { [row: string]: number } {
  const mem: { [row: string]: number } = {};
  let out: string;
  try {
    out = execute('dumpsys meminfo ' + pkg);
  } catch (e) {
    return mem;
  }
  const rows: [string, RegExp][] = [
    ['pssKb', /TOTAL PSS:\s+(\d+)/],
    ['rssKb', /TOTAL RSS:\s+(\d+)/],
    ['javaKb', /Java Heap:\s+(\d+)/],
    ['nativeKb', /Native Heap:\s+(\d+)/],
    ['graphicsKb', /Graphics:\s+(\d+)/],
  ];
  for (const [key, re] of rows) {
    const m = re.exec(out);
    if (m !== null) {
      mem[key] = parseInt(m[1], 10);
    }
  }
  return mem;
}

/** One `/proc/<file>` field's number (`Threads:`, `MemAvailable:`), or -1. */
function procField(path: string, field: string): number {
  try {
    const m = new RegExp('^' + field + ':\\s+(\\d+)', 'm').exec(execute('cat ' + path));
    return m !== null ? parseInt(m[1], 10) : -1;
  } catch (e) {
    return -1;
  }
}

/** At game over: log the round's `app.health` line. About 200 ms, nearly all `dumpsys meminfo`. */
Tsum.prototype.logRoundHealth = function() {
  const build = this.gameBuild();
  const stat = gameStat(build);
  if (stat === null) {
    return;
  }
  const startedAt = gameStartedAt(build);
  logInfo(Log.App.Health, 'Game health this round', {
    round: this.roundNumber,
    fps: this.roundHealth.fps,
    frames: this.roundHealth.frames,
    cpuPct: this.roundHealth.cpuPct,
    ...gameMemory(GamePackages[build]),
    threads: procField('/proc/' + stat.pid + '/status', 'Threads'),
    memAvailKb: procField('/proc/meminfo', 'MemAvailable'),
    processAgeMin: startedAt > 0 ? Math.round((Date.now() - startedAt) / 60000) : -1,
  });
};
