// The log event vocabulary: every `event` name this project writes, once.
//
// `event` is the field you filter a run on -- stable, dotted and language
// independent -- so it is an interface, and this is where it is declared. The
// sentence a user reads is `src/logs.ts`, keyed by these same constants; the
// record shape is `src/logging.ts`; `LOGGING.md` is the schema.
//
// A `const enum` per component, inside a namespace that is itself erased: the
// emitted bundle contains the bare string and nothing else, exactly as
// `PageName` does. What it buys is one definition per event to jump to, find
// references on and rename, and a name that completes as you type it.
//
// Names mirror the key: `Log.Skill.TiaraNoDream` is `skill.tiara.noDream`. The
// third segment folds into the member name because a const enum cannot nest.
//
// Not every event has a catalogue entry -- a debug line's name is its whole
// description. Adding one: a member here first, then `src/logs.ts` if it is
// user-visible. Order and grouping follow `LOGGING.md` § Components.
namespace Log {
  /** One start()..stop(). */
  export const enum Run {
    BundleIncomplete = 'run.bundleIncomplete',
    /** A run registered no jobs (Auto Play, hearts, Click Assist all off); it idles. */
    NoJobs           = 'run.noJobs',
    /** `saveLastRunSettings` could not write its file; the run goes on. */
    LastSettingsNotSaved = 'run.lastSettingsNotSaved',
    /** `rememberRemoteSetting` could not write a GAP Companion change. */
    RemoteSettingNotSaved = 'run.remoteSettingNotSaved',
    Start            = 'run.start',
    StartBusy        = 'run.startBusy',
    /** A newer `start()` arrived while this one waited for the old run; it steps aside. */
    StartSuperseded  = 'run.startSuperseded',
    Stop             = 'run.stop',
    StopSlow         = 'run.stopSlow',
  }

  /** The scheduler. */
  export const enum Task {
    LoopStart             = 'task.loopStart',
    LoopStop              = 'task.loopStop',
    LoopStopped           = 'task.loopStopped',
    LoopStopping          = 'task.loopStopping',
    NotAFunction          = 'task.notAFunction',
    StoodAside            = 'task.stoodAside',
    Threw                 = 'task.threw',
    WatchdogRestart       = 'task.watchdogRestart',
    WatchdogRestartFailed = 'task.watchdogRestartFailed',
  }

  /** The game app process. */
  export const enum App {
    /** An unknown screen on a freshly started game process began the boot phase. */
    BootCaughtUp     = 'app.bootCaughtUp',
    BootDone         = 'app.bootDone',
    Build            = 'app.build',
    ChosenBuildMissing = 'app.chosenBuildMissing',
    /** The launched game came up, then its process died before a known screen. */
    DiedOnLaunch     = 'app.diedOnLaunch',
    /** Android's record of how the game last exited (`checkGameExit`, src/gameHealth.ts). */
    Exit             = 'app.exit',
    /** Once a round: the game's frame rate, memory, threads and CPU share. */
    Health           = 'app.health',
    Off              = 'app.off',
    OffTimeout       = 'app.offTimeout',
    /** `startApp` found the game still running: a resume, so no boot phase. */
    Resumed          = 'app.resumed',
    Restarted        = 'app.restarted',
    Restarting       = 'app.restarting',
    RestartPreparing = 'app.restartPreparing',
    RestartSkipped   = 'app.restartSkipped',
    Start            = 'app.start',
    Started          = 'app.started',
    TapToStart       = 'app.tapToStart',
    Up               = 'app.up',
    UpTimeout        = 'app.upTimeout',
  }

  /** Screen geometry, once per run, and waiting for the screen or the board to stop moving. */
  export const enum Screen {
    AreaLoaded    = 'screen.areaLoaded',
    AreaPaused    = 'screen.areaPaused',
    AreaTrusted   = 'screen.areaTrusted',
    AreaUnproven  = 'screen.areaUnproven',
    BlindHeld     = 'screen.blindHeld',
    BoardSettled  = 'screen.boardSettled',
    CalculateSize = 'screen.calculateSize',
    Detect        = 'screen.detect',
    DetectOffset  = 'screen.detectOffset',
    DetectFailed  = 'screen.detectFailed',
    Offset        = 'screen.offset',
    Settled       = 'screen.settled',
    TallGeometry  = 'screen.tallGeometry',
  }

