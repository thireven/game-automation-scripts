// The Tsum object itself: the world one run is played in, and the wrappers
// every other file reaches the device through.
//
// What is left here is what nothing else can be written without -- the fields,
// the screen geometry `init` works out, the capture and touch wrappers, and the
// two conversions between the coordinates the tables are written in and the
// pixels the host wants. This file used to be all of it; the work now lives in
// the eight it was split into, which reopen this prototype:
//
//   src/waits.ts         sleep, settleScreen, settleBoard, mayContinue
//   src/appLifecycle.ts  is the game in front, and getting it there
//   src/board.ts         reading the board, and drawing chains on it
//   src/play.ts          playing one round, start to game over
//   src/mail.ts          the mailbox chore
//   src/hearts.ts        the send-hearts chore, and the record it keeps
//   src/levelCap.ts      the level-cap sweep
//   src/boxes.ts         the Box Buying chore
//
// Plenty of others reopen it too -- fever.ts, lorcana.ts, dialogs.ts,
// corpus.ts, roundStats.ts, walkthrough.ts, clickAssist.ts and the skills --
// but those were never part of this file. `interface Tsum` in globals.d.ts is
// the whole list, grouped by the file that implements each member.
//
// Every `Tsum.prototype.NAME = function` assignment, here and there, is declared
// in `interface Tsum` (globals.d.ts), which merges with the class below. That is
// what types `this` and the parameters inside one -- they need no annotations of
// their own.
//
// A class rather than a constructor function purely so `new Tsum(...)` has a
// construct signature and `Tsum.prototype` is typed; the field declarations
// below emit nothing at all.

class Tsum {
  debug: boolean;
  autoLaunch: boolean;
  isRunning: boolean;
  /**
   * An injected finger is down: between `tapDown` and the `tapUp` that ends
   * it. Once the run is stopped a gesture not yet begun never starts, but one
   * already begun is finished, so no finger is left resting on the game.
   */
  gestureOpen: boolean;
  /** Epoch ms of the last touch a wrapper below sent; 0 for none yet. */
  touchedAt: number;
  /** Epoch ms `linkTsums` last released a chain; 0 for none yet. */
  dragReleasedAt: number;
  /** Circles the last scan left out as still clearing (`fluxDrop`), as board points. */
  boardClearing: BoardPoint[];
  /** When the last board scan ran, and how many tsums it kept. */
  boardSeenAt: number;
  boardSeenTsums: number;
  /** While set, scans leave out tsums the ledger says are still clearing. */
  fluxFilter: boolean;
  /** Epoch ms `settleScreen` last watched the screen move and then hold still; 0 for never. */
  screenStillAt: number;
  /** Trace frame id of the latest play-square capture; 0 when it was not sent. */
  squareFrame: number;
  /**
   * A level-cap sweep asked for from the settings page is waiting for its turn.
   * Raised by `queueUnlockSweep` (src/index.ts), lowered when the sweep takes
   * its turn. The chores read it through `mayContinue()` and hand the loop back
   * at their next step; the play task reads it before starting a round.
   */
  yieldAsked: boolean;
  isStartupPhase: boolean;
  /**
   * The boot phase: from a launch to the hub (appLifecycle.ts).
   * Narrower than `isStartupPhase`, which lasts until the friend page. 0 when
   * not booting.
   */
  bootStartedAt: number;
  /** When the boot phase gives up and unknown screens are handled as usual again. */
  bootUntil: number;
  /** The game process start whose boot phase ended; `catchUpBoot` won't restart it. */
  bootDoneFor: number;
  runTimes: number;
  /**
   * The short name of the tsum currently selected in game, or '' when nothing
   * in the library matched it confidently. Written by identifyMyTsum(), read by
   * writeRoundStats() for the CSV's `tsum` column.
   *
   * Deliberately not per-round state: the selection belongs to the account, the
   * script never changes it, and it is read on the pre-round screen -- which
   * happens *before* beginRoundStats(), so a field that reset per round would
   * be wiped between the reading and the row it belongs on.
   */
  myTsum: string;
  /** `myTsum`'s full name as the game build prints it ('' with it). */
  myTsumName: string;
  /**
   * Every pre-round icon this run that the library could not name, one per
   * distinct icon, with what the user picked for it (`identifyMyTsum`).
   */
  myTsumUnknowns: MyTsumUnknown[];
  /** The one on screen now, which the Quick Bar asks about; null once one is named. */
  myTsumAsk: MyTsumUnknown | null;
  /** The icon the last `mytsum-*.png` shot is of (`[]` unreadable), so a stretch takes one. */
  myTsumLastShot: number[] | null;
  /** That shot's path. */
  myTsumShotPath: string;
  myTsumShots: number;
  myTsumColor: Color | null;
  myTsumIdx: number;
  boardClusters: Color[];
  boardClusterSizes: number[];
  boardScaleReads: number[];
  boardScaleTrend: number;
  edgeWashBackoffUntil: number;
  /** Bumped after each user direction request; the stall guard starts over on it. */
  stallResets: number;
  /** An unknown screen found no director this run (logged once). */
  directNoneLogged: boolean;
  /** When the last direction request on an unknown screen timed out; 0 when none is pending. */
  directTimedOutAt: number;
  /** Game restarts this boot for a dialog with no buttons (`tryDismissDialog`). */
  blankDialogRestarts: number;
  devicePath: string;
  originScreenWidth: number;
  originScreenHeight: number;
  screenHeight: number;
  screenWidth: number;
  gameOffsetX: number;
  gameOffsetY: number;
  gameHeight: number;
  gameWidth: number;
  resizeRatio: number;
  captureGameRatio: number;
  playOffsetX: number;
  playOffsetY: number;
  playHeight: number;
  playWidth: number;
  playResizeWidth: number;
  playResizeHeight: number;
  /** On a screen taller than the game, whether the letterbox is still to be measured (`measureGameArea`). */
  gameAreaPending: boolean;
  /** Whether an anchor page has confirmed the game's position; true from the start off a tall screen. */
  gameAreaTrusted: boolean;
  /** When a measured or loaded top started waiting for an anchor page; 0 when none is. */
  gameAreaProvisionalAt: number;
  gameAreaTries: number;
  gameAreaNextAt: number;
  gameAreaSince: number;
  gameAreaGaveUp: boolean;
  gameAreaBlindLogged: boolean;
  /** When the next look may hide GAP's windows, and the gap after that one. */
  gameAreaHideAt: number;
  gameAreaHideGapMs: number;
  /** A hidden look failed this spell: GAP's windows were not the obstacle, so no more blinking. */
  gameAreaHideFailed: boolean;
  /** Banners asked for while the game area was pending (`banner`). */
  heldBanners: {message: string, durationMs?: number, plays?: number}[];
  uniqueTsumCount: number;
  maxChainsPerScan: number;
  prioritizeMyTsum: boolean;
  /**
   * A skill is holding "Link MyTsum first" off (`setMyTsumPriority`). Kept
   * beside the setting rather than written over it, so lifting the hold
   * restores exactly what the player chose.
   */
  myTsumPriorityHeld: boolean;
  logs: LogCatalogue;
  scoreItem: boolean;
  coinItem: boolean;
  expItem: boolean;
  timeItem: boolean;
  bubbleItem: boolean;
  comboItem: boolean;
  sentToZero: boolean;
  skillInterval: number;
  /** The "Wait for Settle" setting: the most ms the board is watched before the activation tap; 0 fires at once. */
  skillSettleMs: number;
  /** "Delay Skill ReActivation" in ms: no activation this soon after the last one; 0 is off. */
  skillReactivationMs: number;
  /** When `useSkill` last tapped the skill button; 0 before the first. */
  skillActivatedAt: number;
  /** When a tap last fired the skill: `useSkill`'s, or a bare tap on a gauge read full; 0 for none. */
  skillFiredAt: number;
  skillLevel: number;
  /** Set `skillLevel` from the Tsum List for the selected MyTsum each round (`applyAutoSkillLevel`). */
  autoSkillLevel: boolean;
  /** `SkillType.Unset` until start() reads the setting. */
  skillType: SkillType;
  gameBubbles: GameBubble[];
  skillAutoTap: boolean;
  skillAutoTapInterval: number;
  _lastSkillAutoTap: number;
  /**
   * Blackout after an overload activation, so the probe loop cannot re-fire on
   * the skill's own animation. Needed only on the overload path: readiness is
   * defined negatively (anything not one of `SkillNotActiveColors`), so a
   * button mid-animation reads Active, and that path has dropped both guards
   * the normal one relies on -- the 500ms throttle and useSkill's 200ms
   * re-check.
   */
  _skillCooldownUntil: number;
  /** When the last real `dumpsys window` focus check ran; 0 means never. */
  _appOnCheckedAt: number;
  /** When the play loop last read focus over a missed board (`watchRoundEnd`). */
  _frontCheckedAt: number;
  /** The build last seen in front or resolved by `gameBuild`; null until one is. */
  _gameBuild: GameBuild | null;
  /** The build the Game Region setting picks, if installed; null leaves it to `gameBuild`. */
  chosenBuild: GameBuild | null;
  /** Script, GAP and game versions, read once per run (`readRunVersions`). */
  versions: RunVersions;
  overloadPending: boolean;
  unlockLevelHoursWait: number;
  /** The "Auto Unlock MyTsum Level" setting. */
  autoUnlockMyTsumLevel: boolean;
  /** This round's level-up panel showed the MyTsum capped; consumed after the round. */
  myTsumCapSeen: boolean;
  /** No MyTsum raise before this instant, epoch ms -- set after one fails; 0 means no hold. */
  myTsumCapRetryAt: number;
  /** Box Buying: which box the sweep buys. */
  buyBoxType: BoxType;
  /** Box Buying: boxes per purchase, and what to do once the store refuses ten. */
  buyBoxSize: BoxPurchaseSize;
  /** Box Buying: purchases one sweep may make, a 10-Time one counting as one. */
  buyBoxMaxPurchases: number;
  /** Buy 5▸4 Tickets: how many the Now button buys. */
  buy5to4Count: number;
  /** The "Delay between rounds" setting in ms; 0 plays straight on. */
  roundDelayMs: number;
  /** The "Max round duration" setting in ms; 0 lets every round run its course. */
  maxRoundMs: number;
  /** What the play loop does when `maxRoundMs` runs out. */
  maxRoundAction: MaxRoundAction;
  /** The "Stop after games" setting; 0 never stops. */
  stopAfterGames: number;
  /** What happens when `stopAfterGames` rounds have been played. */
  stopAfterAction: StopAfterAction;
  /** Rounds finished toward `stopAfterGames`; reset when it fires or changes. */
  gamesTowardStop: number;
  /**
   * "Stop after this round" is armed (`stopAfterThisRound`, src/index.ts). A
   * run-time flag, not a setting, so it never reaches the saved form or a
   * preset; a new `Tsum` per start() is what resets it.
   */
  wrapUpAsked: boolean;
  /**
   * "Time out" was pressed for the round in progress (`coastThisRound`,
   * src/index.ts): the play loop stops playing and waits for the game's timer,
   * and the round's duration stops there (`roundCoastedAt`). Run-time only;
   * cleared at the round's tail.
   */
  coastAsked: boolean;
  /** The play loop has the board up for this round; Time out waits for it. */
  roundPlaying: boolean;
  /**
   * When the next round may start, epoch ms; 0 when nothing is waiting.
   *
   * An instant rather than a countdown, so nothing has to tick it down: the
   * play task compares against the clock once per turn, and `roundDelaySkip()`
   * ends the wait by clearing it.
   */
  nextRoundAt: number;
  /** Auto Play Game. Its round job is added or removed live, like `sendHearts`'s. */
  autoPlayGame: boolean;
  sendHearts: boolean;
  /** Receive Hearts One By One. Like `sendHearts`, its job is added or removed live. */
  receiveOneByOne: boolean;
  /** Step past the Ruby mails instead of opening them; untick them on Claim All. */
  keepRuby: boolean;
  /** Step past the Mission Clear medal mails instead of opening them. */
  skipMedals: boolean;
  sendHeartMaxDuring: number;
  useFan: boolean;
  record: TsumRecord;
  receiveCheckLimit: number;
  /** What the play loop may do with the bubbles on the board. */
  bubbleStrategy: BubbleStrategy;
  /** Epoch ms the hold after a skill activation lifts; 0 means none stands. */
  bubbleHoldUntil: number;
  /** Bubbles seen on recent scans with their first sightings -- what a bubble's age is read from. */
  bubbleSightings: GameBubble[];
  /** Pop no bubble while a fever has this many seconds left; 0 never holds. */
  holdBubblesLastFeverSec: number;
  /** The Coin Target setting: base coins a round plays to; 0 is off. */
  coinTarget: number;
  /** Coin Target: never hold the skill. */
  coinTargetAlwaysSkill: boolean;
  noSkillLastFeverSec: number;
  /** Play a Lorcana tsum's transformation and its ink stones -- see src/lorcana.ts. */
  lorcanaCard: boolean;
  claimAllWithoutCoins: boolean;
  gameOverGraceMs: number;
  sendHeartsDownwards: boolean;
  /** Walkthrough recording state; empty unless `taskWalkthrough` is running. */
  _walkVisits: WalkVisit[];
  _walkFrames: { [page: string]: number };
  _walkFrameCount: number;
  _walkSession: string;
  _walkStartedAt: number;