  /** The router: what was matched, and navigation. */
  export const enum Page {
    AccountLevelUpClosing = 'page.accountLevelUp.closing',
    Current               = 'page.current',
    DispatchReentered     = 'page.dispatchReentered',
    DispatchStopped       = 'page.dispatchStopped',
    ErrorToTitleClosing   = 'page.errorToTitle.closing',
    EventCardRevealClosing = 'page.eventCardReveal.closing',
    EventGiftClosing      = 'page.eventGift.closing',
    EventMainClosing      = 'page.eventMain.closing',
    EventTipClosing       = 'page.eventTip.closing',
    BingoCardTapping      = 'page.bingoCard.tapping',
    Friends               = 'page.friends',
    GameResuming          = 'page.gamePause.resuming',
    HeldOff               = 'page.heldOff',
    LoginBonusClosing     = 'page.loginBonus.closing',
    HighScoreClosing      = 'page.highScore.closing',
    HistoryFrameFailed    = 'page.historyFrameFailed',
    Matched               = 'page.matched',
    Probed                = 'page.probed',
    RankUpClosing         = 'page.rankUp.closing',
    Rejected              = 'page.rejected',
    SubscriptionCycle     = 'page.subscriptionCycle',
    SubscriptionThrew     = 'page.subscriptionThrew',
    TallySkipping         = 'page.scorePage.skipping',
    Trail                 = 'page.trail',
    Tsums                 = 'page.tsums',
    Unmatched             = 'page.unmatched',
    WaitOut               = 'page.waitOut',
  }

  /** Multi-step navigation plans. */
  export const enum Nav {
    NoPlan  = 'nav.noPlan',
    NoRoute = 'nav.noRoute',
  }

  /** What the script is about to do next, at all three layers (forecast.ts). */
  export const enum Forecast {
    State = 'forecast.state',
  }

  /** Reading the board and planning chains. */
  export const enum Board {
    /** A play-loop chain drawn, with what the game's counter said it linked (`readsChainCounter` skills only). */
    ChainDrawn       = 'board.chainDrawn',
    /** A pause landed mid-batch; the rest of the batch was dropped. */
    BatchPaused      = 'board.batchPaused',
    Clusters         = 'board.clusters',
    DeadScan         = 'board.deadScan',
    /** The scan waited out the last seconds' edge wash (`waitOutEdgeWash`). */
    EdgeWash         = 'board.edgeWash',
    /** Large tsums found on the board (`findLargeTsums`). */
    LargeTsums       = 'board.largeTsums',
    LinkReach        = 'board.linkReach',
    MyTsumColor      = 'board.myTsumColor',
    PathDone         = 'board.pathDone',
    PathStart        = 'board.pathStart',
    RecognitionStart = 'board.recognitionStart',
    RecognitionTime  = 'board.recognitionTime',
    Recognized       = 'board.recognized',
    /** The tsums on the board changed size (`Config.boardScale`). */
    Scale            = 'board.scale',
    Stalled          = 'board.stalled',
  }

  /** Bubbles on the board. */
  export const enum Bubble {
    Cleared        = 'bubble.cleared',
    Found          = 'bubble.found',
    Generated      = 'bubble.generated',
    /** A Mid Chain strategy popped the bubbles past `overflowKeep` -- the overflow pop. */
    Overflow       = 'bubble.overflow',
    /** A pop refused because a fever is about to end -- the fever hold. */
    Held           = 'bubble.held',
    /** A pop refused because a skill fired inside `holdAfterSkillMs` -- the burst hold. */
    HeldAfterSkill = 'bubble.heldAfterSkill',
    Popped         = 'bubble.popped',
    /** A pop refused because every bubble sits in a hole -- too few tsums round it. */
    Unripe         = 'bubble.unripe',
  }

  /** A round, start to finish. */
  export const enum Play {
    BoardUp               = 'play.boardUp',
    /** The board seen again after a pause or lost focus; touches resume. */
    BoardReleased         = 'play.boardReleased',
    BoardUpTimeout        = 'play.boardUpTimeout',
    BonusItemLocked       = 'play.bonusItemLocked',
    BonusItemsHidden      = 'play.bonusItemsHidden',
    BonusItemsToggled     = 'play.bonusItemsToggled',
    /** The toggles never became readable; the last frame is read as before. */
    BonusItemsUndrawn     = 'play.bonusItemsUndrawn',
    CheckBonusItems       = 'play.checkBonusItems',
    ConfirmingGameOver    = 'play.confirmingGameOver',
    /** Mid-round the game lost focus; the board is held until it is back. */
    GameAway              = 'play.gameAway',
    /** Still away after the wait, so the script brings it back itself. */
    GameAwayRelaunch      = 'play.gameAwayRelaunch',
    GameBack              = 'play.gameBack',
    /** The game restarted under a running round: the round is dropped and the run goes on from the title. */
    RoundLost             = 'play.roundLost',
    GameOver              = 'play.gameOver',
    GameOverAssumed       = 'play.gameOverAssumed',
    GameOverConfirmed     = 'play.gameOverConfirmed',
    GameStart             = 'play.gameStart',
    GamesLimitReached     = 'play.gamesLimitReached',
    GamingFast            = 'play.gamingFast',
    HudBack               = 'play.hudBack',
    MagicalTimeCancelled  = 'play.magicalTimeCancelled',
    RoundDelayOver        = 'play.roundDelayOver',
    RoundDelaySkipped     = 'play.roundDelaySkipped',
    RoundDelayStarted     = 'play.roundDelayStarted',
    RoundDelayWaiting     = 'play.roundDelayWaiting',
    RoundCoasting         = 'play.roundCoasting',
    /** Time out: asked for, and the loop coasting. */
    CoastAsked            = 'play.coastAsked',
    RoundCoastStarted     = 'play.roundCoastStarted',
    RoundTimeUp           = 'play.roundTimeUp',
    /** "Stop after this round": armed, cancelled, and the stop it made. */
    WrapUpArmed           = 'play.wrapUpArmed',
    WrapUpCancelled       = 'play.wrapUpCancelled',
    WrapUpFired           = 'play.wrapUpFired',
    /** Coin Target (src/coinTarget.ts): the careful band entered, a chain or pop in it, the stop, and a counter it could not read. */
    CoinTargetCareful     = 'play.coinTargetCareful',
    CoinTargetChain       = 'play.coinTargetChain',
    CoinTargetPop         = 'play.coinTargetPop',
    CoinTargetReached     = 'play.coinTargetReached',
    CoinTargetUnreadable  = 'play.coinTargetUnreadable',
    CoinTargetStale       = 'play.coinTargetStale',
    CoinTargetImplausible = 'play.coinTargetImplausible',
    CoinTargetSkillPaid   = 'play.coinTargetSkillPaid',
    CoinTargetResumed     = 'play.coinTargetResumed',
  }