  // Set by start() immediately after `new Tsum(...)`, before any task runs --
  // hence the definite-assignment `!` rather than a constructor default.
  /**
   * What the world is set to now, not only what `start()` was handed: the Quick
   * Bar writes each change here as well as onto the live field it belongs to.
   * Read `roundSettings` for the CSV, never this.
   */
  settings!: Settings;
  /**
   * Changes a round already under way cannot take, waiting for the whistle.
   *
   * Keyed by `SettingKey`; `LiveSettings` (src/quickbar.ts) is the list of
   * which ones and why, and `quickBarApplyPending` is what empties it. Not `!`
   * like the fields above: it is written before `start()` maps the settings on.
   */
  pendingSettings: { [key: string]: string | number | boolean };
  bonus5to4!: boolean;
  tsumAppRestartFrequency!: number;

  // Lazily initialised caches, owned by dialogs.ts and clickAssist.ts.
  // The counters are seeded below; `_touchDevice` uses undefined as a third
  // state ("not looked up yet") distinct from null ("looked up, not found").
  _uiDumpFailures: number;
  _lastDebugShot: number;
  _touchDevice: TouchDevice | null | undefined;

  // Corpus collection; see corpus.ts. Off unless the setting turns it on.
  collectUnknownScreens: boolean;
  _lastCorpusShot: number;
  _corpusShots: number;

  // Issue reports; see report.ts. On for every run -- somebody hitting a bug
  // will not have turned anything on first -- so these two are the bound.
  _lastReportAt: number;
  _reportCount: number;

  // Per-round metrics; see roundStats.ts.
  trackRoundStats: boolean;
  /** Share round stats; see roundShare.ts. */
  sendRoundStats: boolean;
  /**
   * Rounds this run has started, counted here rather than off `runCoins.rounds`:
   * that one only moves when round stats are on, and the emitted events must not
   * depend on a stats setting.
   */
  roundNumber: number;
  /**
   * The play task is walking to a round, so the pre-round screen may open one.
   * `nav.move.startToGame` is what reads it -- click assist walks to the same
   * board through the same handler and is not a round anybody records.
   */
  openingRound: boolean;
  /**
   * This round's unique id -- a UUIDv7 ending in this device's tag, minted by
   * `openRound` and carried by every `round.*` event of the round, so a
   * consumer several emulators dial into can join them. `roundNumber` cannot:
   * it counts this device's rounds, and every device counts from 1.
   *
   * The same id the CSV row gets, so an event joins to its row. Empty before the
   * first round of a run. See "Row identity" in roundStats.ts.
   */
  roundUid: string;
  /**
   * What the round that just ended came to, for `round.end` to carry. Null when
   * the figures were never read -- round stats off, or a round that had none.
   * Written by `finishRoundStats`; see roundStats.ts.
   */
  lastRound: RoundOutcome | null;
  /**
   * What the last chore sweep came to (its `Log.*.End` fields), for the Now
   * queue's notification. Null when the run stopped under it.
   */
  lastChore: LogFields | null;
  roundStartedAt: number;
  /**
   * The run's pauses, as `onPause` (quickbar.ts) found them. `pauses` counts
   * them, so a chain batch can tell one happened under it and stop drawing a
   * plan made before it; `pausedAt` and `pausedInRound` are what `onResume`
   * puts the round back from.
   */
  pauses: number;
  pausedAt: number;
  pausedInRound: boolean;
  /**
   * Set when a round's board goes out of sight (a pause, the game losing
   * focus); cleared by the next look that sees the board (`observe.boardBack`).
   * Until then board touches are dropped: the code a pause froze resumes with
   * a plan for a board that may now be the pause menu. See `boardIsHeld`.
   */
  boardHeld: boolean;
  roundEndedAt: number;
  /** The game process this round is played in (`gameProcess`); '' if unknown. */
  roundGameProcess: string;
  /** Set when the game restarted under the round (`loseRound`); cleared at the next round start. */
  roundLost: boolean;
  /** This round's frame-rate and CPU sample for `app.health` (src/gameHealth.ts). */
  roundHealth: RoundHealth;
  /** Timestamp of the last game exit record logged (`checkGameExit`); '' before the first. */
  gameExitSeen: string;
  /** When Time out stopped play this round, epoch ms; 0 if it did not. Ends the round's duration. */
  roundCoastedAt: number;
  roundBaseCoins: number;
  /**
   * The tally's button row as the last look at it read it, written by
   * `record.tallyRow` on every look. `dismiss.tallyCountUp` taps while
   * `buttons` is off, `nav.move.tallyToGame` presses Play only when `play` is
   * on, and `finishRoundStats` reads `medals` to know which rectangle holds
   * the coin figure. Stale off the tally; nothing reads it there.
   */
  tallyRow: TallyRow;
  /**
   * The count-up skip taps: when the last went out, and how many this round
   * (`beginRoundStats` zeroes it; `waitForScorePage` reports it).
   */
  tallySkipTapAt: number;
  tallySkipTaps: number;
  /**
   * The settings this round is being played under -- a copy of `settings` taken
   * by `beginRoundStats`, and what `writeRoundStats` writes its columns from.
   *
   * The copy is the point. `settings` is live, so a Quick Bar change made while
   * a round is on would otherwise be written onto that round's row as though it
   * had been in force all along. Undefined until the first round starts.
   */
  roundSettings: Settings | undefined;
  baseCoinReads: number;
  baseCoinHits: number;
  _statsDebugShots: number;

  /**
   * Coins earned since this run began, as the Quick Bar shows them.
   *
   * On `ts` rather than in a module variable so it resets with the world:
   * `buildRun` makes a new `Tsum` per run, which is exactly what "since the
   * script was last initialized" means. Filled by `finishRoundStats`, so it
   * counts the rounds whose figures were legible and no others.
   */
  runCoins: RunCoinTally;
  /** How long this run and its rounds have taken, for the Quick Bar. */
  runClock: RunClock;