  /** Which tsum is selected, off the pre-round icon. */
  export const enum Tsums {
    Detected       = 'tsums.detected',
    Identified     = 'tsums.identified',
    LibraryLoaded  = 'tsums.libraryLoaded',
    NoBoardColors  = 'tsums.noBoardColors',
    NoLibrary      = 'tsums.noLibrary',
    /** The pre-round screen draws no MyTsum button (a Point Battle): not read, not asked. */
    NoButton       = 'tsums.noButton',
    /** The user named an unrecognised icon on the Quick Bar (`myTsumPick`). */
    Picked         = 'tsums.picked',
    /** An icon named on the Quick Bar earlier this run came back. */
    PickReused     = 'tsums.pickReused',
    ReadFailed     = 'tsums.readFailed',
    /** The screen of an unrecognised icon went to stats/, for backfilling its rounds. */
    ShotSaved      = 'tsums.shotSaved',
    /** `MyTsumMaxShots` reached: later stretches get no shot this run. */
    ShotsCapped    = 'tsums.shotsCapped',
    /** The Quick Bar's Undo took a pick back. */
    Unpicked       = 'tsums.unpicked',
    StaleTemplate  = 'tsums.staleTemplate',
    Unidentified   = 'tsums.unidentified',
    Unreadable     = 'tsums.unreadable',
  }