  constructor(logs: LogCatalogue) {
    this.debug = false;
    this.autoLaunch = false;
    this.isRunning = true;
    this.gestureOpen = false;
    this.touchedAt = 0;
    this.dragReleasedAt = 0;
    this.boardClearing = [];
    this.boardSeenAt = 0;
    this.boardSeenTsums = 0;
    this.fluxFilter = false;
    this.screenStillAt = 0;
    this.squareFrame = 0;
    this.yieldAsked = false;
    this.isStartupPhase = true;
    this.bootStartedAt = 0;
    this.bootUntil = 0;
    this.bootDoneFor = 0;
    this.runTimes = 0;
    this.myTsum = '';
    this.myTsumName = '';
    this.myTsumUnknowns = [];
    this.myTsumAsk = null;
    this.myTsumLastShot = null;
    this.myTsumShotPath = '';
    this.myTsumShots = 0;
    this.myTsumColor = null;
    this.myTsumIdx = -1;
    this.boardClusters = [];
    this.boardClusterSizes = [];
    this.devicePath = getDevicePath();
    // screen size config
    /** @type {{width: number, height: number}}  */
    const size = getScreenSize();
    this.originScreenWidth = size.width;
    this.originScreenHeight = size.height;
    this.screenHeight = size.height;
    this.screenWidth = size.width;
    this.gameOffsetX = 0;
    this.gameOffsetY = 0;
    this.gameHeight = 0;
    this.gameWidth = 0;
    this.resizeRatio = Math.max(1, this.screenWidth / 360); // normalize page screenshots to 360px width
    this.captureGameRatio = 0;
    // playing game screen size config
    this.playOffsetX = 0;
    this.playOffsetY = 0;
    this.playHeight = 0;
    this.playWidth = 0;
    this.playResizeWidth = Config.screenResize;
    this.playResizeHeight = Config.screenResize;
    this.gameAreaPending = false;
    this.gameAreaTrusted = true;
    this.gameAreaProvisionalAt = 0;
    this.gameAreaTries = 0;
    this.gameAreaNextAt = 0;
    this.gameAreaSince = 0;
    this.gameAreaGaveUp = false;
    this.gameAreaBlindLogged = false;
    this.gameAreaHideAt = 0;
    this.gameAreaHideGapMs = 0;
    this.gameAreaHideFailed = false;
    this.heldBanners = [];

    this.uniqueTsumCount = 5;
    this.maxChainsPerScan = 6;
    // Link MyTsum chains ahead of longer ones of other colors, so the skill gauge
    // fills faster (see calculatePaths). Off by default: it costs raw chain
    // length, and only pays off when the skill is worth more than the tsums.
    this.prioritizeMyTsum = false;
    this.myTsumPriorityHeld = false;
    this.logs = logs;
    this.scoreItem = false;
    this.coinItem = false;
    this.expItem = false;
    this.timeItem = false;
    this.bubbleItem = false;
    this.comboItem = false;
    this.sentToZero = false;
    this.skillInterval = 3000;
    this.skillSettleMs = 0;
    this.skillReactivationMs = 0;
    this.skillActivatedAt = 0;
    this.skillFiredAt = 0;
    this.skillLevel = 3;
    this.autoSkillLevel = false;
    this.skillType = SkillType.Unset;
    // Bubble positions from the last board scan, tapped after a long chain.
    this.gameBubbles = [];
    this.boardScaleReads = [];
    this.boardScaleTrend = 0;
    this.edgeWashBackoffUntil = 0;
    this.stallResets = 0;
    this.directNoneLogged = false;
    this.directTimedOutAt = 0;
    this.blankDialogRestarts = 0;
    // Optional safety poll: fire the skill the instant it's ready, even mid-link,
    // rather than only at the end of each board-scan cycle (see maybeAutoTapSkill).
    this.skillAutoTap = false;
    this.skillAutoTapInterval = 400;
    this._lastSkillAutoTap = 0;
    this._skillCooldownUntil = 0;
    this._appOnCheckedAt = 0;
    this._frontCheckedAt = 0;
    this._gameBuild = null;
    this.chosenBuild = null;
    this.versions = { script: ScriptVersion, gap: '', game: {} };
    // Burst-skill overload: set after a link batch so the next scan issues one
    // carry-over tap on the skill button (see link / scanBoardQuick).
    this.overloadPending = false;
    this.unlockLevelHoursWait = 0;
    this.autoUnlockMyTsumLevel = false;
    this.myTsumCapSeen = false;
    this.myTsumCapRetryAt = 0;
    this.buyBoxType = BoxType.Premium;
    this.buyBoxSize = BoxPurchaseSize.One;
    this.buyBoxMaxPurchases = 0;
    this.buy5to4Count = SettingDefaults[SettingKey.Buy5to4Count];
    this.roundDelayMs = 0;
    this.maxRoundMs = 0;
    this.maxRoundAction = MaxRoundAction.Coast;
    this.stopAfterGames = 0;
    this.stopAfterAction = StopAfterAction.AutoPlayOff;
    this.gamesTowardStop = 0;
    this.wrapUpAsked = false;
    this.coastAsked = false;
    this.roundPlaying = false;
    // A new world per start(), so pressing Play always plays now rather than
    // resuming a wait the previous run was in.
    this.nextRoundAt = 0;
    this.autoPlayGame = false;
    this.sendHearts = false;
    this.receiveOneByOne = false;
    this.keepRuby = false;
    this.skipMedals = false;
    this.sendHeartMaxDuring = 0;
    this.useFan = true;
    // record
    this.record = {
      hearts_count: {
        receivedCount: 0,
        sentCount: 0
      }
    };
    this.receiveCheckLimit = 5;
    this.bubbleStrategy = BubbleStrategy.OneMidChain;
    this.bubbleHoldUntil = 0;
    this.bubbleSightings = [];
    this.holdBubblesLastFeverSec = 0;
    this.coinTarget = 0;
    this.coinTargetAlwaysSkill = false;
    this.noSkillLastFeverSec = 0;
    this.lorcanaCard = false;
    // Nothing is held back until the Quick Bar holds something back.
    this.pendingSettings = {};
    this.claimAllWithoutCoins = false;
    // How long the play loop tolerates an unrecognized screen before accepting
    // game over (see confirmGameOver). Must outlast the longest burst-skill
    // animation; a real game over exits earlier via ScorePage detection.
    this.gameOverGraceMs = 20 * 1000;
    this.sendHeartsDownwards = true;
    this._walkVisits = [];
    this._walkFrames = {};
    this._walkFrameCount = 0;
    this._walkSession = '';
    this._walkStartedAt = 0;
    // Both were previously left undefined and read through `|| 0` guards; seeding
    // them here is the same value on every read, just stated once.
    this._uiDumpFailures = 0;
    this._lastDebugShot = 0;
    this.collectUnknownScreens = false;
    this._lastCorpusShot = 0;
    this._corpusShots = 0;
    this._lastReportAt = 0;
    this._reportCount = 0;
    // Per-round metrics; see the Round stats section.
    this.trackRoundStats = true;
    this.sendRoundStats = false;
    this.roundNumber = 0;
    this.openingRound = false;
    this.roundUid = '';
    this.lastRound = null;
    this.lastChore = null;
    this.roundStartedAt = 0;
    this.pauses = 0;
    this.pausedAt = 0;
    this.pausedInRound = false;
    this.boardHeld = false;
    this.roundEndedAt = 0;
    this.roundGameProcess = '';
    this.roundLost = false;
    this.roundHealth = { sampled: false, fps: 0, frames: 0, cpuPct: -1, base: null, baseAt: 0 };
    this.gameExitSeen = '';
    this.roundCoastedAt = 0;
    this.roundBaseCoins = -1;
    this.tallyRow = {buttons: false, medals: false, play: false};
    this.tallySkipTapAt = 0;
    this.tallySkipTaps = 0;
    this.roundSettings = undefined;
    this.baseCoinReads = 0;
    this.baseCoinHits = 0;
    this._statsDebugShots = 0;
    this.runCoins = {rounds: 0, baseRounds: 0, baseTotal: 0, finalRounds: 0, finalTotal: 0,
      medalRounds: 0, medalTotal: 0, baseMin: -1, baseMax: -1, medalMin: -1, medalMax: -1};
    this.runClock = {startedAt: Date.now(), rounds: 0, roundSec: 0, minSec: -1, maxSec: -1};
    this.init();
  }
}

Tsum.prototype.init = function() {
  logInfo(Log.Screen.CalculateSize);
  let isFat = false;
  if (this.screenHeight / this.screenWidth < 1.5) {
    isFat = true;
    this.gameHeight = this.screenHeight;
    this.gameWidth = this.screenHeight / 1.5;
    this.gameOffsetY = Math.floor((this.gameWidth * 16 / 9 - this.gameHeight) / 2);
    this.gameOffsetX = Math.floor((this.gameWidth - this.screenWidth) / 2);
  } else {
    this.gameWidth = this.screenWidth;
    this.gameHeight = this.screenWidth / 9 * 16;
    this.gameOffsetX = 0;
    this.gameOffsetY = Math.floor((this.gameHeight - this.screenHeight) / 2);
    logDebug(Log.Screen.TallGeometry, {
      gameHeight: this.gameHeight,
      screenHeight: this.screenHeight,
      gameWidth: this.gameWidth,
    });
  }

  this.captureGameRatio = this.gameWidth / 1080;
  if (isFat) {
    this.playWidth = this.gameWidth;
    this.playOffsetX = Math.max(-this.gameOffsetX, 0);
  } else {
    this.playWidth = this.screenWidth;
    this.playOffsetX = 0;
  }
  // noinspection JSSuspiciousNameCombination
  this.playHeight = this.playWidth; // game has square dimension

  // Taller than the game: centred is only a first guess. The bars are measured,
  // unless a past run on this screen size confirmed a top (`loadGameArea`).
  const tall = !isFat && this.screenHeight - this.gameHeight > LetterboxTolerancePx;
  this.gameAreaTrusted = !tall;
  this.gameAreaPending = false;
  this.gameAreaProvisionalAt = 0;
  this.gameAreaHideGapMs = GameAreaHideFirstGapMs;
  if (tall && !this.loadGameArea()) {
    this.startGameAreaMeasure();
  }
  this.placeGame();
  makeDirs(this.devicePath + '/tmp');
  makeDirs(this.devicePath + '/' + Config.statsDir);
  this.measureGameArea();
}

/** Everything that follows `gameOffsetY`: the play square's top and the read-top row. */
Tsum.prototype.placeGame = function() {
  this.playOffsetY = PlayAreaTopY * this.captureGameRatio - this.gameOffsetY;
  logInfo(Log.Screen.Offset, {
    gameOffsetX: this.gameOffsetX,
    gameOffsetY: this.gameOffsetY,
    screenHeight: this.screenHeight,
    screenWidth: this.screenWidth,
    measured: !this.gameAreaPending,
  });
  this.declareReadTop();
  if (!this.gameAreaPending) {
    this.releaseBanners();
  }
}

// ---------------------------------------------------------------------------
// The game area on a tall screen
//
// Three states. Pending: the top in place is a guess (the centred one on a
// first measure, the unproven one after `screen.areaUnproven`), so only an
// anchor page may match (`sweep`), no blind key or tap is sent
// (`holdBlindInput`), and GAP's status line and banners are kept out of the
// bars being read; past GameAreaPauseMs with the game in front the run pauses
// and says why. Provisional: measured or loaded, everything runs, and an
// anchor page must show within GameAreaProveMs or it is measured again.
// Trusted: an anchor page matched; the top is saved for the next run. A screen
// that is not tall starts trusted. Built for a Pixel 11 Pro (2026-12-01) that
// played 20 hours on a guess 85 px off, tapping its home screen blind.
// ---------------------------------------------------------------------------