  /** The skill core, then one group per skill that has anything to say. */
  export const enum Skill {
    /** A blind tap on a burst skill read as fired: the bubbles are held. */
    BlindTapFired         = 'skill.blindTapFired',
    CabbageMickeyFound    = 'skill.cabbageMickey.found',
    CabbageMickeyNotFound = 'skill.cabbageMickey.notFound',
    CinderellaStroke      = 'skill.cinderella.stroke',
    CptLyEnteredLate      = 'skill.cptLy.enteredLate',
    /** Colorful Mickey Set: its bar came up (long reach on) or went (off). */
    ColorfulMickeyReach   = 'skill.colorfulMickey.reach',
    /** Magic Wand Change: the locket was up (Pause lit, Fan dimmed) and was tapped. */
    MagicWandLocket       = 'skill.magicWand.locket',
    /** Magic Wand Change: the heart bubble an activation leaves was found and tapped. */
    MagicWandHeart        = 'skill.magicWand.heart',
    /** KH2 Cloud: the gauge turned gold (1st charge); waiting for the 2nd. */
    CloudFirstCharge      = 'skill.cloud.firstCharge',
    /** KH2 Cloud: the 2nd charge was confirmed (`via` gold seen first, or `held`). */
    CloudSecondCharge     = 'skill.cloud.secondCharge',
    /** KH2 Cloud: the round clock is nearly out, so the 1st charge is fired. */
    CloudOutOfTime        = 'skill.cloud.outOfTime',
    /** Alice & Cheshire: a Cheshire face was tapped (`from`: scan, or activate). */
    AliceCheshireFace     = 'skill.aliceCheshire.face',
    /** Alice & Cheshire: Cheshire's window (the violet forest background) opened or closed. */
    AliceCheshireWindow   = 'skill.aliceCheshire.window',
    FeverHoldOff          = 'skill.feverHoldOff',
    FormalBeastModeEnd    = 'skill.formalBeast.modeEnd',
    FormalBeastModeStart  = 'skill.formalBeast.modeStart',
    FormalBeastSteer      = 'skill.formalBeast.steer',
    GastonClear           = 'skill.gaston.clear',
    GastonDone            = 'skill.gaston.done',
    GastonPass            = 'skill.gaston.pass',
    LorcanaAuroraDone     = 'skill.lorcanaAurora.done',
    LorcanaAuroraNoChain  = 'skill.lorcanaAurora.noChain',
    LorcanaAuroraStayed   = 'skill.lorcanaAurora.stayed',
    LorcanaAuroraSwept    = 'skill.lorcanaAurora.swept',
    MyTsumPriorityHold    = 'skill.myTsumPriority.hold',
    /** NBC Set: Oogie Boogie's cut-in seen on a scan; his dice follow. */
    NbcOogie              = 'skill.nbc.oogie',
    /** NBC Set: Oogie's dice read at rest, and whether that roll is rerolled. */
    NbcDice               = 'skill.nbc.dice',
    /** NBC Set: Oogie's dice never read at rest before the wait ran out. */
    NbcDiceUnread         = 'skill.nbc.diceUnread',
    OverloadProbe         = 'skill.overloadProbe',
    RapunzelDone          = 'skill.rapunzel.done',
    /** Rapunzel+: drag after drag linked only its head; the game is not taking moves. */
    RapunzelDragIgnored   = 'skill.rapunzel.dragIgnored',
    /** Sorcerer Mickey+: an activation armed its hats; the chains after it make the magic bubbles. */
    SorcererArmed         = 'skill.sorcerer.armed',
    /** Sorcerer Mickey+: one magic bubble dragged to a spot, or left alone after drags that never moved it (`setAside`). */
    SorcererDrop          = 'skill.sorcerer.drop',
    /** Sorcerer Mickey+: the hats' window closed (`why`: done, idle, roundOver); `left` hats unused. */
    SorcererDone          = 'skill.sorcerer.done',
    /** Sorcerer Mickey+: the drag speed changed -- a bubble lost on the way (slower), or a run carried (`faster`). */
    SorcererSlower        = 'skill.sorcerer.slower',
    /** Sorcerer Mickey+: an armed chain handed to the play loop, at rest or after `heldMs` of waiting for it. */
    SorcererChain         = 'skill.sorcerer.chain',
    /** Sorcerer Mickey+: the window closed without one magic bubble dropped. */
    SorcererNone          = 'skill.sorcerer.none',
    /** Sorcerer Mickey+: the screen saved when the window went idle with hats left; `path` is on the device. */
    SorcererMissShot      = 'skill.sorcerer.missShot',
    ReadyAgain            = 'skill.readyAgain',
    /** A tap withheld: the skill's last activation is still running. */
    StillRunning          = 'skill.stillRunning',
    TiaraBubbleRead       = 'skill.tiara.bubbleRead',
    TiaraBusy             = 'skill.tiara.busy',
    /** The cloud never cleared after the bubble read: not a real bubble. */
    TiaraCloudStayed      = 'skill.tiara.cloudStayed',
    TiaraDimDream         = 'skill.tiara.dimDream',
    TiaraDream            = 'skill.tiara.dream',
    /** A screen saved for a missed activation; `path` is on the device. */
    TiaraMissShot         = 'skill.tiara.missShot',
    TiaraNoDream          = 'skill.tiara.noDream',
    TiaraPicked           = 'skill.tiara.picked',
    TiaraSettled          = 'skill.tiara.settled',
    TiaraUnsure           = 'skill.tiara.unsure',
    TiaraWaiting          = 'skill.tiara.waiting',
    Use                   = 'skill.use',
  }

  /** Fever time -- a mode of the board, not a page. */
  export const enum Fever {
    End               = 'fever.end',
    Start             = 'fever.start',
    SubscriptionThrew = 'fever.subscriptionThrew',
  }

  /** The Lorcana transformation -- a mode of the board, not a page. */
  export const enum Lorcana {
    StonePopped   = 'lorcana.stonePopped',
    Transformed   = 'lorcana.transformed',
    Untransformed = 'lorcana.untransformed',
  }

  /** Sending and receiving hearts. */
  export const enum Hearts {
    GoToSelfDone        = 'hearts.goToSelf.done',
    GoToSelfStart       = 'hearts.goToSelf.start',
    ListEnd             = 'hearts.listEnd',
    ListEndRecheck      = 'hearts.listEnd.recheck',
    ListStill           = 'hearts.listStill',
    NetworkDown         = 'hearts.network.down',
    NetworkRetry        = 'hearts.network.retry',
    NoToast             = 'hearts.noToast',
    ReadRecords         = 'hearts.readRecords',
    RecordUnreadable    = 'hearts.recordUnreadable',
    SaveRecords         = 'hearts.saveRecords',
    Screenful           = 'hearts.screenful',
    Scrolled            = 'hearts.scrolled',
    SendAttempt         = 'hearts.sendAttempt',
    SendDone            = 'hearts.sendDone',
    SendStart           = 'hearts.sendStart',
    SendStep            = 'hearts.sendStep',
    SendTaskUnfinished  = 'hearts.sendTask.unfinished',
    SweepTooLong        = 'hearts.sweepTooLong',
    TimeUp              = 'hearts.timeUp',
    ZeroScore           = 'hearts.zeroScore',
  }

  /** The gift box. */
  export const enum Gifts {
    AllReceived               = 'gifts.allReceived',
    CheckUnreceived           = 'gifts.checkUnreceived',
    Completed                 = 'gifts.completed',
    MailScrolled              = 'gifts.mailScrolled',
    NoOkButton                = 'gifts.noOkButton',
    ReceiveAgain              = 'gifts.receiveAgain',
    ReceiveAll                = 'gifts.receiveAll',
    ReceiveOneByOne           = 'gifts.receiveOneByOne',
    ReceiveOneClosing         = 'gifts.receiveOne.closing',
    ReceiveOneFetchedAllSoFar = 'gifts.receiveOne.fetchedAllSoFar',
    ReceiveOneIdle            = 'gifts.receiveOne.idle',
    ReceiveOneOk              = 'gifts.receiveOne.ok',
    ReceiveOneProbe           = 'gifts.receiveOne.probe',
    ReceiveOneReceiveAll      = 'gifts.receiveOne.receiveAll',
    /** `taken` gifts since the mailbox opened: closed and reopened before the game's ~87-mail crash. */
    ReceiveOneReopen          = 'gifts.receiveOne.reopen',
    ReceiveOneRelaunch        = 'gifts.receiveOne.relaunch',
    ReceiveOneRelaunchLimit   = 'gifts.receiveOne.relaunchLimit',
    ReceiveOneRowUnderBar     = 'gifts.receiveOne.rowUnderBar',
    ReceiveOneSkipAd          = 'gifts.receiveOne.skipAd',
    ReceiveOneSkipMedal       = 'gifts.receiveOne.skipMedal',
    ReceiveOneSkipRuby        = 'gifts.receiveOne.skipRuby',
    ReceiveOneSkippedOnly     = 'gifts.receiveOne.skippedOnly',
    ReceiveOneStuck           = 'gifts.receiveOne.stuck',
    ReceiveOneStuckRetry      = 'gifts.receiveOne.stuckRetry',
    ReceiveOneTimeout         = 'gifts.receiveOne.timeout',
    ReceiveOneTsumCard        = 'gifts.receiveOne.tsumCard',
    ReceiveOneWaiting        = 'gifts.receiveOne.waiting',
  }

  /** Raising tsum level caps -- the collection sweep. */
  export const enum Unlock {
    CardsRead         = 'unlock.cardsRead',
    DialogMissing     = 'unlock.dialogMissing',
    End               = 'unlock.end',
    GridLoaded        = 'unlock.gridLoaded',
    GridStillLoading  = 'unlock.gridStillLoading',
    /** The Auto Unlock MyTsum Level flow: one raise for the selected tsum after a round. */
    MyTsumBackoff     = 'unlock.myTsum.backoff',
    MyTsumCapped      = 'unlock.myTsum.capped',
    MyTsumEnd         = 'unlock.myTsum.end',
    MyTsumNotSelected = 'unlock.myTsum.notSelected',
    MyTsumRead        = 'unlock.myTsum.read',
    MyTsumStart       = 'unlock.myTsum.start',
    NextPage          = 'unlock.nextPage',
    NowQueued         = 'unlock.nowQueued',
    NowRefused        = 'unlock.nowRefused',
    NowWaiting        = 'unlock.nowWaiting',
    NowYielded        = 'unlock.nowYielded',
    PageMissed        = 'unlock.pageMissed',
    PagesExhausted    = 'unlock.pagesExhausted',
    Raised            = 'unlock.raised',
    RaiseLimit        = 'unlock.raiseLimit',
    RaiseNotConfirmed = 'unlock.raiseNotConfirmed',
    RaiseNotOffered   = 'unlock.raiseNotOffered',
    Raising           = 'unlock.raising',
    Retrying          = 'unlock.retrying',
    RewindFailed      = 'unlock.rewindFailed',
    Rewinding         = 'unlock.rewinding',
    Rewound           = 'unlock.rewound',
    SortFailed        = 'unlock.sortFailed',
    SortNotTaken      = 'unlock.sortNotTaken',
    SortRead          = 'unlock.sortRead',
    SortRestored      = 'unlock.sortRestored',
    SortUnread        = 'unlock.sortUnread',
    Sorted            = 'unlock.sorted',
    Start             = 'unlock.start',
    ToastStuck        = 'unlock.toastStuck',
  }

  /** Buying 5▸4 Tickets in the store's Item Store tab (src/itemStore.ts). */
  export const enum Item {
    Bought          = 'item.bought',
    Buying          = 'item.buying',
    DialogMissing   = 'item.dialogMissing',
    End             = 'item.end',
    Found           = 'item.found',
    GridEmpty       = 'item.gridEmpty',
    NoMedals        = 'item.noMedals',
    NotFound        = 'item.notFound',
    NowQueued       = 'item.nowQueued',
    NowRefused      = 'item.nowRefused',
    NowWaiting      = 'item.nowWaiting',
    PurchaseLimit   = 'item.purchaseLimit',
    Retrying        = 'item.retrying',
    SoldOut         = 'item.soldOut',
    Start           = 'item.start',
    StoreMissed     = 'item.storeMissed',
    TileNotTaken    = 'item.tileNotTaken',
    TileRead        = 'item.tileRead',
    ToastStuck      = 'item.toastStuck',
  }