/** How long a tall screen measures at full pace before it says so and slows down. */
const GameAreaGiveUpMs = 90000;
const GameAreaRetryMs = 1000;
const GameAreaSlowRetryMs = 5000;
/** Pending this long, and this many looks, with the game in front: the run pauses rather than wait unseen. */
const GameAreaPauseMs = 180000;
const GameAreaPauseTries = 60;
/** The confirming second look after a hit. */
const GameAreaConfirmMs = 200;
/** A game process younger than this is on its splash or logos, dark enough to fool the bars. */
const GameAreaBootMs = 15000;
/** How long a measured or loaded top waits for an anchor page before it is measured again. */
const GameAreaProveMs = 90000;
/** Before the first look without `hideOverlay`: the host takes the status line down asynchronously. */
const GameAreaWithdrawMs = 300;
/** GAP's windows are hidden at most this long for one look (`hideOverlay`). */
const GameAreaHideMs = 2000;
/** The user sees GAP blink on every hidden look, so they back off: 2 s, 4 s, ... 16 s. */
const GameAreaHideFirstGapMs = 2000;
const GameAreaHideMaxGapMs = 16000;
/** Where a confirmed top is kept, under the device folder. */
const GameAreaFile = 'game-area.json';

/** Whether the game's position is known well enough for blind input and every page. */
Tsum.prototype.gameAreaKnown = function() {
  return !this.gameAreaPending;
}

/** Back to pending: the top in place stays until a look lands. */
Tsum.prototype.startGameAreaMeasure = function() {
  this.gameAreaPending = true;
  this.gameAreaTries = 0;
  this.gameAreaNextAt = typeof hideOverlay === 'function' ? 0 : Date.now() + GameAreaWithdrawMs;
  this.gameAreaSince = 0;
  this.gameAreaGaveUp = false;
  this.gameAreaBlindLogged = false;
  this.gameAreaHideAt = 0;
  this.gameAreaHideGapMs = GameAreaHideFirstGapMs;
  this.gameAreaHideFailed = false;
  // Withdraws the status line from the bar about to be read.
  this.declareReadTop();
}

/**
 * Why a look now would be wasted or misleading, or '' when it would not: the
 * game not in front, or still on its splash and logos. The process age needs
 * `execute()`, which GAP turns off for a script not signed for the companion
 * (a local build); then the script's own boot clock is all there is.
 */
Tsum.prototype.gameAreaUnready = function() {
  if (focusedGameBuild() === null) {
    return 'behind';
  }
  const startedAt = gameStartedAt(this.gameBuild());
  if (startedAt === 0) {
    return this.inBoot() && Date.now() - this.bootStartedAt < GameAreaBootMs ? 'booting' : '';
  }
  return Date.now() - startedAt < GameAreaBootMs ? 'booting' : '';
}

/**
 * Measures the letterbox on a screen taller than the game (`readGameTop`).
 *
 * Retried from `screenshot` until it lands, so a run started with the game not
 * yet in front (Auto Launch) measures once it is. Also where a provisional top
 * that no anchor page has confirmed goes back to pending.
 */
Tsum.prototype.measureGameArea = function() {
  const now = Date.now();
  if (this.gameAreaProvisionalAt > 0 && now - this.gameAreaProvisionalAt >= GameAreaProveMs) {
    this.gameAreaProvisionalAt = 0;
    logWarn(Log.Screen.AreaUnproven, 'No known screen under the measured game area; measuring again',
      { gameOffsetY: this.gameOffsetY });
    this.startGameAreaMeasure();
  }
  if (!this.gameAreaPending || now < this.gameAreaNextAt) {
    return;
  }
  if (this.gameAreaTries === 0) {
    this.gameAreaSince = now;
  }
  this.gameAreaTries++;
  const top = this.readGameTop();
  if (top >= 0) {
    this.gameAreaPending = false;
    this.gameAreaProvisionalAt = Date.now();
    logInfo(Log.Screen.Detect, { top: top, tries: this.gameAreaTries });
    this.gameOffsetY = -top;
    // Also puts the status line back and lets the held banners out.
    this.placeGame();
    return;
  }
  const late = now - this.gameAreaSince >= GameAreaGiveUpMs;
  this.gameAreaNextAt = Date.now() + (late ? GameAreaSlowRetryMs : GameAreaRetryMs);
  if (late && !this.gameAreaGaveUp) {
    this.gameAreaGaveUp = true;
    logWarn(Log.Screen.DetectFailed, 'Could not measure the game area; waiting for a known screen',
      { tries: this.gameAreaTries, gameOffsetY: this.gameOffsetY });
    // Straight to the host: `banner` holds everything while pending.
    if (typeof showBanner === 'function') {
      showBanner('Can\'t find the game on this screen yet', 6000, 1);
    }
  }
  // Looks counted as well as time: the host pauses the script while the game is
  // behind another app, and that time is not the script failing to look.
  if (now - this.gameAreaSince >= GameAreaPauseMs && this.gameAreaTries >= GameAreaPauseTries
      && gRunActive && focusedGameBuild() !== null) {
    this.pauseForGameArea();
  }
}

/**
 * Pending too long with the game in front: nothing it can match and nothing it
 * may tap, so say so and pause (stop on a host without `pauseScript`) rather
 * than sit there. The user opening the home screen and resuming is what
 * unsticks it: the hub is an anchor, and lit enough to measure.
 */
Tsum.prototype.pauseForGameArea = function() {
  const paused = typeof pauseScript === 'function';
  logWarn(Log.Screen.AreaPaused, 'Could not find the game on this screen; open the home screen and resume',
    { tries: this.gameAreaTries, gameOffsetY: this.gameOffsetY, paused: paused });
  if (typeof showBanner === 'function') {
    showBanner(paused ? 'Can\'t find the game here: open the home screen, then Resume'
      : 'Can\'t find the game here: open the home screen, then Start', 10000, 1);
  }
  // A fresh spell after Resume: another GameAreaPauseMs before the next pause.
  // Tries stay above 0 so `measureGameArea` does not restart the clock itself.
  this.gameAreaSince = Date.now();
  this.gameAreaTries = 1;
  this.gameAreaGaveUp = false;
  this.gameAreaHideFailed = false;
  this.gameAreaHideGapMs = GameAreaHideFirstGapMs;
  if (paused) {
    pauseScript();
  } else {
    requestStop();
  }
}

/**
 * One look at the letterbox: two frames GameAreaConfirmMs apart that agree, or
 * -1. GAP hides its windows for it where it can (`hideOverlay`, GAP 4.16), in a
 * run only, with the game up and in front, backing off between hidden looks,
 * and not again in this spell once a hidden look has failed: the windows were
 * not what stood in the way. The looks between are taken as they are, and
 * need a column more (`LetterboxMinColumns`).
 */
Tsum.prototype.readGameTop = function() {
  let asked = false;
  let hidden = false;
  if (typeof hideOverlay === 'function' && gRunActive && !this.gameAreaHideFailed
      && Date.now() >= this.gameAreaHideAt) {
    this.gameAreaHideAt = Date.now() + this.gameAreaHideGapMs;
    this.gameAreaHideGapMs = Math.min(this.gameAreaHideGapMs * 2, GameAreaHideMaxGapMs);
    // Checked before the blink: a look now would be thrown away anyway.
    const unready = this.gameAreaUnready();
    if (unready !== '') {
      logDebug(Log.Screen.DetectOffset, { skipped: unready, hidden: false });
      return -1;
    }
    asked = true;
    hidden = hideOverlay(GameAreaHideMs);
  }
  try {
    const columns = hidden ? LetterboxMinColumnsHidden : LetterboxMinColumns;
    const first = measureGameTop(this.gameHeight, columns);
    let second = -1;
    if (first >= 0) {
      this.sleep(GameAreaConfirmMs);
      second = measureGameTop(this.gameHeight, columns);
    }
    if (first < 0 || second < 0 || Math.abs(first - second) > LetterboxTolerancePx) {
      if (hidden) {
        this.gameAreaHideFailed = true;
      }
      return -1;
    }
    // Already asked before a hidden look; otherwise only now, on a hit.
    const unready = asked ? '' : this.gameAreaUnready();
    if (unready !== '') {
      logDebug(Log.Screen.DetectOffset, { skipped: unready, top: first });
      return -1;
    }
    logDebug(Log.Screen.DetectOffset, { top: first, second: second, hidden: hidden });
    return first;
  } finally {
    // Even after a `false`: the host may have hidden some of them.
    if (asked) {
      hideOverlay(0);
    }
  }
}