  /** Buying boxes in the Tsum Tsum Store -- the Box Buying chore. */
  export const enum Box {
    Bought           = 'box.bought',
    ButtonsRead      = 'box.buttonsRead',
    Buying           = 'box.buying',
    DialogMissing    = 'box.dialogMissing',
    End              = 'box.end',
    NoCoins          = 'box.noCoins',
    NotOffered       = 'box.notOffered',
    NowQueued        = 'box.nowQueued',
    NowRefused       = 'box.nowRefused',
    NowWaiting       = 'box.nowWaiting',
    OpenCapsuleNowQueued = 'box.openCapsuleNowQueued',
    OpenCapsuleStart     = 'box.openCapsuleStart',
    OpenCapsuleWrongBox  = 'box.openCapsuleWrongBox',
    OpenTenNowQueued     = 'box.openTenNowQueued',
    OpenTenStart         = 'box.openTenStart',
    OpenTenWrongBox      = 'box.openTenWrongBox',
    PageMissed       = 'box.pageMissed',
    PurchaseLimit    = 'box.purchaseLimit',
    RevealsStuck     = 'box.revealsStuck',
    Retrying         = 'box.retrying',
    SoldOut          = 'box.soldOut',
    Start            = 'box.start',
    StoreLoading     = 'box.storeLoading',
    TabPicked        = 'box.tabPicked',
    TabNotTaken      = 'box.tabNotTaken',
    TabRead          = 'box.tabRead',
    TenRefused       = 'box.tenRefused',
    ToastStuck       = 'box.toastStuck',
  }

  /** The Tsum List export: every owned tsum off the collection into a CSV. */
  export const enum TsumList {
    CardMissed      = 'tsumList.cardMissed',
    CardRead        = 'tsumList.cardRead',
    End             = 'tsumList.end',
    Identified      = 'tsumList.identified',
    NowQueued       = 'tsumList.nowQueued',
    NowRefused      = 'tsumList.nowRefused',
    NowWaiting      = 'tsumList.nowWaiting',
    OwnedOnlyNotSet = 'tsumList.ownedOnlyNotSet',
    PageMissed      = 'tsumList.pageMissed',
    PageRead        = 'tsumList.pageRead',
    PageTurnMissed  = 'tsumList.pageTurnMissed',
    PortraitSaved   = 'tsumList.portraitSaved',
    PortraitSettled = 'tsumList.portraitSettled',
    Start           = 'tsumList.start',
    Unnamed         = 'tsumList.unnamed',
    WriteFailed     = 'tsumList.writeFailed',
    /** `tsum_list_<device id>.json`, the workflow's `tsums` list, was written. */
    FileWritten     = 'tsumList.fileWritten',
    /** A level-cap raise updated its tsum's level and cap in the list file. */
    RaiseNoted      = 'tsumList.raiseNoted',
    /** A level-cap raise left the list file alone: tsum unnamed or not listed, or the cap unread. */
    RaiseSkipped    = 'tsumList.raiseSkipped',
    /** Auto Set Skill Level took the level from the list. */
    SkillApplied    = 'tsumList.skillApplied',
    /** Auto Set Skill Level found no level for the selected tsum and kept the typed one. */
    SkillMissing    = 'tsumList.skillMissing',
    /** A run started with Auto Set Skill Level on and no usable (or an old) list. */
    AutoSkillNoList = 'tsumList.autoSkillNoList',
  }

  /** A GAP Companion workflow run (src/workflow.ts). */
  export const enum Workflow {
    End             = 'workflow.end',
    Loop            = 'workflow.loop',
    Node            = 'workflow.node',
    NodeFailed      = 'workflow.nodeFailed',
    /** A restart step restarted the device, skipped it, or found the script not slow. */
    Restart         = 'workflow.restart',
    /** The preset store (src/gapPresets.ts) could not write its file. */
    PresetsNotSaved = 'workflow.presetsNotSaved',
    /** A setting the workflow owns (`stopAfterGames`) was refused. */
    SettingRefused  = 'workflow.settingRefused',
    Start           = 'workflow.start',
  }

  /** The per-round CSV. */
  export const enum Stats {
    ClippedGlyph    = 'stats.clippedGlyph',
    CoinCounter     = 'stats.coinCounter',
    /** A round played to a Coin Target: no row written. */
    SkippedCoinTarget = 'stats.skippedCoinTarget',
    DeviceIdUnsaved = 'stats.deviceIdUnsaved',
    JoinedGlyphsCut = 'stats.joinedGlyphsCut',
    NeverRead       = 'stats.neverRead',
    NeverSettled    = 'stats.neverSettled',
    ReadFailed      = 'stats.readFailed',
    RoundWritten    = 'stats.roundWritten',
    ScorePageGaveUp = 'stats.scorePageGaveUp',
    /** Share round stats: the server accepted a batch. */
    Shared          = 'stats.shared',
    /** Share round stats: a batch was refused or failed; backing off. */
    ShareFailed     = 'stats.shareFailed',
    ShotSaveFailed  = 'stats.shotSaveFailed',
    /** A past day's screenshots went into its zip (`statsZipOldShots`). */
    ShotsZipped     = 'stats.shotsZipped',
    ShotsNotZipped  = 'stats.shotsNotZipped',
    TallyCovered    = 'stats.tallyCovered',
    TallySkipped    = 'stats.tallySkipped',
    TooManyGlyphs   = 'stats.tooManyGlyphs',
    UnreadableGlyph = 'stats.unreadableGlyph',
    UnreadShotSaved = 'stats.unreadShotSaved',
    WriteFailed     = 'stats.writeFailed',
  }

  /** Android system dialogs. */
  export const enum Dialog {
    Detected          = 'dialog.detected',
    DismissFailed     = 'dialog.dismissFailed',
    DpadFallback      = 'dialog.dpadFallback',
    NoButtonRow       = 'dialog.noButtonRow',
    /** A light panel passed the pixel test but the UI tree has no view in it: the game's own popup. */
    NotNative         = 'dialog.notNative',
    /** An empty dialog (no text, no buttons): the game hung on its splash. `restarts` so far this boot. */
    RestartingBlank   = 'dialog.restartingBlank',
    ScreenSaved       = 'dialog.screenSaved',
    ScreenSaveFailed  = 'dialog.screenSaveFailed',
    TapPageHint       = 'dialog.tapPageHint',
    TapRightmostLabel = 'dialog.tapRightmostLabel',
    TapViaUi          = 'dialog.tapViaUi',
    UiDumpUnavailable = 'dialog.uiDumpUnavailable',
  }

  /** The progress watchdog. */
  export const enum Stall {
    CheckingDialog = 'stall.checkingDialog',
    GivingUp       = 'stall.givingUp',
    /** The phone was told the run is stuck (once per stall, at its first give-up). */
    Notified       = 'stall.notified',
    RestartingApp  = 'stall.restartingApp',
  }

  /** Capturing unrecognised screens. */
  export const enum Corpus {
    Saved      = 'corpus.saved',
    SaveFailed = 'corpus.saveFailed',
  }

  /** Issue reports -- the folder a player sends in (src/report.ts). */
  export const enum Report {
    Failed     = 'report.failed',
    PartFailed = 'report.partFailed',
    Saved      = 'report.saved',
  }

  /** The walkthrough recorder. */
  export const enum Walk {
    Done       = 'walk.done',
    Page       = 'walk.page',
    SaveFailed = 'walk.saveFailed',
    Start      = 'walk.start',
    Tap        = 'walk.tap',
  }

  /** Click Assist. */
  export const enum Assist {
    GameStart     = 'assist.gameStart',
    Linking       = 'assist.linking',
    NoChain       = 'assist.noChain',
    NoTouchDevice = 'assist.noTouchDevice',
    Ready         = 'assist.ready',
    TapOutside    = 'assist.tapOutside',
    TouchDevice   = 'assist.touchDevice',
  }

  /** The logger itself. */
  export const enum Log {
    Unserializable = 'log.unserializable',
    /** A `traceSend` builder threw; the trace was skipped. */
    TraceFailed = 'log.traceFailed',
  }

  /**
   * The settings WebView -- a separate compilation, same vocabulary.
   *
   * Written by the page itself, with one exception: `LiveApplied` is the engine
   * (`applyLiveSettings`, src/index.ts) reporting what a save off this page did
   * to the run in progress. The Quick Bar's namespace below is split the same
   * way, and for the same reason -- the event names what asked, not what wrote.
   */
  export const enum Settings {
    ClipboardExecCommandFailed = 'settings.clipboardExecCommandFailed',
    ClipboardGetFailed         = 'settings.clipboardGetFailed',
    ClipboardReadFailed        = 'settings.clipboardReadFailed',
    ClipboardSetFailed         = 'settings.clipboardSetFailed',
    ClipboardWriteFailed       = 'settings.clipboardWriteFailed',
    DetectMyTsumAsked          = 'settings.detectMyTsumAsked',
    DirectNowAsked             = 'settings.directNowAsked',
    Enabled                    = 'settings.enabled',
    EnableUnknown              = 'settings.enableUnknown',
    LiveApplied                = 'settings.liveApplied',
    LiveRead                   = 'settings.liveRead',
    Loaded                     = 'settings.loaded',
    NoneFound                  = 'settings.noneFound',
    PresetApplied              = 'settings.presetApplied',
    PresetDeleted              = 'settings.presetDeleted',
    PresetExported             = 'settings.presetExported',
    PresetImported             = 'settings.presetImported',
    /** No preset: the settings from before the first preset were put back. */
    PresetOwnRestored          = 'settings.presetOwnRestored',
    PresetRenamed              = 'settings.presetRenamed',
    PresetSaved                = 'settings.presetSaved',
    PresetStoreFailed          = 'settings.presetStoreFailed',
    ReportAsked                = 'settings.reportAsked',
    RoundDelaySkipAsked        = 'settings.roundDelaySkipAsked',
    UnlockLevelsNowAsked       = 'settings.unlockLevelsNowAsked',
    BuyBoxesNowAsked           = 'settings.buyBoxesNowAsked',
    ExportTsumListAsked        = 'settings.exportTsumListAsked',
    AutoSkillPrompted          = 'settings.autoSkillPrompted',
    BuyOpenCapsuleNowAsked     = 'settings.buyOpenCapsuleNowAsked',
    BuyOpenTenNowAsked         = 'settings.buyOpenTenNowAsked',
    Buy5to4NowAsked            = 'settings.buy5to4NowAsked',
    Saved                      = 'settings.saved',
    ShareCodeUndecodable       = 'settings.shareCodeUndecodable',
    ShareFieldIgnored          = 'settings.shareFieldIgnored',
    ShareKeyIgnored            = 'settings.shareKeyIgnored',
    ShareNoSlot                = 'settings.shareNoSlot',
    ShareSlotPrivate           = 'settings.shareSlotPrivate',
    ShareSlotRepeated          = 'settings.shareSlotRepeated',
    ShareSlotsOverflow         = 'settings.shareSlotsOverflow',
    StartCommand               = 'settings.startCommand',
    StoreRead                  = 'settings.storeRead',
    /** Took settings changed from GAP Companion (`remoteSettingsTake`). */
    RemoteRead                 = 'settings.remoteRead',
    Unserializable             = 'settings.unserializable',
  }