/**
 * The game's position is confirmed by `page`, if it is an anchor
 * (`gameAreaAnchorPages`): ends any measuring and keeps the top for this
 * screen size. Called by `sweep` on every match.
 */
Tsum.prototype.trustGameArea = function(page) {
  if (this.gameAreaTrusted || gameAreaAnchorPages().indexOf(page) === -1) {
    return;
  }
  const wasPending = this.gameAreaPending;
  this.gameAreaTrusted = true;
  this.gameAreaPending = false;
  this.gameAreaProvisionalAt = 0;
  logInfo(Log.Screen.AreaTrusted, 'Game area confirmed by a known screen',
    { page: page, top: -this.gameOffsetY, measured: !wasPending });
  if (wasPending) {
    this.placeGame();
  }
  this.saveGameArea();
}

/**
 * Starts from a top a past run confirmed on this screen size; false when there
 * is none. One look first: a letterbox that moved under the same size (an OS
 * update, a cutout setting) would otherwise replay the wrong top for
 * GameAreaProveMs on every run, with every page and blind tap live. A look
 * that reads another top wins; one that reads nothing keeps the saved one.
 */
Tsum.prototype.loadGameArea = function() {
  const txt = readFile(this.devicePath + '/' + GameAreaFile);
  if (txt === undefined || txt === '') {
    return false;
  }
  let saved: {width?: unknown, height?: unknown, top?: unknown} | null = null;
  try {
    saved = JSON.parse(txt);
  } catch (e) {
    saved = null;
  }
  const top = saved !== null && typeof saved === 'object' ? saved.top : undefined;
  if (saved === null || saved.width !== this.screenWidth || saved.height !== this.screenHeight
      || typeof top !== 'number' || top < 0 || top > this.screenHeight - this.gameHeight) {
    return false;
  }
  const seen = this.readGameTop();
  this.gameOffsetY = seen >= 0 ? -seen : -top;
  this.gameAreaProvisionalAt = Date.now();
  logInfo(Log.Screen.AreaLoaded, 'Game area from a past run on this screen',
    { top: top, seen: seen, used: -this.gameOffsetY });
  return true;
}

Tsum.prototype.saveGameArea = function() {
  writeFile(this.devicePath + '/' + GameAreaFile, JSON.stringify({
    width: this.screenWidth,
    height: this.screenHeight,
    top: -this.gameOffsetY,
    at: new Date().toISOString(),
  }));
}

/**
 * Sends nothing blind while the game area is pending: a key or a tap placed
 * off a guess lands on whatever is there (the Pixel 11 Pro's Today's Mission).
 * Looks again after a second instead. Logged once per pending spell.
 */
Tsum.prototype.holdBlindInput = function(where) {
  if (!this.gameAreaBlindLogged) {
    this.gameAreaBlindLogged = true;
    logInfo(Log.Screen.BlindHeld, 'Not tapping blind until the game area is found', { where: where });
  }
  this.sleep(1000);
}

// Quality 100: no JPEG round-trip. This was 80 only because Robotmon captured
// that way, and the cost of it was never the compression -- it was that the
// probes read off the result are wrong. `npm run pages:noise` puts q80's error
// at a probe at 98 median / 253 max where the colour is not uniform for +-8
// capture-space px, against 0/0/0 at every radius for q100, and
// `pages:selftest` listed six otherwise-sound entries that only q80 lost.
// The downscale itself is exact, so nothing else here changes.
Tsum.prototype.screenshot = function() {
  // A Take over opens first; the frame is then of the screen it was left on.
  takeoverPoint();
  this.measureGameArea();
  return getScreenshotModify(
    0,
    0,
    this.originScreenWidth,
    this.originScreenHeight,
    this.originScreenWidth / this.resizeRatio,
    this.originScreenHeight / this.resizeRatio,
    100
  );
}

Tsum.prototype.playScreenshotSquare = function() {
  takeoverPoint();
  // Every square capture goes to a trace viewer, so a scan's findings land on
  // the frame they were read from (`board.scan`'s `frame`).
  traceFrameAsk();
  const img = getScreenshotModify(
    this.playOffsetX,
    this.playOffsetY,
    this.playWidth,
    this.playHeight,
    this.playResizeWidth,
    this.playResizeHeight,
    100
  );
  this.squareFrame = traceFrameOf();
  return img;
}

/**
 * One line for the floating window's banner, beside the button bar.
 *
 * Not a log line: the banner holds a queue and gives each message its own time
 * on screen, so this is for the handful of things worth reading off the phone
 * while a round is playing -- which tsum is up, what the run is waiting for.
 * The log is still where everything goes.
 *
 * `duration` is milliseconds (omit for the overlay's default) and `plays` is
 * how many showings it gets before it drops out of the cycle, `0` meaning it
 * stays for the whole run.
 *
 * Guarded because `showBanner` is newer than the 52 raw APIs this script
 * otherwise assumes: on a host without it a missing global is a ReferenceError,
 * and a decoration must not be able to end a run.
 */
Tsum.prototype.banner = function(message, durationMs, plays) {
  if (typeof showBanner !== 'function') {
    return;
  }
  // Held while the game area is pending: the banner sits in the bar being read.
  // Not outside a run (the Debug tab's Detect probe): nothing measures there.
  if (this.gameAreaPending && gRunActive) {
    this.heldBanners.push({message: message, durationMs: durationMs, plays: plays});
    return;
  }
  showBanner(message, durationMs, plays);
}

/** Shows what `banner` held while the game area was pending. */
Tsum.prototype.releaseBanners = function() {
  const held = this.heldBanners;
  this.heldBanners = [];
  for (const b of held) {
    this.banner(b.message, b.durationMs, b.plays);
  }
}

/**
 * Broadcast one event to whatever tooling is following this run.
 *
 * The name comes from `Emit` (src/scriptEvents.ts) and the payload is this
 * script's own vocabulary: the host adds a sequence, a timestamp and the script
 * id, and carries the line without reading either. What each event carries is
 * EVENTS.md, generated from these call sites.
 *
 * Guarded for the same reason `banner` is -- `emitEvent` is newer than the 52
 * raw APIs, so an older host would take a ReferenceError. That is host-version
 * skew, not the Robotmon compatibility CLAUDE.md rules out.
 *
 * A free function as well as a method because the run's own events are emitted
 * from `index.ts`, where `ts` does not exist yet (`run.started`) or has already
 * been cleared (`run.stopped`). One guard, two ways in.
 */
function emitScriptEvent(name: string, data?: unknown): void {
  if (typeof emitEvent !== 'function') {
    return;
  }
  emitEvent(name, data);
}

Tsum.prototype.emit = function(name, data) {
  emitScriptEvent(name, data);
}