  /**
   * The Quick Bar -- the strip of live settings above the log.
   *
   * Written from both sides: the engine half (`src/quickbar.ts`) and the page
   * itself, which is its own compilation and carries its own logger, as the
   * settings page does.
   */
  export const enum QuickBar {
    Applied        = 'quickBar.applied',
    ApplyFailed    = 'quickBar.applyFailed',
    PausedRound    = 'quickBar.pausedRound',
    /** `onResume` pressed Continue and the board came back. */
    ResumedRound   = 'quickBar.resumedRound',
    /** `onResume` could not get the board back; the play loop takes over. */
    ResumeFailed   = 'quickBar.resumeFailed',
    /** The whistle: what a round in progress could not take is on now. */
    PendingApplied = 'quickBar.pendingApplied',
    PresetApplied  = 'quickBar.presetApplied',
    /** No preset from the strip: the settings from before the first preset were put back. */
    PresetOwnRestored = 'quickBar.presetOwnRestored',
    UnlockNowAsked = 'quickBar.unlockNowAsked',
    WrapUpAsked    = 'quickBar.wrapUpAsked',
    CoastAsked     = 'quickBar.coastAsked',
    /** A tsum picked for an unrecognised icon; `answer` is `myTsumPick`'s. */
    TsumPicked     = 'quickBar.tsumPicked',
    CopyShareAsked = 'quickBar.copyShareAsked',
    /** The camera chip; `answer` is `quickBarScreenshot`'s. */
    ScreenshotTaken = 'quickBar.screenshotTaken',
    /** The readout chip was tapped: the run's figures went to the clipboard. */
    StatsCopied    = 'quickBar.statsCopied',
    UnknownSetting = 'quickBar.unknownSetting',
    /** An enum setting sent a value it does not have; refused. */
    InvalidValue   = 'quickBar.invalidValue',
  }

  /** Script add-ons (src/addons.ts). */
  export const enum Addon {
    /** `gapAddonRegister` took an add-on (debug). */
    Registered = 'addon.registered',
    /** `gapAddonRegister` refused one: another API version, or the id is taken. */
    Refused    = 'addon.refused',
    /** An add-on's install, hook or action threw; the base carried on. */
    Failed     = 'addon.failed',
  }

  /** User direction requests (`requestUserDirection`, src/companion.ts). */
  export const enum Direct {
    /** A request opened: the phone shows the screen and waits for the user. */
    Asked = 'direct.asked',
    /** It ended: `outcome` continue, timeout or stopped; `ms` how long it took. */
    Ended = 'direct.ended',
    /** An unknown screen was not asked about: `reason` boot, moving or no-director. */
    Skipped = 'direct.skipped',
    /** Still unknown right after a timed-out request: the game is restarted instead of asking again. */
    RestartingApp = 'direct.restartingApp',
    /** The Debug tab's Direct queued a request on the run (`directNow`). */
    NowQueued = 'direct.nowQueued',
    /** `directNow` refused: `reason` no director or walkthrough. */
    NowRefused = 'direct.nowRefused',
    /** The phone's Take over was asked; the run takes over at its next wait or screen read. */
    TakeoverAsked = 'direct.takeoverAsked',
    /** The run took over: a request opens where it was. `inRound` when a round was on. */
    Takeover = 'direct.takeover',
    /** Take over on a stopped script: armed for the phone's start, a run for that request alone. */
    TakeoverStarting = 'direct.takeoverStarting',
  }
}