/**
 * Tell the host the top-most screen row this script reads, so the status line
 * it hangs under the floating bar stays above it -- or stays down.
 *
 * The bar is at the top and so is most of what page detection reads; the host
 * measures the room between the bar's edge and this row on the device it is on
 * and fits the line in it, slimmer if it must, not at all if it cannot. The
 * host does that arithmetic because only it knows the bar's size in px; this
 * side knows where the reads are.
 *
 * Derived, not declared: the lowest row over every fingerprint probe in `Page`
 * and every `StatsRegions` box, in reference px, converted the way a probe is
 * (`toRealXY`). A constant here would be a second copy of the tables that
 * nothing keeps true. The scans that visit rows above these -- the system
 * dialog search, the letterbox detector -- look for a light panel or true
 * black, and the line is neither; the board and the name strips are all below
 * `PlayAreaTopY`. The letterbox detector is the exception: it reads the bar
 * itself, so while the game area is pending the row is withdrawn (-1) and the
 * line stays down. Placed off a guessed top, the line sat in the bar and no
 * look could land (Pixel 11 Pro, 6.0b39).
 *
 * From `placeGame`, after the geometry, because the row moves with `gameOffsetY`.
 * Guarded like `banner`: newer than the raw API, and a decoration must not be
 * able to end a run.
 */
Tsum.prototype.declareReadTop = function() {
  if (typeof setReadTop !== 'function') {
    return;
  }
  if (this.gameAreaPending) {
    setReadTop(-1);
    return;
  }
  let top = Infinity;
  const pages = Page as PageMap;
  for (const key in pages) {
    const colors = pages[key].colors;
    for (let i = 0; i < colors.length; i++) {
      top = Math.min(top, colors[i].y);
    }
  }
  const regions = StatsRegions as { [name: string]: StatsRegion };
  for (const key in regions) {
    top = Math.min(top, regions[key].y);
  }
  setReadTop(Math.max(0, this.toRealXY(0, top).y));
}

Tsum.prototype.toResizeXY = function(x, y) {
  const rx = Math.floor((x * this.captureGameRatio - this.gameOffsetX) / this.resizeRatio);
  const ry = Math.floor((y * this.captureGameRatio - this.gameOffsetY) / this.resizeRatio);
  return {x: rx, y: ry};
}

Tsum.prototype.toResizeXYs = function(xy) {
  return this.toResizeXY(xy.x, xy.y);
}

Tsum.prototype.getColor = function(img, xy) {
  const rxy = this.toResizeXYs(xy);
  return getImageColor(img, Math.max(rxy.x, 0), Math.max(rxy.y, 0));
}

// Batched getColor: same per-point mapping, one engine crossing for the lot.
// Worth using anywhere a whole table of probes is read off a single frame --
// the sampling itself is trivial, the crossing around it was not.
Tsum.prototype.getColors = function(img, xys) {
  const pts: Point[] = [];
  for (let i = 0; i < xys.length; i++) {
    const rxy = this.toResizeXYs(xys[i]);
    pts.push({x: Math.max(rxy.x, 0), y: Math.max(rxy.y, 0)});
  }
  return getImageColors(img, pts);
}

// The 3x3 block of capture pixels around each probe, centre first -- what
// `PageRouter.score` reads, so a fingerprint tolerates the one capture pixel a
// different device or dpi resamples a landmark by. One crossing for the lot,
// like `getColors`. The centre is read exactly as `getColors` reads it, so a
// probe judged on its block can only ever do as well as it did on the centre
// alone or better; the eight neighbours are clamped onto the frame rather
// than read off its edge as transparent black.
Tsum.prototype.getColorBlocks = function(img, xys) {
  const maxX = Math.trunc(this.originScreenWidth / this.resizeRatio) - 1;
  const maxY = Math.trunc(this.originScreenHeight / this.resizeRatio) - 1;
  const pts: Point[] = [];
  for (let i = 0; i < xys.length; i++) {
    const rxy = this.toResizeXYs(xys[i]);
    const cx = Math.max(rxy.x, 0);
    const cy = Math.max(rxy.y, 0);
    pts.push({x: cx, y: cy});
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) { continue; }
        pts.push({
          x: Math.min(Math.max(cx + dx, 0), maxX),
          y: Math.min(Math.max(cy + dy, 0), maxY),
        });
      }
    }
  }
  const flat = getImageColors(img, pts);
  const blocks: Color[][] = [];
  for (let i = 0; i < xys.length; i++) {
    blocks.push(flat.slice(i * 9, i * 9 + 9));
  }
  return blocks;
}

Tsum.prototype.toRealXY = function(x, y) {
  const rx = Math.floor(x * this.captureGameRatio - this.gameOffsetX);
  const ry = Math.floor(y * this.captureGameRatio - this.gameOffsetY);
  return {x: rx, y: ry};
}

Tsum.prototype.toRealXYs = function(xy) {
  return this.toRealXY(xy.x, xy.y);
}

Tsum.prototype.isOnScreenshot = function(img, pageObject, colorDiff) {
  return !!(pageObject && pageObject.color
      && isSameColor(pageObject.color, this.getColor(img, pageObject), colorDiff))
}

// The touch wrappers inject nothing once the run is stopped (`isRunning` down).
// A stop lands mid-task, and the taps a flow makes before its next flag check
// would go to whatever screen is up by then. The host drops them as well when
// the stop is its own (Stop button, Close); this also covers a run `start()`
// replaces. A gesture already begun is finished -- see `gestureOpen`.
// How long every tap holds the finger down. The game took 10 ms presses as
// reliably as GAP's default 40 (pause button, mid-round, 15/15), and the 30 ms
// saved per tap was about a tenth of a tap-heavy skill's round. A host before
// GAP 4.0 ignores it and holds 40.
const TapHoldMs = 10;

/**
 * Whether board touches are held: `boardHeld`, and only while a round is on.
 * Scoped to the round so a hold nothing cleared cannot outlive it and swallow
 * the next chore's taps.
 */
Tsum.prototype.boardIsHeld = function() {
  return this.boardHeld && this.roundStartedAt !== 0 && this.roundEndedAt === 0;
}

Tsum.prototype.mayTouchBoard = function() {
  return this.isRunning && !this.boardIsHeld();
}

Tsum.prototype.tap = function(xy, during) {
  if (this.boardIsHeld()) { return; }
  this.tapButton(xy, during);
}

Tsum.prototype.tapButton = function(xy, during) {
  if (!this.isRunning) { return; }
  if (during === undefined) {
    during = 50;
  }
  const rxy = this.toRealXYs(xy);
  this.touchedAt = Date.now();
  tap(rxy.x, rxy.y, during, TapHoldMs);
  // Whatever gesture was open, this tap's release ended it.
  this.gestureOpen = false;
}

Tsum.prototype.tapDown = function(xy, during) {
  if (!this.mayTouchBoard()) { return; }
  if (during === undefined) {
    during = 50;
  }
  const rxy = this.toRealXYs(xy);
  this.gestureOpen = true;
  this.touchedAt = Date.now();
  tapDown(rxy.x, rxy.y, during);
}

Tsum.prototype.moveTo = function(xy, during, wait) {
  // Only inside a gesture this object began: a dropped tapDown drops its drag.
  if (!this.gestureOpen) { return; }
  if (during === undefined) {
    during = 50;
  }
  const rxy = this.toRealXYs(xy);
  this.touchedAt = Date.now();
  moveTo(rxy.x, rxy.y, during, !!wait);
}

Tsum.prototype.tapUp = function(xy, during) {
  if (!this.gestureOpen) { return; }
  this.gestureOpen = false;
  if (during === undefined) {
    during = 50;
  }
  const rxy = this.toRealXYs(xy);
  this.touchedAt = Date.now();
  tapUp(rxy.x, rxy.y, during);
}

// Drag a list and say how much of it moved -- the primitive under both of the
// script's scrolls (`scrollFriendList` in hearts.ts, `scrollMailList` in
// mail.ts). A list that will not move is how each of them knows it has reached
// the end, so the answer is a count of changed sample points rather than a
// boolean: the caller compares it against its own `ListSample.minMoved`.

Tsum.prototype.dragList = function(x, path, settleMs, sample, leadMs) {
  const points: Point[] = [];
  for (let y = sample.fromY; y <= sample.toY; y += sample.step) {
    for (let i = 0; i < sample.xs.length; i++) {
      points.push({x: sample.xs[i], y: y});
    }
  }

  const read = (): Color[] => {
    const img = this.screenshot();
    try {
      return this.getColors(img, points);
    } finally {
      releaseImage(img);
    }
  };
  const changed = (a: Color[], b: Color[]): number => {
    let n = 0;
    for (let i = 0; i < a.length; i++) {
      if (absColor(a[i], b[i]) > sample.threshold) {
        n++;
      }
    }
    return n;
  };

  const before = read();

  const last = path.length - 1;
  this.tapDown({x: x, y: path[0]}, 50);
  for (let i = 0; i <= last; i++) {
    // The last move is slow so the list settles where it is put rather than
    // flinging past it.
    this.moveTo({x: x, y: path[i]}, i === last ? 500 : 50);
  }
  this.tapUp({x: x, y: path[last]}, 100);
  // A budget, not a rest: ends when the list stops. Less the settle's lead, so a
  // screen that never reads still costs what the old fixed rest did. The lead
  // defaults to the settle's own; see `HeartScrollPath.settleLeadMs`.
  const lead = leadMs === undefined ? ScreenSettle.leadMs : leadMs;
  this.settleScreen(settleMs - lead, lead);

  let after = read();
  if (sample.pollMs !== undefined) {
    // The settle's coarse grid can call a list still mid-bounce, so wait until
    // two reads of the list's own points agree. See `ListSample.pollMs`.
    const startedAt = Date.now();
    while (this.isRunning && Date.now() - startedAt < settleMs) {
      this.sleep(sample.pollMs);
      const next = read();
      const still = changed(after, next) < sample.minMoved;
      after = next;
      if (still) {
        break;
      }
    }
  }
  return changed(before, after);
}

Tsum.prototype.exitUnknownPage = function() {
  // Keep the screen before touching it. This is the single best source of
  // corpus frames: by definition nothing in the table matched, and the blind
  // taps below are about to change what is on display. Rate-limited and off by
  // default (see corpus.ts).
  //
  // Also done by `record.corpusUnknown` on the way into Unknown, and kept here
  // as well for the callers that arrive without a detection having run --
  // fetchAllMails reaches for this when it cannot make sense of a screen it
  // never asked the router about. The rate limit makes the overlap free.
  this.saveCorpusFrame('unknown');

  // A native dialog (root warning, permission prompt) is not a game screen, and
  // the blind keycodes below can activate its *negative* button -- "REFUSE" on
  // the root warning quits the game. Handle it properly and leave.
  if (this.dismissSystemDialog()) {
    return;
  }
  if (!this.gameAreaKnown()) {
    this.holdBlindInput('unknownPage');
    return;
  }
  keycode(KeyCode.DpadDown, 50);
  this.sleep(500);
  keycode(KeyCode.Enter, 50);
  this.tap(Button.gameQuestionCancel);
  this.tap(Button.gameQuestionCancel2);
  this.tap(Button.outClose);
  this.tap(Button.gameStop);
  this.sleep(500);
}

// Before the blind escape: ask the user to direct the device (a director
// add-on, `requestUserDirection` in companion.ts). Called by the navigate band's
// `nav.move.unknown`, which never runs mid-round (a bare `detect()` in the play
// loop does not offer that band), by the gift loops in mail.ts, and by
// `waitForScorePage` for a screen over the tally that its taps cannot move.
// Continue or a stop means the screen was handled; a timeout or no director
// runs the escape. Every unknown screen asks: there is no quiet period after a
// timeout, so a missed request never silences the next one.
/**
 * How long a screen stays unknown before the user is asked. Most clear
 * themselves: a connecting overlay, a data download, the game restarting
 * itself for an update. Asked on the first look, the phone got a screenshot
 * of whatever came next.
 */
const UnknownDirectAfterMs = 10000;
/** Between the looks while that runs; nothing is tapped meanwhile. */
const UnknownDirectPollMs = 1000;
/** Budget for the screen to hold still before asking. */
const UnknownDirectSettleMs = 2000;
/** Past this a screen that keeps moving (looping art) is asked about anyway. */
const UnknownDirectMovingMaxMs = 30000;
/**
 * In the boot phase: a screen unknown and still this long is no splash or
 * video (those move on, or move), so `nav.move.bootUnknown` hands it over.
 */
const UnknownDirectBootMs = 20000;
/**
 * A request asked this soon after the last one timed out is the same stuck
 * screen (the blind escape did not move it): restart the game instead.
 */
const UnknownDirectRestartWithinMs = 60000;

/** How long the current screen has been unknown (`gPages.since`). */
function unknownForMs(): number {
  return Date.now() - gPages.since;
}

Tsum.prototype.directUnknownPage = function() {
  // Pending, every screen but an anchor reads unknown: asking about each would
  // ask about all of them, and Continue cannot change what the script sees.
  if (!this.gameAreaKnown()) {
    return false;
  }
  if (!userDirectionAvailable()) {
    if (!this.directNoneLogged) {
      this.directNoneLogged = true;
      logInfo(Log.Direct.Skipped, 'Unknown screen, but no director add-on to ask', { reason: 'no-director' });
    }
    return false;
  }
  const unknownMs = unknownForMs();
  // The game coming up: its screens move on by themselves or by the boot taps.
  // One that held still past UnknownDirectBootMs is asked about (bootUnknown let it through).
  if (this.inBoot() && unknownMs < UnknownDirectBootMs) {
    logDebug(Log.Direct.Skipped, { reason: 'boot', unknownMs: unknownMs });
    return false;
  }
  // True skips the escape: look again rather than tap.
  if (unknownMs < UnknownDirectAfterMs) {
    this.sleep(UnknownDirectPollMs);
    return true;
  }
  // Still moving is usually the game at work (a restart, a download). Past the
  // limit it is looping art on a screen nobody knows: ask.
  if (!this.settleScreen(UnknownDirectSettleMs, 0) && unknownMs < UnknownDirectMovingMaxMs) {
    logDebug(Log.Direct.Skipped, { reason: 'moving', unknownMs: unknownMs });
    return true;
  }
  // An empty dialog over the splash has nothing to answer: relaunch instead.
  if (this.restartOnBlankDialog()) {
    return true;
  }
  // A native dialog (the root warning) is the script's to answer, not the user's.
  // Only one the UI tree confirms: a light game popup can pass the pixel test.
  const box = this.findSystemDialog();
  if (box !== null && this.tapDialogButtonViaUi(box) && this.dialogChanged(box)) {
    return true;
  }
  // Nobody answered last time and the screen has not moved since: asking again
  // only waits another 10 minutes (a 3h loop on a tester's JP game).
  if (this.autoLaunch && this.directTimedOutAt !== 0
      && Date.now() - this.directTimedOutAt < UnknownDirectRestartWithinMs) {
    this.directTimedOutAt = 0;
    logWarn(Log.Direct.RestartingApp, 'Still on an unfamiliar screen after an unanswered request; restarting the game');
    this.forceRestartApp();
    return true;
  }
  const task = gTaskController !== undefined ? gTaskController.runningTask : '';
  const label = task === '' ? '' : (gAddonTaskLabels[task] || CompanionTasks[task] || '');
  const outcome = requestUserDirection({
    body: 'Paused on an unfamiliar screen' + (label === '' ? '.' : ' (' + label + ').'),
  });
  this.directTimedOutAt = outcome === 'timeout' ? Date.now() : 0;
  return outcome === 'continue' || outcome === 'stopped';
}
