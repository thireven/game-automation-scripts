# Changelog

All notable changes to the Tsum Tsum script. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

**One section per version, named for `package.json`'s `version`.** There is no
`[Unreleased]`: an entry goes under whatever version the package is on, and
bumping the version is what opens the next section. Cutting a release does not
close one -- `npm run release:*` publishes the section for the version it built,
and later work on that same version reopens and republishes it.

**`### Summary` opens every section, and it is the user-facing changelog.**
`npm run release:*` reads those bullets and nothing else to fill the `Message`
field of the catalogue entry -- the release note a player reads on a phone, in a
card a few lines tall. A bullet is:

- **one line**: a sentence, no sub-bullets, no wrapped paragraph;
- **one bullet per feature, not per change** -- a new skill is "Coronation Day
  Elsa skill added", and a later round of work on it is "Coronation Day Elsa
  skill improved by making clears faster". Every pass over the same feature
  folds into that one line; *how* it was done belongs in the sections below;
- about **what a player sees or does** -- a setting, a screen, a stats column,
  behaviour they would notice. If it can only be said in file, key or API names,
  it is not one;
- **never internals**: refactors, tooling, docs, detection plumbing, tests, and
  build or release machinery all stay below.

**Layout.** `**Additions**` first, its bullets grouped under an italic `*Area*`
line (`*Skills*`, `*Bubbles*`, `*Run control*` ...), then `**Fixes**` with flat
bullets. Release renders those lines as written, so the phone card and the
Discord post match this file. A Summary with no headings still works and ships
as a numbered list.

Keep the list short enough to read on that card; over `MessageMaxChars`
(`config.json`) the release refuses rather than shipping one that scrolls.

The sections under it are the internal record, for whoever works on this next:
everything that changed, user-facing or not, **one or two lines each** -- what
changed, and the one fact that explains why. Measurements, rejected designs and
long reasoning belong in the design docs (`OBSCURED_BOARD.md`, `LOGGING.md`,
`DRIVING_SCREENS.md`, `PAGE_DISPATCH.md`, `DEVELOPMENT.md`).

**Two things are filed elsewhere.** Versions before 1.0 are in
`CHANGELOG_0.x.md`. Coronation Day Elsa's entries go in `CHANGELOG_ELSA.md`
while she stays off the production build, so her work does not reach the
release note; they fold back in here when she ships.

## [6.1]

### Summary

**Additions**

*Tsums*
- The six newest JP tsums are recognised before a round and in the Tsum List: Driver Stitch, Queen Anna, Conductor Mickey+, Minnie+, Daruma Baymax and Winter Ariel.

**Fixes**
- Laundry Hero Stitch (Change), Master Shape-Shifter Maui, Dug, Raya+ and Jim Hawkins show their English names on the international game instead of their Japanese ones.

## [6.0]

### Summary

**Additions**

*Skills*
- Five new skills: Sorcerer Mickey+, KH2 Cloud, Alice & Cheshire, Magic Wand Change and Colorful Mickey (Set).
- Auto Set Skill Level takes the skill level from your Tsum List for the tsum you have selected.
- Rapunzel+ and Cinderella clear more, and Villains Set uses its skill as soon as the gauge is full.
- Coronation Day Elsa now plays as Burst, which earns about 2.6x the coins of her old skill.
- Marie, Miss Bunny, Rabbit, Moana and Horn Hat Mickey are now played by Burst+Bubbles. Saved settings switch over by themselves.

*Gameplay*
- Faster play, with shorter taps, quicker large Tsum detection and less waiting between chains and rounds.
- Maximum Chain Number can be set to 0 for no limit.
- Max round duration goes up to 24 hours.

*Quick Bar and presets*
- New Time out button that stops playing and lets the current round run out.
- New Screenshot button that saves the game screen without GAP's bar (needs GAP 4.17).
- Last round can be tapped while the script is running.
- Presets can be renamed, and No preset brings back your own settings.

*GAP Companion*
- Take over pauses the script so you can direct the game from your phone, and it can ask you for help on a screen it does not know.
- Your phone is notified when a run stops, a chore finishes or the script is stuck.
- Presets sync between your devices and your phone.
- Chore Now buttons work while the script is stopped, and workflows can restart the device.
- Tsum pickers show each tsum's level and skill level from your last Tsum List export.
- Supports GAP Companion add-ons, including one for monthly events.

*Boxes and stats*
- Buy open box can buy 10 at a time until the box is sold out.
- Buy 5▸4 Tickets buys as many 5▸4 Ticket ×1 as you set from the Item Store with Medals.
- When your tsum is not recognised, Which tsum? on the Quick Bar lets you pick it so its rounds are recorded.

*Platform*
- Requires General Automation Platform 4.0 or newer.

**Fixes**
- The game is reopened after a crash mid-round, and restarted when it is stuck on its startup screen.
- Bingo cards, the daily Login Bonus and the coloring event's tip no longer leave the script stuck.
- Sending hearts no longer stops partway down the friend list.
- Receiving mail one by one no longer crashes the game after 87 gifts or gets stuck on a new-tsum card.
- Bonus items no longer all flip on and off before a round.
- A round interrupted by another app picks up where it left off.
- Chernabog's and Dapper Hat Mickey's skills no longer make the script think the round is over.
- Auto Unlock MyTsum Level now works for a capped MyTsum on JP.
- Tall phones and phones with a camera cutout are lined up automatically, so the Special Screen Ratio setting is gone.

### Changed

- First production release of the 6.0 line. The Summary covers everything since 5.8; the detail is in the 6.0a and 6.0b sections below.
- Alice & Cheshire, Colorful Mickey (Set), Magic Wand Change, KH2 Cloud and Sorcerer Mickey+ are `ReleaseStatus.Production` (`src/skillOptions.ts`). So is the Buy 5▸4 Tickets row (`src/settings.ts`). Coin target stays Alpha, so a Production build hides it.

## [6.0b49]

### Summary

**Fixes**
- Point Battles no longer ask "Which Tsum?" before every battle.
- The daily Login Bonus dialog is closed instead of leaving the script stuck on it.
- Bingo cards no longer get stuck after a round: completed missions are tapped through and every reward is closed.

### Changed

- **Bingo card played through after a round** (`BingoCard`, `EventGiftBingo` in
  `src/data.ts`, `dismiss.bingoCard` in `src/pageHandlers.ts`). The animating
  card read as `unknown` and its BINGO! reward as `FriendInfo`, so neither was
  pressed. The card is tapped until its buttons appear (`EventMain`).
  Fingerprinted from INTL frames of a red card; the probes avoid the card
  colour, as the game has seven, and the character drawn across each card's
  cells. A long card gets 3 minutes before the score read gives up and counts
  a quarter toward the stall guard. The full-card "BINGO! complete" reward is
  covered too, from the game's own art rather than a device frame.

- **Login Bonus dialog recognised and closed** (`LoginBonus` in `src/data.ts`,
  `dismiss.loginBonus` in `src/pageHandlers.ts`). It read as `unknown`, so
  nothing pressed its Close. Fingerprinted on the cyan bands, the title and
  Close, from one INTL MuMu frame; `LoginBonusJp` covers the JP build's
  ログインボーナス! / とじる from one BlueStacks frame.

- **No MyTsum read on a pre-round screen without the button** (`src/roundStats.ts`
  `myTsumButtonShown`, `MyTsumButton` in `src/data.ts`). As of game 12.12 a Point
  Battle's pre-round screen has no MyTsum button, so the icon rect read the Start
  button background and every tsum came out as the same unknown (Woody 0.664).
  Now a read that is not confident checks the button first and, with none,
  logs `tsums.noButton` and leaves the tsum empty with no shot and no ask.
  Confident reads skip the check, so normal rounds are unchanged.

## [6.0b48]

### Summary

**Fixes**
- Startup no longer stalls on an empty white box over the splash screen: the game is closed and relaunched.

### Changed

- **Empty dialog over the splash restarts the game** (`src/dialogs.ts` `restartOnBlankDialog`).
  A native dialog with no text and no buttons is caught from the UI dump
  during `awaitAppUp` (from 8 s, every 5 s), before user direction, and
  before any dismiss attempt; up to 2 restarts a boot. It used to reach the
  restart only through the boot taps, so it asked the phone instead.

## [6.0b47]

### Summary

**Fixes**
- Sorcerer Mickey+ plays like 6.0b30 again: hat chains make big magic bubbles at the default Maximum Chain Number, with no pause before each chain.

### Changed

- **Sorcerer Mickey+ back to 6.0b30's armed chains**
  (`src/skills/sorcererMickeyPlus.ts`). Three 6.0b31 changes were undone:
  - `armedUncapped: true`: the default cap of 5 meant no armed chain reached
    the 7 a big bubble needs.
  - `chainHoldMs: 0`: the wait for tsums to settle (up to 1s) handed the play
    loop empty scans, which it counts as barren (and may answer with the Fan).
  - The chain counter read (60ms plus a capture before each armed release) is gone.

## [6.0b46]

### Summary

**Fixes**
- A stuck run now tells GAP Companion once restarting the game has not helped, even without the direction add-on.
- The game's own white popups (an event mission card) are no longer mistaken for Android dialogs.

### Added

- **Add-on hook `onChoreDone`** (`src/addons.ts`): called with the run and the
  timed job's `TaskName` when receive, send hearts, unlock or buy boxes
  finishes a turn that counts; not when it stood aside for a round, yielded to
  a Now sweep, or was stopped. Covers Now sweeps and workflow nodes. Additive,
  so `GAP_ADDON_API` stays 1.

### Fixed

- **Stuck runs notify** (`src/dialogs.ts`, `stall.notified`). The first
  `stall.givingUp` of a stall sends a `stall`-tagged alert through `gapNotify`.
  Before, a device without a director add-on gave up silently every 4 min (41
  min on an event mission card, add-ons gone after a relink).
- **Native dialog check asks the UI tree** (`src/dialogs.ts`,
  `dialog.notNative`). Past the boot and without a page hint,
  `dismissSystemDialog` acts on a light panel only if the uiautomator dump has
  a view inside it; the game's GL popups have none. No dump: pixels only, as
  before. Each look on that card had spent ~6 s on taps and a dpad Enter.

## [6.0b45]

### Summary

**Additions**

*Starter tool*
- On Windows the starter can start by itself when you sign in: "Start with Windows" on its page.

**Fixes**
- A game that restarts mid-round no longer leaves the script playing a round that is gone; it starts over from the title.

### Added

- **Game health in the log** (`src/gameHealth.ts`). `app.exit` logs Android's
  record of how the game last exited (crash, low-memory kill, force-stop) when
  it is found dead, with the crash buffer for a crash. `app.health`, once a
  round: frame rate 20 s in, CPU share, memory (PSS, native, Java, graphics),
  threads, free device memory and process age, to find what grows as the frame
  rate sinks over a long run.
- **Starter: start at sign-in** (`starter/bin/win/gap.ps1 -Autostart on|off`,
  tsum-stats' "Start with Windows" card). Both write `Tsum Tsum Starter.cmd`
  in the Startup folder, which runs `Start-Windows.cmd` minimized with
  `GAP_STARTER_NO_BROWSER=1` (no browser tab). Starter 1.11; the card needs
  the next tsum-stats release.

### Fixed

- **Game restarted mid-round drops the round** (`src/play.ts`, `play.roundLost`).
  The round's game process (`gameProcess`: main pid + start time) is recorded
  at round start. A different process when the game comes back, or on a title
  screen or a round-over look, loses the round: no stats row, no Stop-after-N
  count, no between-rounds delay, straight back in from the title. Without the
  shell, two title looks in a row. Before, it waited 20 s on the title and
  wrote an empty row.

## [6.0b44]

### Summary

**Fixes**
- Receiving mail one by one no longer crashes the game after 87 gifts.
- A game stuck on its startup screen or on an unanswered unfamiliar screen is restarted instead of waiting for hours.
- A game that crashes again while relaunching mid-round is relaunched again instead of the run stopping.

### Fixed

- **Mail one by one reopens every 80 gifts** (`src/mail.ts`,
  `gifts.receiveOne.reopen`). The game crashed after the 87th gift in one
  opening on both builds; closing and reopening the mailbox resets that count.
- **Buttonless dialog during startup restarts the game** (`src/dialogs.ts`,
  `dialog.restartingBlank`, at most 2 per boot). A blank box over the splash is
  the game hung while loading; nothing could close it.
- **Unanswered direction request restarts the game** (`src/tsum.ts`,
  `direct.restartingApp`). Asked again within 60 s of a timeout, the game is
  restarted instead. A JP run re-asked every 10 minutes for 3 hours.
- **Game dying again at relaunch no longer stops the run** (`src/appLifecycle.ts`,
  `src/play.ts`). `awaitAppUp` returns as soon as a launched game that came up
  dies (`app.diedOnLaunch`) instead of waiting its 30 s, and `awaitGameBack`
  relaunches a dead game every 3 s, not only the first time. Before, the
  second launch came 45 s in and the host had stopped the run at 30 s.
  `play.gameBack` is no longer logged when the run stopped instead.

## [6.0b43]

Re-released as 6.0b44; its entries moved there.

## [6.0b42]

### Summary

**Additions**

*Events*
- Works with the GAP Companion Events add-on: monthly event screens are handled for you (picking a mission and pressing Play), and you are asked on your phone when a mission needs a different My Tsum.

### Added

- **Add-on screen handlers** (`src/addons.ts`, `src/pageHandlers.ts`).
  `GapAddonHost.addScreenHandler({claims, handle})`: `dismiss.addonScreen`
  offers each unknown screen, on every look, to add-ons before the score wait's
  blind taps, the boot taps, user direction and the blind escape;
  `waitForScorePage` skips its blind tap on a look a handler acted on. Also
  `addStartCheck`: `nav.move.addonStartCheck` (before `startToGame`) offers the
  settled pre-round screen to add-ons, and a claim holds Start for that look.
  No cost without a handler. API stays 1 (additive).

## [6.0b41]

### Summary

**Additions**

*Quick Bar*
- Screenshot button: saves a clean screenshot of the game with GAP's bar hidden, whether the script is running, paused or stopped (needs GAP 4.17).

*Settings*
- Max round duration now goes up to 1440 minutes (24 hours), up from 60.

**Fixes**
- A run with Auto Play Game and every heart setting off now says "Nothing to do" instead of sitting silently after "Task loop started".

### Added

- **Quick Bar screenshot** (`src/quickbar.ts`, `src/quickbarPage.ts`,
  `src/quickbar.html`). A camera chip on page two calls `quickBarScreenshot`:
  `hideOverlay`, one `getScreenshot`, restore, then a PNG in the device
  folder's `screenshots/`. Always enabled and in the mid-run hotspot. Older GAP
  saves the frame with the overlay in it and says so.

### Fixed

- **Empty run warns** (`src/index.ts`). `buildRun` logs `run.noJobs` and shows a
  banner when no job was registered; the run stays up so a Now button or a
  Companion request can still queue work.

### Changed

- **Max Round Duration cap 60 → 1440 min** (`src/settings.ts`,
  `src/quickbar.ts`): the setting row and the Quick Bar clamp now allow up to 24 hours.
- **Global stats site's new address** (`gap-env.json`, `src/companion.ts`): the
  Round stats server default and Companion's "Share codes" link use
  `https://tsumstats.page`. The old address still takes uploads and redirects the rest.

## [6.0b40]

### Summary

**Fixes**
- Tall phones (Pixel 11 Pro and others with a letterboxed game) no longer loop tapping buttons on the home screen: the script finds where the game sits before it taps anything.

### Fixed

- **Tall-screen game area** (`src/tsum.ts`, `src/pathfinding.ts`, `src/pages.ts`).
  A Pixel 11 Pro (1080x2410, game at y 330..2250) never measured its letterbox:
  GAP's status line, placed off the guessed top, sat in the bar being read. It
  played on the centred guess (85 px off) or on tops read off boot frames
  (181, 70), recognised no hub in 20 hours, and its blind taps opened and
  closed Today's Mission in a loop.
  - `measureGameTop` counts a column only when its top and bottom bars agree
    (a run of 0 allowed, for a game flush with one edge), and needs four such
    columns with GAP's windows in the frame, three with them hidden.
  - While pending: the status line is withdrawn (`setReadTop(-1)`, first look
    300 ms later), banners are held, `sweep` answers only with anchor pages
    (`gameAreaAnchorPages`), the unknown-screen escape, the boot tap and the
    director ask send nothing (`holdBlindInput`, `screen.blindHeld`), and the
    stall guard waits.
  - A look needs the game process up 15 s and in front. GAP 4.16 hides its
    windows for it (`hideOverlay`, in a run only, backing off 2..16 s, and not
    again in that spell once a hidden look failed).
  - A measured top is provisional until an anchor page shows
    (`screen.areaTrusted`), and measured again after 90 s without one
    (`screen.areaUnproven`). A confirmed top goes to `game-area.json`; the next
    run checks it with one look and starts from it (`screen.areaLoaded`).
  - Past 90 s unmeasured it says so once ("Can't find the game on this screen
    yet") and looks every 5 s; past 3 min and 60 looks with the game in front
    it pauses the run with a message (`screen.areaPaused`; stops on a host
    without `pauseScript`).
- **`EventCardReveal` no longer matches black frames**: two `match: false`
  "not black" probes in the card's text box.

## [6.0b39]

### Summary

**Additions**

*Skills*
- Alice & Cheshire skill added (Beta): plays as Pair Tsum and taps the Cheshire faces as soon as they appear.

### Added

- **Alice & Cheshire skill** (`src/skills/aliceCheshire.ts`, `SkillType.AliceCheshire`,
  share `A`, Beta). Pair Tsum's two buttons, plus the faces Cheshire's skill
  leaves: each scan inside her window taps the violet faces it sees, and once
  more before each activation, whose cut-in took them in the 2026-11-30 JP
  recording. The window is read off the violet forest background beside the
  timer. The fuller version (Alice held for Cheshire, colour gauge reads) is on
  the local branch `alice-cheshire-pickhalves`.

## [6.0b38]

### Summary

**Additions**

*Companion*
- When the script raises a tsum's level cap, the companion app's tsum pickers show its new level without another Tsum List export.

### Added

- **Level-cap raises update `tsum_list_state.json`.** After each raise (the
  sweep and Auto Unlock MyTsum Level, via `raiseSelectedLevelCap`),
  `noteRaisedLevelCap` names the panel's tsum and re-reads its level, then
  writes that row's `level`/`levelCap`. Skipped with no list (or one without
  levels, or another build's), an unnamed or unlisted tsum, or a cap read below
  the list's. `at` keeps the export's date. Logs `tsumList.raiseNoted` /
  `tsumList.raiseSkipped`.

## [6.0b37]

### Summary

**Additions**

*Companion*
- The companion app's tsum pickers show each tsum's level and skill level from the last Tsum List export (export again to see them).

### Added

- **Level chips for the companion's tsum pickers.** `tsum_list_state.json` now
  keeps each tsum's `level`, `levelCap` and `skillMax` too; the `tsums` list
  sends `tags: [[level, 50], [skill, skillMax]]` (null when unread), and its
  listInfo `tagLabels: ['Lv', 'SL']` and a `note` dating them. `gapWorkflowDefineList`'s
  info takes `tagLabels` and a `note()` asked on each catalog.

## [6.0b36]

### Summary

**Fixes**
- If a sudden device shutdown corrupts the saved heart totals, the script now resets them instead of stopping at "Screen offset and size" on every start (merged up from 5.8).

### Fixed

- **Corrupt `hearts.json`**, merged up from 5.8 (details under [5.8] on 5.0):
  `readRecord` no longer throws on a file a battery death left zero-filled. It
  keeps only a record with numeric counts; otherwise it logs
  `hearts.recordUnreadable` and rewrites the file.

## [6.0b35]

### Summary

**Additions**

*Tsums*
- The four newest JP tsums are recognised before a round and in the Tsum List: Aladdin+, Alice & Cheshire Cat, Doctor Doom and Lady (Charm) (merged up from 5.8).

**Fixes**
- Buzz+, Gary, Judy & Nick, Daruma Minnie and Woody+ show their English names on the international game (merged up from 5.8).

### Added

- **Four JP tsums** (merged up from 5.8): `aladdinplus`, `alicepr`, `drdoom`,
  `ladycm` in `tsums.dat`, `tsumsCollection.dat` and `tsumNames.dat`. INTL's
  names for `buzzplus`, `gary`, `judypr`, `minnied`, `woodyplus` replace our
  own (sixth column).

## [6.0b34]

### Summary

**Additions**

*Stats*
- Which tsum? on the Quick Bar: when the selected tsum is not recognised, pick it from the closest matches and its rounds are recorded under it.
- An unrecognised tsum's pre-round screen is saved once, so its rounds can be filled in later.
- Stats screenshots are zipped into one file per day (GAP 4.15 or later).

### Added

- **Unrecognised My Tsum** (`myTsumUnknownSeen`, `src/roundStats.ts`): each
  unknown icon is kept for the run: ≥ 0.95 alike *and* the same nearest library
  tsum (art twins read 0.99 alike, so alike alone shared their picks). A stretch
  takes one `stats/mytsum-unknown-<stamp>.png`; an unreadable or flat icon one
  `mytsum-unreadable-`. Max 30 a run, only with Record round stats; empty `tsum`
  rows belong to the last such shot before them.
- **Quick Bar ask** (`.qb-ask`, `qbRenderAsk`): the 24 nearest tsums two at a
  time, then None of these; paused, every tsum (`myTsumAskList`). Widens the
  hotspot so it takes taps mid-run. `myTsumPick` names this round and the icon
  for the run and applies Auto Set Skill Level; '' declines it. Undo for 5 s
  (`myTsumUnpick`). ✕ lasts until the next pre-round arrival (`seen`).
- **Day zips** (`statsZipOldShots`): after a round's row and the add-ons' hook,
  once a UTC day (3 tries), past days' `unread-*` / `mytsum-*` PNGs go into
  `stats/screenshots-<day>.zip` (`-2`, `-3` if taken), removed only once zipped.
  Needs the host's new `zipFiles` (GAP 4.15+: synced before it returns, fails on
  a short read). Level 1: PNGs shrink ~7% either way, and 1 is faster than 6.
- **Channel recorded** (`ScriptChannel`, `src/data.ts`): `report.json`'s
  `script.channel` and `run.started`'s `channel` say `alpha` / `beta` /
  `production`, since a build can be made for a channel its version suffix
  does not name. The game bundle gets `$RELEASE_STATUS` stamped like
  `$VERSION`. The settings page sets `CHANNEL`, which newer GAP builds read to
  mark the bar's version chip.

### Changed

- **A build with no `--channel` takes the version line's channel**
  (`defaultChannelName`, `tools/release/config.js`): `6.0b34` builds Beta,
  `6.0a12` Alpha, `5.8` Production. It was always `config.json`'s
  `DefaultChannel` (Alpha), so every local build said Alpha on a Beta line. A
  local build now offers only what the next release will; `--channel Alpha`
  brings back Alpha-status skills and settings. `debug_deploy.ps1` follows.

- **Lorcana Aurora: two changes tried, neither kept.** Measured on one INTL
  device (level 6, Coin + 5▸4, base coins, rounds rotated): her play as it
  was 5,672 (8 rounds); keeping every bubble after the card for her next
  chain 5,382 (8); that plus a human's pace (one chain per scan, after the
  board is back) 4,940 (3), which filled her gauge ~36% slower.

## [6.0b33]

### Summary

**Additions**

*Skills*
- Coronation Day Elsa now plays as Burst, earning about 2.6x the coins of her old skill.

### Changed

- **`SkillType.CoronationElsa` plays as Burst** (`src/skills/burst.ts`), in
  the Burst group. Id and share letter `e` kept, so saved forms, presets,
  share codes and the stats sites carry over. Why, measured on one INTL
  device (level 6, Coin + 5▸4, base coins): her row sweep 3,239; her window
  handed to the play loop 8,757 at best; Burst 8,538 over 18 rounds. Her sweep
  slept 275 ms of each ~350 ms chain and held the gauge through the window;
  played fast, placing the ice and timing the break added nothing measurable.

### Removed

- **`src/skills/coronationElsa.ts`**, its `skill.elsa.*` events, and the
  per-tsum light-blur colour read only she used (`TsumPoint.local`): one
  image clone, blur and colour convert plus 5 reads a tsum, off every scan.

## [6.0b32]

### Summary

**Additions**

*Chores*
- Buy 5▸4 Tickets added (Beta): Now buys as many 5▸4 Ticket ×1 as you set from the Item Store with Medals, finding it wherever it is in the list.

### Added

- **Buy 5▸4 Tickets** (`src/itemStore.ts`, Chores tab → Item Store, Beta, count
  1-500, ±10 or ±1, default 50): opens the store's Item Store tab, taps each tile
  until the detail panel shows one ticket and the 5▸4 badge, paging with the
  arrows, then Buy → OK → "Purchase complete" per ticket. The badge bobs, so it
  is a 10x11 grid matched at ±4px (5▸4: 3-8, others 27+); the ×3 pack shares
  the badge but draws a stack. Stops on the count, a blue Buy, `OutOfMedals`,
  or 3 failures.
- The store is recognised ~1.5s before its contents load, so the Item Store
  tab is tapped only once the box row is drawn; the paging arrows are drawn a
  frame after the tiles (JP), so they are looked for over ~1s.
- Pages `ItemStorePage`, `ItemPurchaseConfirm` and the targeted
  `ItemPurchased` (the level-cap toast's sprite), from INTL and JP frames.

## [6.0b31]

### Summary

**Additions**

*Skills*
- Sorcerer Mickey+ skill improved: drop spots set per skill level, and while the hats are up chains keep to Maximum Chain Number and wait for the board to settle, for more big bubbles.

### Changed

- **Sorcerer Mickey+ drop spots by skill level** (`SorcererMickeyConfig.spots`,
  `sorcererLayout`): one layout per level, SL1-6, in place of one per hat count.
  SL1-2 now drop at (370,925) then (770,1255), a diagonal in place of one row;
  SL5-6's four spots move 5-15 px lower; SL3-4 unchanged. A hat row showing more hats than the level gives takes
  the nearest level's layout with that many.
- **Sorcerer Mickey+ chains at rest** (`sorcererSettled`): while armed, the
  longest chain is drawn only once each of its tsums sat still since the last
  scan and none is still clearing, or after 1s. On a 6.0b31 test build, 9 scans in hat
  windows drew a 7+ chain and all 22 bubbles dropped were small. Armed chains
  also read the game's chain counter (`board.chainDrawn`), and each logs
  `skill.sorcerer.chain`.
- **Sorcerer Mickey+ armed chains keep to "Maximum Chain Number"**: the
  window no longer lifts the cap; it still links one chain a scan.
  `SorcererMickeyConfig.armedUncapped` brings back the uncapped chains for
  testing.

## [6.0b30]

### Summary

**Additions**

*Skills*
- Sorcerer Mickey+ skill added (Beta): while his hats last, each magic bubble comes from the longest chain and is dragged apart, big ones first, so the blasts cover as much of the board as possible.

*Tsums*
- JP-only tsums have English names (Outdoor Mickey, Jim Hawkins, Spider-Man and the rest), shown in GAP Companion beside the Japanese one, and on the international game until it names them.

*Settings*
- Picking a skill sets Record round stats: off for an Alpha skill, on for any other.

### Added

- **Record round stats follows the skill pick** (`skillRecordsStats`,
  `src/skillOptions.ts`): the settings page's Skill Type dropdown and the Quick
  Bar's skill sheet switch it off for an Alpha skill and on for the rest.
  Presets, share codes and GAP Companion leave it alone.

- **English names for JP-only tsums** (merged up from 5.8): `tsums.dat` and
  `tsumsCollection.dat` get a sixth column, our own English name for the 86
  tsums the global build has not named, in its style. `myTsumLoadLibrary`
  uses it in place of the global name and as `english` for the companion; the
  second column still means "the global build prints this", which the stats
  catalog reads as "INTL has it".

- **Sorcerer Mickey+** (`src/skills/sorcererMickeyPlus.ts`, `mickeysplus`, share `S`, Beta, Unique group): the activation arms the hats; each
  scan links its longest chain only and drags the magic bubble it made (big first, never tapped) to 2-4 spread spots, top ones first, counted off the hat row; casts are waited out and the board let settle before each next drag.

## [6.0b29]

### Summary

**Additions**

*Gameplay*
- Coin target (Alpha): play each round to an exact number of coins for bingo missions, holding the skill near the target unless "always use skill" is on; these rounds are left out of round stats.

**Fixes**
- GAP Companion asks for direction on every unfamiliar screen, including moving ones, popups right after the game starts, and screens the script keeps getting stuck on.

### Added

- **Coin Target** (`src/coinTarget.ts`, `SettingKey.CoinTarget`, Alpha, `neverShared`): reads the live HUD counter
  each turn (`StatsRegions.liveCounters`; two equal reads, more for a value it cannot plausibly hold), counts chains
  and bubble pops not yet paid (wiki chart values, moved back by pauses), trims batches to fit, holds the skill within
  800 or 1.5x the largest measured activation (`CoinTargetAlwaysSkill`: only within 100 of the counter); its rounds
  write no round-stats row (`coinTargetSkipsStats`), once the counter is within 100 draws up to 3 cut chains a turn while they fit under counter + unpaid + bubbles, waiting on the counter only when nothing fits, then coasts.

### Fixed

- **Direction requests (IUD)** on every unknown screen (`directUnknownPage`): no 30-minute quiet after a timeout;
  a screen still moving after 30s is asked about; in the boot phase a screen unknown and still for 20s is handed
  from `nav.move.bootUnknown` to the ask; `catchUpBoot` no longer re-arms the boot for a process whose boot ended
  (`bootDoneFor`); only a UI-tree-confirmed native dialog is dismissed before asking; the stall guard asks before
  restarting the game; the gift loops in `mail.ts` ask before their blind escape.

## [6.0b28]

### Summary

**Additions**

*Box Buying*
- Buy open box 10 at a time until sold out: open a box with a 10-Time purchase in the store yourself, press Now, and it is bought 10 at a time (1 at a time for the last few) until it is gone.

### Added

- **Buy Open Box 10-Time** (`src/boxes.ts`, `buyOpenTenNow`): Buy Open Capsule's Now-only loop with a
  `tenTimes` flag. Taps no tab; 10-Time until refused (fewer than ten left), then 1-Time; stops on sold
  out, no Coins, no 10-Time button on the first pass, three misses, or 50 purchases (a Premium Box never sells out).

## [6.0b27]

### Summary

**Additions**

*Companion*
- Presets from the companion app can be turned into share codes for the settings page, through the Tsum Tsum Stats Presets page.

**Fixes**
- The Quick Bar no longer shows a preset's settings in place of the ones the run is using (such as the wrong bubble strategy, or skill level with Auto Set Skill Level on).
- Starting from the companion app, a workflow or Take-over uses the settings changed on the settings page or Quick Bar while stopped, not the previous run's.

### Added

- **Share-code table** (`tools/companion/shareCodes.js`, build step `build:codes`): writes
  `build/shareCodes.json` (SHARE_SLOTS with kinds, defaults, `share` ids and English labels, plus golden codes
  the page made) for the Tsum Tsum Stats preset gallery. The codec stays in `src/settings.ts`.
- **`gapCompanion().presetShare`** (`src/companion.ts`): GAP Companion's Export offers "Share
  codes", opening the Tsum Tsum Stats Presets page with the picked presets, which shows their
  share codes (adapter 2611102300 passes it on).

### Fixed

- **Quick Bar drew a preset over the run** (`qbTakeValues`, `src/quickbarPage.ts`): a preset
  picked while stopped stayed in `qbSent`, which only an apply's reply clears, so every
  state read of the next run showed the preset's values (e.g. Lv 6 while Auto Set Skill
  Level played 5).
- **Start settings changed while stopped** (`rememberStartSettings`, `src/index.ts`): page saves
  (`applyLiveSettings` with no run) and the Quick Bar's stopped taps and presets now update
  `last-settings.json`, which remote, workflow and Take-over starts replay. The Quick Bar also
  clears `qbSent` when a run starts.

## [6.0b26]

### Summary

**Additions**

*Companion*
- Add-ons can set the skill on the pre-round screen when My Tsum changes, before the round starts.

*Quick Bar*
- A brief notice over the Quick Bar says what the script or an add-on just did by itself. Tap it to dismiss it. It follows the page style and light or dark theme.

**Changes**
- The Marie, Miss Bunny, Rabbit, Moana and Horn Hat Mickey skills are removed; use Burst+Bubbles, which plays them the same way. Saved settings that pick one play as Burst+Bubbles.

### Added

- **Add-on hook `onMyTsum`** (`src/addons.ts`): called from `identifyMyTsum` when the pre-round
  screen's tsum is read with confidence; a throw stays in the add-on. Additive, so
  `GAP_ADDON_API` stays 1.
- **`applySkillBeforeRound`** (`src/quickbar.ts`): sets the skill from the pre-round screen,
  before the board is dealt; held settings are left for the whistle.
- **Preset links take `{auto}`** (`src/gapWorkflow.ts`): a list may name one preset field that
  is applied automatically, carried in the catalog's `presetLinks`.
- **Quick Bar notices** (`quickBarNotice`, `src/quickbar.ts`): a brief message drawn over the
  Quick Bar strip for a moment (a tap dismisses it), and said in the banner too, for
  something the script or an add-on did by itself.

### Removed

- **Five bubble skills** (`marie.ts`, `moana.ts`, `mickeyH2015.ts`): each was a
  fixed wait then `clearAllBubbles`, the same as Burst+Bubbles. Their
  `SkillType`, `UiText` and dropdown entries are gone; the old ids are registered
  on Burst+Bubbles (`RetiredBubbleSkills`, `src/skills/burst.ts`), and share
  letters h, m, o, r, y stay unused.

## [6.0b25]

### Summary

**Additions**

*Companion*
- Presets can be assigned to tsums in the companion app, for add-ons that use them.

**Fixes**
- Mocha, Pudding and Souffle are no longer listed as international tsums; they are JP-only.

### Added

- **Preset links** (workflow library, `src/gapWorkflow.ts`): `gapWorkflowLinkPresets(list, label)`
  names a catalog list whose items presets may be assigned to (catalog `presetLinks`); synced
  presets keep their `links` (`gapWorkflowParseLinks`), read with `gapWorkflowSyncedPresets()`.
  An add-on's registration is undone on a failed install (`src/addons.ts`). Needs the companion
  server's preset links (UI 5); without them nothing changes.

### Fixed

- **JP-only tsums** (merged up from 5.8): Mocha, Pudding and Souffle lose their
  English name in `tsums.dat` and `tsumsCollection.dat` (INTL ships their art
  and name strips, but they will never be released there).

## [6.0b24]

### Summary

**Additions**

*Companion*
- On the JP game, the companion app shows each tsum's English name too and finds tsums by it.

**Fixes**
- The skill (or another setting) no longer switches back on its own after a Quick Bar, preset or phone change, and Play no longer starts on an old skill until GAP is restarted.

### Fixed

- **Settings page stale form.** Incoming values skipped any focused control, so
  a tapped dropdown or switch never caught up until GAP restarted; every save
  then pushed the whole form, queueing the old skill for the next round (Quick
  Bar showed KH2 Cloud over Magic Wand Change), and Play built its command from
  it (Villains started as Burst). Now only a number/text field being typed in
  is skipped (`isBeingTyped`), and the page blurs on hide; a save sends and
  stores only the rows it changed (`saveSettings(settings, keys)`, a merge into
  the store); Play, the Now buttons and Detect catch up first
  (`syncFormForStart`: phone, store, run). The take logs list `skipped` rows and
  `settings.startCommand` carries `skill`.
- A preset's "No preset" values are taken from the store, not the form.

## [6.0b23]

### Summary

**Fixes**
- The Tsum List now names the five newest JP tsums (Lorcana Belle, Cruella, Donald and Woody, and Sorcerer's Apprentice Mickey+) instead of leaving them blank (merged up from 5.8).

### Added

- **English names for the companion** on a JP build: the `tsums` workflow list
  gives each item `en`, `round.start` / `round.end` carry `myTsumNameEn` and the
  state `info.myTsumEn` (null when the same as the shown name), and the screens
  bind them with the `name:` format, so the phone's Names setting applies.

### Fixed

- **Tsum List libraries**, merged up from 5.8: `tsumsCollection.dat` and
  `tsumNames.dat` rebuilt with the five JP tsums (807 portraits, 1458 name
  rows), the English names given since, and three redrawn JP name strips.

## [6.0b22]

### Summary

**Fixes**
- Dapper Hat Mickey's skill no longer ends the round early; the script keeps playing through its dance.

### Fixed

- **Fan greyed out by a skill cutscene**: Dapper Hat Mickey's 15-40s skill
  turns the Fan blue, so no `GamePlaying` entry matched and `confirmGameOver`'s
  20s grace ended the round. New `GamePlayingFanDisabled` reads Pause plus the
  blue Fan.

## [6.0b21]

### Summary

**Fixes**
- Auto Unlock MyTsum Level now sees a capped MyTsum on JP and raises its level cap.

### Fixed

- **MyTsum padlock on JP**: JP's level-up pill text is longer, so its padlock
  sits at x 472-488, not INTL's 496-514; the read never saw it. Read per build
  (`LevelUpMyTsumCard.lockXJapan`).

## [6.0b20]

### Summary

**Fixes**
- An event's free bonus item ("Make a wish upon a star!") no longer has the script tapping it and raising its popup on every round (INTL).

### Fixed

- **Event-forced free item on INTL**: the pink "1 time free" badge's text
  covers the right-end probe that reads JP's "1回無料", so the item read as
  unlocked and was tapped. `isBonusItemLocked` also reads the badge's solid
  top band (`outGameItemBadgeTops`).

## [6.0b19]

### Summary

**Fixes**
- When the game shows an error and returns to its title screen, the script closes the error and taps through the title instead of asking for direction.
- Chernabog's skill no longer makes the script think the round is over and stop playing.

### Fixed

- **Title screen after the game returns to it by itself**: an error or an
  in-process restart draws the title letterboxed (black below y ~1732), so the
  `TitleStart`/`TitleWait` bottom probes at y 1850 read black and the title read
  `unknown` until the user-direction ask. Moved to y 1700; full-frame titles
  still match.
- **Game error dialog** ("ERROR CODE: 601 ... Returning to Title Screen"): new
  `ErrorToTitle` entry, closed by `dismiss.errorToTitle`, and it starts the boot
  phase since no new process does. It read `FriendInfo`, which nothing closes
  mid-round.
- **False game over during Chernabog's skill**: its dark night-sky backdrop
  passed `TsumLevelUpSingleTsum` while the HUD stayed lit, and it outranked the
  GamePlaying entries on probe count, so one look ended the round. The
  level-up entries now also require Pause to be dimmed (`LevelUpDimmedChrome`).

## [6.0b18]

### Summary

**Additions**

*Skills*
- KH2 Cloud skill added: waits for the stronger second charge of his gauge before tapping, and uses the first charge if the round is about to end.

### Added

- **KH2 Cloud** (`src/skills/kh2Cloud.ts`, Beta, Unique group, share `C`): a
  burst that reads its own gauge ring (navy/cyan filling, gold 1st charge,
  pearl 2nd). A full pearl ring counts only once gold was first seen 0.8s
  earlier, or after 3 full reads over 1.5s: the 1st charge's flash and stray
  white flashes read as pearl too. A tap, new round, empty or dark ring
  resets it. Tuned on an 11-minute recording. `SkillGaugeRead.classify` now
  also gets `ts`.
- **KH2 Cloud: round clock read** (`cloudReadClock`): while gold is up, the
  clock's digits are matched against templates cut from the game's own font;
  1-5s left on two reads 50ms apart fires the 1st charge. Read every frame of
  the recording without a misread, and all 21 corpus captures.
- **KH2 Cloud: review fixes**: the ring now also reads the top slice, where
  the 2nd charge's pie closes last (it stayed gold for seconds while the rest
  read full); a warm peach top (a Cloud head flying over it) is not full; a
  full read is looked at again 150ms later; the held-full fallback counts
  reads in a row; a clock digit must sit in its slot. `skillGaugeMeansCrop`
  split out of `skillGaugeReadCrop`, which now classifies after releasing.
- **KH2 Cloud: the pearl's saturated band**: mint/teal/lime count as pearl,
  and a full ring may hold one cyan-looking point. Lossless captures show that
  band over ~100 deg (the recording's compression hid it), enough to keep a
  full 2nd charge from ever reading full. Checked on a render of the game's
  own gauge art (`GameUI_multiple_ff.xml`), matched to device screenshots.

## [6.0b17]

### Summary

**Fixes**
- Take over in GAP Companion no longer sends a notification when the script asks for direction at the same moment.

### Fixed

- **Take over answered by the script's own request**: `requestUserDirection`
  took a pending Take over but sent no `takeover: true`, so the server alerted
  the person who had just pressed it. It now marks that request a takeover.

## [6.0b16]

### Summary

**Fixes**
- Round stats record base coins for Magic Wand Clarice, which came back blank.

### Fixed

- **Base coins on Magic Wand Clarice**: RGB565 steps red by ~8, so her mint
  band (57|66,73,74) and the digits' edges (66,69,66) share a red step and 67
  breaks the digits. A last retry reads past art at `bandLo` 54, under the
  whole band, which then runs off the crop and is dropped. 50-56 read all 8
  unread-base shots alike.

## [6.0b15]

### Summary

**Fixes**
- Pressing Play twice no longer starts the script twice, which had two copies tapping the board at once so no chains were made (merged up from 5.8).

### Fixed

- **Double start**, merged up from 5.8 (details under [5.8] on 5.0): `start()`
  claims `gRunActive` before any native call, a start superseded while it
  waited steps aside (`run.startSuperseded`), and `stop()` stops waiting once
  a newer run holds the slot. Seen on a phone: a double Play while the resume
  hook spent 6 s on the pause menu built two runs, and an earlier run with
  three loops on one board made ~2,000 coins a round instead of ~5,000.

## [6.0b14]

### Summary

**Additions**

*GAP Companion*
- Presets sync both ways with GAP Companion: a preset saved, renamed or deleted on any device or on the phone reaches every device. Restoring an old backup or switching from 5.0 can bring back a deleted preset or add a "(device)" copy; nothing is lost.

*Presets*
- Rename a preset from the Save panel; workflows that use it keep working.
- New No preset in the preset list brings back your own settings.

**Fixes**
- Applying a preset now sets every preset setting, using defaults for the ones it leaves out.
- Stuck on an unfamiliar screen after restarting the game, the script now asks for help in GAP Companion; it used to never ask.

### Fixed

- **Direction asked after a game restart** (`directUnknownPage`): it skipped
  while `isStartupPhase` was on, which lasts until the friend page. A screen
  in the way after the hub (a JP dice event) kept it on, so a stuck run only
  escaped blind and never asked. Now it skips during the boot phase alone;
  `direct.skipped` reason `startup` became `boot`.

- **A preset overwrites, never merges**: the Quick Bar, a Skill step
  (`preset:<id>`) and the phone sent only the preset's own keys, and phone
  presets can leave keys out. All now set every preset field, `SettingDefaults`
  for the missing ones (`presetsFull`; the Quick Bar takes the set from the
  engine's `use` answer; `gapSettingsSchema` controls carry `default` for the
  adapter, left out when it does not fit, e.g. an enum option this channel
  lacks).

### Added

- **Two-way preset sync**: the device's list moved from the pages'
  localStorage into the engine (`src/gapPresets.ts`, generic like
  `gapWorkflow.ts`): `<device folder>/presets-app.gap.Tsum.json` plus a
  `.bak.json` twin written in turn (no rename native), unreadable never read as
  empty. Pages cache it and send ops (`gapPresetsRead` / `gapPresetsApply`:
  put, rename, delete, seed, each with the `base` it saw); the adapter calls
  `gapPresetsStore` / `gapPresetsAdopt` / `gapPresetsLocal`; a changing batch
  emits `gap.presets`. A new store seeds from the old mirror; a cache its marker
  does not match (pre-sync, a Restore, 5.0) is merged once by name.
  `npm run presets:check`, `npm run typecheck:presets`.
- **Rename** in the preset Save panel: keeps the preset's id, so `preset:<id>`
  steps survive (it used to be save-as plus delete).
- **No preset, and the preset in use remembered**: the store keeps `active`
  and `own` (device-local; no `ver` bump or `gap.presets`, carried over an
  adopt; `seq` picks the later of two files at one `ver`). Page ops `use`,
  `none`, `edited`, `put` with `use`; adapter global `gapPresetUse`. Both
  labels read it (`presetActive`) instead of matching values
  (`presetMatchName`, removed: a partial phone preset matched almost anything).
  Both sheets list No preset first; a hand edit of a preset row (controls,
  Quick Bar taps, a pasted code, Reset) sends `edited`, remote takes never do.

## [6.0b13]

### Summary

**Additions**

*GAP Companion*
- Take over also works while the script is stopped.

**Fixes**
- MyTsum detection names look-alike tsums it used to leave unidentified, such as Anniversary Mickey and Steamboat Mickey.
- Rapunzel+'s chain is no longer cut to a few tsums after a stall, and the script now says when the game stops taking her drags.

### Fixed

- **Rapunzel+ drags the game ignores**: on a player's run, 36 rounds of
  activations linked only the head (the game took DOWN and UP, not the moves,
  so it linked the head-to-release line) until a script restart; coins halved.
  A second head-only check in a row now stops the walk-backs (`headStallsMax`,
  28 moves, not 48) and sets `ignored`; three such activations in a row log
  `skill.rapunzel.dragIgnored`. The state itself is outside the script.
- **Rapunzel+ short replans**: a replan keeping under 75% of the route left
  (`replanKeep`) redraws the old route; the repeat-stall replan had cut
  18-chains to 2-9.

- **Pre-round art twins**: a pair closer than `minMargin` in the library could
  never be named (`mickey90th`/`mickeyb` are 0.036 apart: the crop cuts the
  hat). A twin now passes when it leads by `twinShare` (0.4) of the pair's own
  gap; pairs under `twinGap` (0.02) stay refused. 807 tsums drawn onto a real
  capture, 4,842 reads: none named wrong. `tsums.*` records carry the
  runner-up (`rival`, `rivalGap`).

### Added

- **Take over on a stopped script**: arms it and answers `start: true`; the
  phone's start runs that request alone (`takeoverOnly`): no jobs, no add-on
  run start, no game launch, events with `endsRun: true`, stopped when it ends.
  The Debug tab's Direct run skips add-on run starts too.
- **Versions in the log**: `run.start` and every `play.gameStart` carry
  `script`, `gap` and `game` (each installed build's `versionName`, from
  `dumpsys package`), so a rotated log says what it ran on.

## [6.0b12]

### Summary

**Additions**

*GAP Companion*
- Take over: pause the script wherever it is, even mid-round, and direct the game from GAP Companion until you press Continue.
- Stats: This run shows coins and medals per second, and Recent rounds shows each round's medals once you have earned any.
- Round button in the run bar: Stop after round, or Time out as on the Quick Bar.

**Fixes**
- Round stats record base coins more reliably on emulators: totals of 10,000-10,999, and Daisy, Minnie and Hero Style Stitch counts that came back blank.
- On JP, closing the Quick Bar mid-round resumes the round instead of giving it up as over.

### Fixed

- **Digit templates recut over 616 labelled glyphs** (30 unread-base shots off
  three emulators and the collection panel added): the dimmed RGB565 '0' led
  '6' by 0.021, so every 10,xxx was blank, and 6.0b9's one-sample `'0b'` sat on
  the thin '9' (Daisy's 490, Minnie's 6,990). `'0b'`/`'6b'` are now cut from
  their closest samples. 124 of 124 device shots read right (was 79), one of
  them 10,924, which the old set wrote as 10,124.
- **Past-art read splits a two-digit join**: Stitch's 9,442 ("44" bar to bar);
  a box wider than two digits still fails.
- **`GamePauseJp`**: the JP pause menu's buttons sit ~100px lower, so only
  ClosePage matched it; the Quick Bar's resume pressed nothing and the round
  was assumed over, its rest recorded as a 19s round (725 coins/s).

### Added

- **Companion rates**: `baseCoinPerSec`, `finalCoinPerSec`, `medalPerSec`
  readouts, over time in rounds like the Quick Bar copy's PerSec. Sent as
  two-decimal text, since the phone formats numbers to one decimal.
- **Recent rounds' Medals column**: a second table behind `when: totals.medals`,
  so a device whose totals hold no medals keeps the four-column table.
- **Take over** (the companion's `direct.takeover`): `gapDirect('takeover')`
  only flags it; `takeoverPoint` opens a request at the run's next `Tsum#sleep`
  slice, screenshot or task-loop turn, so a stuck loop or a round still yields.
  Bookkept like a pause (`pauses`, `boardHeld`); its events carry
  `takeover: true` so the push is silent. `canTakeOver` state flag; refused
  while paused or recording a walkthrough. `onPause` / `onResume` guard it off
  the host's thread.

### Changed

- **GAP Companion's run bar has a Round menu** (the companion's bar menu
  entry): Stop after round (`wrapUp`, was "Stop after this round") or Keep
  playing, and the new `timeOut` action, the Quick Bar's `coastThisRound`.
  Its refusals are `no-round` and `not-playing-yet`.

## [6.0b11]

### Summary

**Fixes**
- Round stats are still recorded when GAP Companion directs the game off a screen after a round (like the JP event's page).

### Changed

- **Score-page wait asks for direction itself**: once its taps are stuck it
  calls `directUnknownPage` instead of giving up, and moves its 60s cap on by
  the time the request took, so after Continue the tally is still read. A new
  screen after Continue is tapped as usual, the same screen asked about again;
  no director or no answer gives up as in 6.0b10.

## [6.0b10]

### Summary

**Fixes**
- A screen after a round that taps cannot clear (like the JP event's page) now asks GAP Companion for help in about 10 seconds instead of a minute.

### Changed

- **Score-page wait stops when its taps change nothing**: the overlay taps
  read `ScreenSettle`'s grid first, and 5 in a row unchanged (`StatsStuckTaps`,
  ~9s) end the wait with `stuck` in `stats.scorePageGaveUp`. The JP event page
  that needs a drag used up all 60s every round, so the phone was asked ~58s in.
  In past logs, 19% of the overlays that cleared on their own took over 10s, so
  the check looks for "nothing changed" instead of capping the time.

## [6.0b9]

### Summary

**Additions**

*Skills*
- Magic Wand Change skill improved by popping its heart bubble as soon as it appears.

**Fixes**
- Round stats record base coins for Magic Wand Daisy when her coins have a 0 in them.

### Fixed

- **Second '0' template (`'0b'`)**: MuMu's counter at `themedLo` draws '0' thin
  and leaning right, which led '6' by 0.021, under the margin floor (Daisy's 1,038 and 1,057).

### Changed

- **Magic Wand Change pops its heart bubble the scan it shows**: each
  activation leaves one bubble mid-board, and the Bubble Strategy held it like
  a game bubble (~1s each time, `minAgeMs`). A new skill hook, `watchBubbles`,
  sees each scan's Hough bubbles first; this skill taps the one with a
  pure-white rim, its pink or lavender heart inside and no white past the rim
  (a cut-in's face). On Minnie and Daisy recordings it fires on the bubble's
  first or second frame; false taps ~0.04% per circle, mostly in cut-ins.

## [6.0b8]

### Summary

**Fixes**
- Round stats record base coins for Hero Style Stitch too.

### Fixed

- **Base coins past themed HUD art**: Hero Style Stitch's flowers dim to the
  digits' own grey and run off the base-counter crop, so both floors failed on
  a clipped glyph. After both fail, a last retry (`pastArt`, at 40 then 67)
  skips blobs on the crop's edge, refuses joined boxes and needs half a glyph
  height clear either side of the number. Corpus, 197 recording frames and 564
  debug shots read as before; only the Stitch shot changes (to 9,196).

## [6.0b7]

### Summary

**Fixes**
- Round stats record base coins for the Change tsums on MuMu too.
- Auto Unlock MyTsum Level no longer checks the wrong tsum while a Level Up glow covers yours.

### Fixed

- **Themed base-coin floor on MuMu**: MuMu captures RGB565, where Daisy's
  dimmed band reads (74,65,74) and the digits (74,77,74), so `themedLo` 65
  still let the band in. Now 67: 66-69 read every MuMu unread-base shot.
- **MyTsum card hidden whole**: a Level Up glow can hide the MyTsum's card
  with no blue left to step up from, so the next card was read. The stack is
  centred on `stackMidY` (958) at every size, so a first card missing shows
  as the stack sitting half a pitch low.

## [6.0b6]

### Summary

**Additions**

*Chains*
- Maximum Chain Number can be set to 0 for no limit: the script links the longest chain it finds. Stepping down from 3 goes to 0, and up from 0 goes back to 3, on the settings page, the Quick Bar and GAP Companion.

*Skills*
- Magic Wand Change skill added: plays as a burst and taps the locket as soon as it appears, so the round no longer stops there.

**Fixes**
- Round stats now record base coins for the Change tsums, whose game screen has its own colours.
- Auto Unlock MyTsum Level now notices when a Change tsum, or a MyTsum whose ears or bow stick out, is level locked.

### Added

- **Magic Wand Change skill** (`src/skills/magicWandChange.ts`, Beta, share
  `W`): a burst for Magic Wand Minnie, Daisy and Clarice. Their locket stops
  the round and dims the Fan, so the board stopped fingerprinting and the
  script sat in `confirmGameOver`. Pause lit with the Fan dimmed is the tell
  (the locket pulses near-white and its gem is each tsum's colour); seen on a
  scan or a `confirmGameOver` poll, it taps mid-board, at most once a second.
  New `SkillHandler.watchHudLost` hook, called from `confirmGameOver`.

### Fixed

- **Change tsums' themed HUD**: dimmed, its pastel chrome reads 147-208, so
  `LevelUpDimmedChrome` (cap 120) missed the level-up panel, and with it the
  base-coin and MyTsum-cap reads; the cap is now 250
  (anything the overlay dims). On the panel the band round the coin pill
  clears the counter's floor of 40 and hides the digits, so `baseCounters`
  gets `themedLo` (65, set by Minnie's band at 63), retried on the same crop
  when 40 reads nothing.
- **Level-up with a big-eared tsum in panel 4**: `TsumLevelUp5to4Bonus`'s
  (450,1271) gutter probe landed on the icon's ear; moved to the left margin
  at (230,1340).
- **MyTsum cap read off a broken first card**: Minnie (Change)'s ears cut her
  card's gutter run to 120 (a card needs 170), so nothing was read; a "Level
  Up" glow did the same and the next card was read as the MyTsum's. The read
  now steps up from the first whole card by `cardPitchY` (236).

### Changed

- **Maximum Chain Number takes 0** (`SettingSpec.allowZero`, generic):
  `clampToRow` on the page and `data-zero` on the Quick Bar cell snap 1–2
  away from the current value; the engine does the same in `maxChainSnap`
  (Quick Bar apply, and GAP Companion's set while stopped). The phone gets the
  row as 0–15, since its contract has no "0 or 3–15". Run order shows
  `FlowPlanNoLimit` at 0. The planner already read 0 as no cap.

## [6.0b5]

### Summary

**Additions**

*Quick Bar*
- Time out button on page two: stops playing the current round and lets it run out; its time stops counting at the tap, so coins per second stay fair. Works while the script is running.
- Last round can now be tapped while the script is running, not only when paused. It and Time out sit at the end of page two's bottom row.

### Added

- **Time out** (`coastThisRound`): sets `coastAsked`, which the play loop
  takes into the Max Round Duration coast. `roundCoastedAt` stamps the press,
  and `roundPlayedUntil` ends `duration_seconds`, the run clock and
  `round.end`'s seconds there; the rest of the row is recorded as normal.
- **Time out and Last round live mid-run**: `.qb-time-out` and `.qb-wrap-up`
  moved beside the side column and `qbNameHotspot` widens the host rect over
  them on page two; they are enabled whenever a run is active.

## [6.0b4]

### Summary

**Fixes**
- Sending hearts no longer keeps dragging at the bottom of the friend list.
- Tiara Minnie+ no longer stands still for 6-9 seconds when her skill trigger turns out to be false.

### Fixed

- **Tiara Minnie+ idle after a false trigger**: 28 of 30 misses on a player's
  device left the 2-to-6 count untouched, so no choice screen had come up, yet
  each waited out the full 3 s bubble and 6 s choice windows. The bubble wait is
  now 1 s (real ones read within 0.5 s), a cloud that has not cleared 2 s after
  the read ends the attempt (`skill.tiara.cloudStayed`), and scanning stops 2 s
  after it clears. A miss now saves a rate-limited screen (`skill.tiara.missShot`)
  and `skill.tiara.unsure` logs the centres each scan named.
- **Heart list end read as moving**: the settle after each drag often returned
  on its first poll while the list was still bouncing back (most of the view at
  the bottom is plain blue), so every drag there read 14-28 points moved and
  the sweep ran out its time. The friend list now also waits until two reads of
  its own sample agree (`FriendListSample.pollMs`).

## [6.0b3]

### Summary

**Fixes**
- When the game crashes mid-round, Auto launch now reopens it instead of the run stopping.
- Long runs no longer earn fewer coins hour by hour (play slowed until the script restarted).

### Fixed

- **Clearing ledger leak**: every drag's tsums were kept forever, since only
  Rapunzel+'s look pruned them; each bubble tap and skill walked the whole list.
  Skills per round fell from ~65 to ~10 over a run and coins by up to 75%.
  Cleared spots are now dropped on every record.
- **Game away mid-round**: a game with no process is relaunched at once, and the
  backgrounded-game relaunch moved from 30 s to 15 s. At 30 s the host's own
  30 s stop for a game with no task always fired first, so a crash ended the run.

## [6.0b2]

### Summary

**Fixes**
- Receiving mail one by one no longer restarts the game over and over on emulators with little free memory (merged up from 5.6).

### Fixed

- **Mail one by one**: the low-memory restart is removed (see 5.6).

## [6.0b1]

### Summary

**Additions**

*Play*
- Faster play: shorter taps, quicker large Tsum detection, and less waiting between chains, between rounds, and while sending hearts and opening mail.

*Skills*
- Colorful Mickey (Set) skill added (Beta).
- Auto Set Skill Level added: takes the skill level from your Tsum List for the selected MyTsum, warns before the run if the list is missing or a week old, and follows tsum changes made during a pause.
- Rapunzel+ skill improved: bubbles no longer pop around her activation, her chain no longer runs into dead ends or tsums still clearing, draws faster, and starts from a lantern when one is on the board.
- Cinderella skill improved: her strokes steer round tsums still clearing from the last one.

*GAP Companion*
- Your phone is notified when a run stops after its round (with that round's score and coins) and when a chore started with Now is done.
- Chore Now buttons work with the script stopped: it starts, does that chore, then stops again.
- A screen the script doesn't know can wait for your direction from your phone instead of being escaped, and the Debug tab's "Direct from phone" pauses the script so you can direct the device.
- Workflows can restart the device, every time or only when the script has slowed down, and carry on at the next step.
- Some GAP Companion features now come as add-ons, sent to the accounts that have them.

*Quick Bar*
- Copy code can now be tapped while the script is running.

*Platform*
- Requires General Automation Platform 4.0 or newer.

**Fixes**
- Game startup taps straight through the opening video and TAP TO START to the home screen, whatever the month's title art.
- A round interrupted by another app picks up where it left off, pressing Continue on the pause menu.
- A ready skill no longer waits a few seconds while effects cover the Pause and Fan buttons.
- Villains Set uses its skill as soon as the gauge is full.
- Bonus items no longer all flip on and off before a round.
- Sending hearts no longer stops partway down the friend list, including at a run of look-alike friends or friends with low scores.
- Receiving mail one by one no longer gets stuck on the new-tsum card after opening a tsum box.
- No longer gets stuck on the coloring event's mission tip after a round.
- Box Buying finds the Select Box in the Japanese game, where it can be the last of three boxes shown.
- GAP Companion no longer asks for directions on loading or startup screens, or when the game restarts itself for an update.
- Starting from GAP Companion no longer resets your settings to the defaults after a script update.
- Long screens with uneven black bars (phones with a camera cutout) are recognised automatically, Auto Launch included; the Special Screen Ratio setting is gone.

### Changed

- **6.0b1 opens the 6.0 beta**: Colorful Mickey (Set) moves from Alpha to Beta. Its Summary covers 6.0 since production 5.4, less what 5.0b5-b10 already shipped; 6.0a21 was never cut and its entries are filed here.
- **Letterbox measured on every screen taller than 16:9** (`measureGameTop`, `Tsum.measureGameArea`): six columns, both bars, a reading kept only when the opposite edge is bar too, two frames in agreement; retried from `screenshot()` for up to 90 s so Auto Launch works. The old one-column walk up from the centre stopped at GAP's status line in the top bar (offset 252 for 343) or read a frame with no bar (0). The Special Screen Ratio setting and the sidecar's `specialScreenRatio` field are removed.

- **`CODEMAP.md` is an index again** (36 KB from 93 KB): the per-file tables
  (source map, skills, tooling, what a change has to touch) moved to
  `SOURCEMAP.md`, which `map:check` reads together with it.

- **Rapunzel+ routes by Gaston's rules** (`buildClearHops`, now shared in
  `pathfinding.ts`): no hop passes near a third tsum or through a bubble, which
  in her colour-blind window links it out of order. Over 300 synthetic boards
  the chain is as long, and clipped routes go from 64-85% to 0.
- **Rapunzel+'s drag is one MOVE per tsum held 30ms** (was three events, ~35ms; 20ms stalled 18% of drags),
  read against the game's chain counter at tsum 6 and every 8 after; a stall
  walks back to the chain's end and replans (`rewinds` in `skill.rapunzel.done`).
- **Clearing ledger** (`BoardFlux` in `board.ts`): each drag records its tsums
  and when each is gone (`popStartMs` + k x 90ms, `feverScale` 0.6 in a Fever,
  paused `cutInMs` by an activation, flushed by a bubble pop); scans drop those
  circles only for Rapunzel+'s look after her cut-in (`fluxFilter`): on every
  scan it halved the play loop's pace (8.9 to 4.7 drags/s) for no fewer dead
  scans. Timings past Gaston's 90ms are NOT MEASURED.
- **Rapunzel+ goes for her cap fast**: the light gate gives up at 1.8s (was
  2.5s, hit by half the activations); a look is retaken once, when its plan is
  under 75% of the cap or short of it with tsums still clearing (then after
  most have cleared, `clearedWaitMs`); no end-of-drag counter read; no post-chain settle (her
  flash clear and lantern columns go into the ledger).
- **Cinderella picks each stroke** off the ledger (`cinderellaPickStroke`): the
  half and direction with the longest free run, cut at the first clearing tsum.
- **A ready gauge fires through a covered HUD** (`SkillHudMissGraceMs`):
  `useSkill` skipped its gauge read whenever the look matched no page, and on a
  Rapunzel+ trace the Pause/Fan rail missed in runs of up to 3.6s right before
  activations. A look matching nothing, with a full board scanned in the last
  1.5s, now reads the gauge (logged as `hudMissed` on `skill.use`).
- **No bubble pops round Rapunzel+'s activation** (`popsAfterActivating`):
  none in `beforeActivate` (her route goes round bubbles), `link` checks the
  gauge before a chain's strategy pop, and scan-time pops wait while the gauge
  reads full. A pop's refill was frozen through the cut-in and landed under
  her drag (47% of such drags stalled, against 18%).
- **Rapunzel+ confirms a stall before walking back**: a second counter read
  must agree, and a count below the last read is a misread. A popup's 1 once
  walked a healthy 17-chain back to its head, doubling the drag to 1.6s.
- **Rapunzel+ holds the head 80ms** before the first move (`headHoldMs`):
  27% of 187 activations stalled, nearly half at the first link.
- **Rapunzel+ prefers her own tsums** at equal length (`prefer` in
  `findLongestTsumPath`): each one in her chain took ~0.19s off the next
  gauge refill over 157 activations; synthetic boards go 4.7 to 6.6 per chain.
- **Rapunzel+ starts on a lantern** (`rapunzelLanterns`): found by its lemon-yellow
  sun (18 of 20 hits real on a 40s recording), chosen when its chain is at least
  75% of the best (`lanternKeep`).

- **Unknown screens wait before asking** (`directUnknownPage`, `direct.skipped`):
  no request while the game starts up (`isStartupPhase`, boot), none until the
  screen has stayed unknown 10s (looked at again, untapped), none while it still
  moves (the escape after 30s), and a native dialog is dismissed first. Asked
  on the first look, the phone got a screenshot of whatever came next.
- **The data download prompt starts the boot phase** (`observe.startupPhase` on
  `ExtraUpdate`): an update restarts the game in its own process, so neither a
  launch nor `catchUpBoot`'s process age saw it booting.
- **A heart sweep ends only with an end in view** (`friendListEndInView`,
  `FriendListEnds`): the invite banner below the last row, or rank 1's badge.
  A 4-row drag over look-alike alt accounts read as unmoved and ended a
  607-friend sweep at rank 373; a still read with no end in view now carries
  on (`hearts.listStill`, up to 10 in a row).
- **Zero-score test reads every 4px to x 768** (was every 20px to 760): a
  3-digit score fell between the samples and stopped the sweep at the low scorers.

## [6.0a20]

### Summary

**Additions**
*Quick Bar and settings*
- Copy code on the Quick Bar can now be tapped while the script is running.

**Fixes**
- Box Buying now finds the Select Box in the Japanese game, where it can be the last of three boxes shown.

### Changed

- **Copy code mid-run** (`qbSetEnabled`, `qbNameHotspot`): the chip is never
  disabled, and on page two the host hotspot widens over it. The host drops
  the script's own taps in that rect, so it widens only while page two is up.

### Fixed

- **JP Select Box** (`readBoxTabs`, `BoxStore.icon3`): JP shows five boxes three
  at a time, so the third tab can be the Select Box. Its icon is now read there
  instead of always taking it for Happiness. `openBoxTab` also no longer
  mutates `BoxStore.order3`.

## [6.0a19]

### Summary

**Additions**
*Stats*
- Share round stats now adds your rounds to the global Tsum Tsum Stats site without the starter.

**Fixes**
- Bonus items no longer all flip on and off before a round.
- Sending hearts no longer stops partway down the friend list.
- GAP Companion no longer asks for directions on the game's startup screens after the game restarts on its own.
- Starting from GAP Companion no longer resets your settings to the defaults after a script update.

### Changed

- **Share round stats**, merged up from 5.0 (details under [5.4]).

### Fixed

- **Bonus items read before they are drawn** (`awaitBonusItems`, `bonusToggleState`): the slots show grey "Coming Soon" placeholders for ~350ms after StartPage already fingerprints, and `b > 128` read most of them as the wrong state, so ~1 round in 5 toggled every item twice (~7s). Exposed when the pre-item settle was skipped (6.0a12). The check now waits for each toggle to be gold (on) or blue (off).
- **Stillness after a tap only counts if the screen moved** (`settleScreen`, `stillSinceTouch`): a game slow to react (a server call) holds the old screen still, and the nav rest skip then let the mover tap twice. A settle that saw no movement now leaves the rest and the pre-item settle in place.
- **Heart list ends always get their recheck** (`friendListMovesAfterAll`): gating it on a visibly slow send (6.0a12) let the spinner after an ordinary send end the downward half at 21 of 36 screens (4 of 45 sweeps). `hearts.listEnd` now logs `lastSent`.
- **Boot phase for restarts the script did not make** (`catchUpBoot`, `nav.move.bootUnknown`): a game restarted by a crash, the user or the OS showed its splash and video before any title screen began the phase, so each one went to the director as an unknown screen. An unknown screen on a game process younger than the boot budget now starts the phase from the process start. Logs `app.bootCaughtUp`.
- **Remote start lost its settings on an update** (`deviceSettingsPath`, `moveOldSettingsFiles`): `last-settings` and `remote-settings` lived in the script folder, which every update replaces whole (GAP installs one the moment a run stops), so the next GAP Companion start ran with `SettingDefaults`. They now live in the device folder as `last-settings.json` / `remote-settings.json`; the old files are moved there on first use.

## [6.0a18]

### Summary

**Additions**
*Skills*
- Auto Set Skill Level improved: pressing Play without a recent Tsum List opens the settings page with a warning that must be dismissed before the run starts, and the skill level updates when you change tsums during a pause.

**Fixes**
- Play with the settings page closed no longer does nothing when Auto Set Skill Level has no current Tsum List.

### Changed

- **Tsum List prompt** (`autoSkillPanel`, `onAutoSkillStatus`): drawn as a warning (border, band and icon in `--warning`). Play from the floating bar now opens the page with it (`JavaScriptInterface.showSettings`, GAP 4.8+; an older host starts and the run's banner warns). Buttons are now Run Export Tsum List now / Ignore and start / Close; nothing starts until Ignore and start.
- **Resume re-reads the MyTsum** (`resumeRereadMyTsum`, `onResume`): out of a round, a resume on the pre-round screen runs `identifyMyTsum` again, since the router saw no arrival there; that re-applies Auto Set Skill Level.

### Fixed

- **Play with the page closed** (`onEvent`, `onAutoSkillStatus`): the prompt opened inside the hidden page, so nothing started and nothing showed.

## [6.0a17]

### Summary

**Additions**
*Skills*
- Auto Set Skill Level added: takes the skill level from your Tsum List for the selected MyTsum, and asks you to export the list if it is missing or a week old.

### Added

- **Auto Set Skill Level** (`SettingKey.AutoSkillLevel`, on by default, a share slot): `identifyMyTsum` calls `applyAutoSkillLevel` on the pre-round screen, which sets `skillLevel` (and the run's settings object, so the stats row records it) from `tsum_list_state.json`. A tsum the list lacks keeps the typed level.
- **List file keeps skill levels** (`tsumListSaveFile`): each row now carries `skill`. A file from before this has none and counts as missing.
- **Start prompt** (`autoSkillPanel`, `tsumListStatus`): Play asks the engine about the list first. Missing or old opens a panel (export now / start anyway / cancel); stale (over 7 days) asks once a day. A start with no page (Companion, workflow, restart) gets a banner and a `tsumList.autoSkillNoList` warning instead.

## [6.0a16]

### Summary

**Fixes**
- Receiving mail one by one no longer gets stuck on the new-tsum card after opening a tsum box.
- No longer gets stuck on the coloring event's mission tip after a round.

### Fixed

- **Coloring event mission tip** (`EventTip`, `dismiss.eventTip`): the tip card the game opens when a new mission unlocks read as `ClosePage`, which the score wait never taps, so the round sat there until the wait gave up. It now has its own fingerprint and its Close is pressed.
- **Mail tsum box** (`isMailTsumCard`): the one-by-one loop read the reveal card as nothing and tapped the gift dialog's Close spot, mid-card, until it gave up. It now matches `BoxPurchasedPage` minus its foot probe (under the Quick Bar) and taps that card's Close.

## [6.0a15]

### Summary

**Additions**

*Debug*
- Debug tab's "Direct from phone" closes the settings and pauses the script so you can direct the device from GAP Companion.

### Added

- **Debug tab's Direct button** (`askDirectNow` → `directNow`): queues one `requestUserDirection` at the loop's next free turn (`JobPriority.DirectNow`); on a stopped script it starts a run for that request alone, which stops when it ends. Refused without a director add-on.

## [6.0a14]

### Summary

**Fixes**
- Villains Set uses its skill as soon as the gauge is full, instead of waiting up to a couple of seconds or letting a full gauge go unused.

### Changed

- **Villains Set reads its own gauge** (`SkillHandler.gauge`, `villainsGaugeClassify`): 16 patches round the button's pie, full on the yellow glow, its near-white peak or a closed pie. The stock pixel sits on the villains art and read full on 73% of frames; the new read says full on 5.8% of live reads, and a full gauge is tapped 34ms after the first read that sees it (90% within 0.23s). The near-white peak lasts 0.4-0.7s and came first on a third of activations; 27 of 32 taps in it fired.
- **Villains Set's 1.8s hold is gone**: false-full taps kept re-arming it, so a gauge that filled inside one waited it out. It now has the 300ms hold of the other bare-tap skills (`SkillTapHoldMs`).

## [6.0a13]

### Summary

**Additions**
*Gameplay*
- Faster play: less waiting between chains, between rounds, and while sending hearts and opening mail.

*Settings*
- Buy Open Capsule and Export Tsum List are out of beta.

### Changed

- **Buy Open Capsule and Export Tsum List out of beta, Share Round Stats alpha-only**, merged up from 5.3 (details under [5.3]).
- **One pass on the way to the board**: the `GamePlaying` nav plan looks once, not twice. The second pass only re-looked 100ms later, and `drive` confirms the arrival anyway (~0.3s a round).
- **Share round stats no longer re-reads history**: a file whose last row is already sent is skipped off that one line, and past days' sent files are not read again. Every pass used to parse every day's CSV (~1s a round at 90 days on the emulator).
- **Tally numbers read together**: `readSettledStatsNumbers` reads every field in turn with one 350ms gap between passes, instead of a gap per field. Each field still needs two agreeing reads (~0.7s a round with a medals row).
- **No second settle before the bonus-item check** when the Play hop's settle saw the screen still under 500ms ago and nothing has touched it since (`stillSinceTouch`; the touch wrappers stamp `touchedAt`). Otherwise it settles as before (~0.4s a round).
- **Large-tsum read every 4th scan while it has found nothing** (`LargeTsum.idleEvery`), and every scan while a hit is pending or confirmed. It is ~5ms a scan, most reads find nothing, and a large tsum waits to be linked (~2ms a scan saved; confirmation starts up to 3 scans later).
- **Heart sweep list ends no longer wait 3s blind**: the recheck runs only when the screenful had a slow or failed send or the network dialog (`heartSendSlowed`), which is when the loading spinner can freeze the list. 91 list ends in 25h had needed none (~8s a sweep).
- **Heart sweep turn passes through the profile page**: it uses the new `PageRouter.navigateThrough` (a waypoint, no hold or settle), and the flat 1s after the pointer tap is a no-lead settle (~4s a sweep).
- **Mail opens on the mailbox, not a clock**: `receiveOneOpenMail` waits for the MailBox fingerprint and a no-lead settle, instead of 1s either side of the tap. A half-open mailbox still gets the settle before any tap (~1.5s a run).
- **One look per play-loop turn**: `useSkill`'s look hands its frame to the first gauge read (`detectWithFrame`), the fever read uses the look's frame instead of its own capture (`untouchedFrame`), and `watchRoundEnd` reuses a fresh `GamePlaying` verdict (`freshPage`). Each applies only while nothing has touched the screen since the look. ~3.5 page captures a turn down to ~1 (~20ms a turn).
- **Page scoring caches probe coordinates** per entry and geometry (`scoreProbePoints`) instead of converting every probe on every score.
- **A chain's first tsum is the press alone**: `linkTsums` no longer moves to the point it just pressed. An A/B on two emulators drew 11-17% more chains a second without it, with no more chains registered one short. Skills' own drags are unchanged.
- **Skill auto-tap reads the gauge first**: a bare-tap skill's tap goes out only when a crop read of the button says full. 95% of the old blind taps (~21ms each) landed on a gauge not yet full, and the read costs ~3-8ms. A gauge filling between reads fires on the next one, or at the end of the turn.
- **Burst-style skills fire with a 10ms tap and no tail**: a bare-tap skill with no choreography (Burst, Villains Set, Colorful Mickey Set, Formal Beast, NBC Set) skips the fan tap and 80ms of waits after `useSkill`'s tap, as the play loop's own bare tap always has. Only the "Skill Waiting time" settle follows, and none at 0 (~180ms an activation). They count as running for 300ms after the tap (`SkillTapHoldMs`), as the gauge still reads full that soon.
- **Villains Set holds 1.8s after an activation** (`stillRunning`): its gauge pixel reads full through its own cut-in, so the loop re-fired it every ~250ms. The game is frozen ~5s from the tap, so the hold costs nothing.
- **The skill check's page look scores the in-round pages**, and the whole table once a second (`SkillFullLookEveryMs`): half the scoring (~0.5ms a turn), and fewer false `ClosePage`/`RootDetection` matches on in-round frames skipping a turn's skill check. `freshPage` now takes the caller's page set, so `watchRoundEnd` still reuses the narrowed look.
- **Large-tsum quiet window after bare-tap firings too** (`skillFiredAt`): the play loop's bare tap now goes out only on a gauge read full, so it opens the 1.5s window `useSkill` does. The audit's false large-tsum hits on Burst sat ~0.8s after such firings.
- **No navigation rest after a move that settled**: a pass that did not arrive skips its plan's `restMs` (friend page 1s, profile and mailbox 0.5s) when its mover tapped and then saw the screen hold still. A pass that moved nothing keeps its rest (~7s an hour with chores on).
- **Heart list drags settle with no lead** (`HeartScrollPath.settleLeadMs`): the finger rests on the last point before the release, so the list is not flinging, and every drag of a sweep read still on the first poll. The mail list keeps its lead (~0.25s a drag, ~10s a sweep).
- **Stall check reads again when too soon**: a read under 25ms after a chain's release that still shows the chain is taken again at 25ms, and that read is judged and planned on (`DeadScanReadAfterMs`). The faster loop put most reads within a frame of the release, where 3-5% still show the chain, and those false dead scans set off extra stall rescues (Villains Set 18 to 33 an hour).

## [6.0a12]

### Summary

**Fixes**
- Page history no longer saves screenshots unless "Debug game" is on.

### Changed

- **Page history frames only with Debug game**, merged up from 5.2 (details under [5.2]).

## [6.0a11]

### Summary

**Fixes**
- Game startup taps straight through the opening video and TAP TO START to the home screen, whatever the month's title art.
- A round interrupted by another app picks up where it left off: the script presses Continue on the pause menu instead of tapping around or ending the round.

### Added

- **Startup screens** (`TitleStart`, `TitleWait`, `PageRole.Boot`): fingerprinted off the white frame and the TAP TO START pill's bands, never the seasonal art; one entry each covers INTL and JP. Before this, only the root warning was recognised, and TAP TO START was hit only by the blind escape or the one-probe `ClosePage`.
- **Boot phase** (`Tsum#inBoot`, `src/appLifecycle.ts`): from a launch, or a startup screen seen, to the hub, 90s at most. During it an unknown screen gets a native-dialog check and then one tap on TAP TO START's spot (`nav.move.bootUnknown`), which skips the video, instead of the blind escape or a direction request. The 5s startup settle is skipped, and the stall guard leaves startup screens alone. `app.bootDone` logs launch-to-hub time.
- Dispatch eval: `unknown@boot` rows pin the boot path; the fake resets the boot fields per row.

### Fixed

- **Board hold** (`Tsum#boardHeld`): set when a round's board goes out of sight (`onPause`, `awaitGameBack`), lifted by the next look that sees it (`observe.boardBack`). Board touches are dropped meanwhile — `Tsum#tap`/`tapDown` and every raw-touch skill path via `mayTouchBoard` — because code a pause froze resumes with a plan for a board that may now be the pause menu, whose Try Again and To Home Screen sit mid-board. Button presses use the ungated `tapButton`. The play loop turns a held board into look-only turns.
- **`onResume`** waits up to 6s for the game to redraw (was 1.5s), presses Continue, and needs the board to hold 600ms, since the first frames back can be the pre-pause board. Unconfirmed, the hold stays. `onPause` no longer reads or taps when the game is behind another app.
- **Lost focus mid-round** (`gameAway`, `awaitGameBack`): a missed board reads focus (at most once a second) before counting toward game over, and `confirmGameOver` does too, so a focus change the host does not pause for no longer ends the round after 20s and plays on over another app. Brought back after 30s with Auto launch.
- **`startApp`** skips the boot phase when the game's process is alive (`pidof`): a resume lands on the pause menu, which TAP TO START taps would hit. Restarts start it explicitly.

### Changed

- **Disney Villains (Set)** out of beta, merged up from 5.1 (details under [5.1]).

## [6.0a10]

### Summary

**Additions**
*Settings*
- Game Region setting: choose whether the International or Japanese Tsum Tsum is launched when both are installed.

### Added

- **Game Region**, merged up from 5.0b10 (details under [5.0b10]).

## [6.0a9]

### Summary

**Additions**
*Run control*
- With GAP Companion, a screen the script doesn't know can wait for your direction from your phone instead of being escaped.

### Added

- **User direction hooks** (`src/addons.ts`, `src/companion.ts`): `host.setDirector` (one director add-on), the standard global `gapDirect` (`no-direct` without one), `requestUserDirection` and the `gap.direct` event. An unknown screen met while navigating asks first (`directUnknownPage`); Continue or a stop skips the blind escape, and the stall guard does not count the wait. After a timeout it does not ask again for 30 minutes. Additive, so `GAP_ADDON_API` stays 1.

## [6.0a8]

### Summary

**Additions**
*Play*
- Rounds play faster: shorter taps on GAP 4.0, and quicker large Tsum detection.

*Skills*
- Colorful Mickey (Set) skill added.

### Added

- **Colorful Mickey (Set) skill** (`src/skills/colorfulMickeySet.ts`, Alpha): a burst. While its timer bar is on the board's rim, chains are planned at 80% of the board's width with no chain cap. The bar is read off a crop each scan; it opens on two sightings in a row and closes 1.5 s after the last. New `SkillHandler.linkReach` hook, passed to `calculatePaths` by the play loop.
- **Add-on hooks `addStatsCard` and `onRoundStats`** (`src/addons.ts`): a card on the Stats tab, and a call after each round's stats row while the score page is still up. Additive, so `GAP_ADDON_API` stays 1.

### Changed

- **Taps hold 10 ms** (`TapHoldMs`, passed as `tap`'s `holdMs`, new in GAP 4.0). GAP's default 40 ms was about a tenth of a round for a skill that taps a lot. On MuMu, mid-round, 15 of 15 pause-button taps held 10–25 ms registered, and three full rounds plus the gift and heart flows ran clean on 10 ms. An older GAP ignores the argument and holds 40.
- **`findLargeTsums` reads its grid through typed arrays**: 11.8 → 6.7 ms median, out of a ~20 ms scan. Results are unchanged: across 1,275 live scans it matched the old version, and it matched again on the same scans with loosened thresholds (10,595 hits).

## [6.0a7]

### Summary

**Fixes**
- Auto launch no longer waits 30 seconds for a game that is already open on MuMu (Android 15).

### Changed

- **`MinHost` raised to 4.0** (`config.json`): the alpha host line, which has `gapRestartDevice`, `gapPerf` and the multi-display focus fix.

### Fixed

- **Focus read on multi-display dumps**, merged up from 5.0b10 (details under [5.0b10]).

## [6.0a6]

### Summary

**Additions**

*Boxes*
- Buy open capsule box until sold out: open a capsule in the store yourself (such as the JP one on the store's second page), press Now, and it is bought one at a time until it is gone.

### Added

- **Buy Open Capsule**, merged up from 5.0b9 (details under [5.0b9]). Its job priority is 14 here: 13 is `AddonNow`.

## [6.0a5]

### Summary

**Fixes**
- Sending hearts on a slow connection waits out the game's loading and timeout error instead of skipping the rest of the ranking.

### Fixed

- **Heart sweep lost its place on a slow connection**, merged up from 5.0b8 (details under [5.0b8]).

## [6.0a4]

### Summary

**Additions**

*Starter tool*
- On Windows the starter logs each run to starter-log.txt and stays open on an error, so a window that closed straight away can be diagnosed.
- The starter page has a Stop button, so the tool no longer has to be closed with Ctrl+C or by closing its window.

**Fixes**

- Cinderella's skill clears far more: its strokes are drawn slowly enough for the game to follow, stay on the board, and fill her skill time at every level.
- Sending hearts through the ranking is about 15% faster.
- Sending hearts on the Japanese game no longer stalls about 5 seconds after every heart.

### Changed

- **Dev-key build warning** and **Heart send waits**, merged up from 5.0b6 (details under [5.0b6]).
- **Windows starter log**, **Starter Stop button** and **release-channel gate covers tsum-stats**, merged up from 5.0b7 (details under [5.0b7]).

### Fixed

- **Cinderella's strokes**, merged up from 5.0b5 (details under [5.0b5]).
- **JP heart toast never matched**, merged up from 5.0b7 (details under [5.0b7]).

## [6.0a3]

### Summary

**Additions**

*GAP Companion*
- Some GAP Companion features now come as add-ons, sent to the accounts that have them.
- Workflows can restart the device, every time or only when the script has slowed down, and carry on at the next step.

**Fixes**

- Bonus items no longer get scrambled when an event (JP) gives a free item that cannot be turned off.

### Added

- **Restart device workflow steps** (`src/gapWorkflow.ts`): `restartDevice` and `restartIfSlow`, offered when the engine has `gapRestartDevice`; end reason `restart`, event `workflow.restart`, and a ref's `at` resumes at the saved step (`workflow.start.resumed`). Tsum's banners and `Log.Workflow.Restart`; the host shim stubs both natives.
- **Script add-on hook API** (`src/addons.ts`): `gapAddonRegister(id, GAP_ADDON_API, install)`; the build writes `build/index.d.ts` for add-ons to compile against. An add-on logs as `addon.<name>.*` and queues its one-shot at `JobPriority.AddonNow`.

### Changed

- **A GAP Companion feature moved to a private add-on**, with its own constants, probes and log events. The Tsum List check (`workflowTsumCheck`) now covers any node param on the `tsums` list; that list and the collection helpers stay here.

### Fixed

- **Event-forced bonus item**, merged up from 5.0b5 (details under [5.0b5]).

## [6.0a2]

### Summary

**Additions**

*GAP Companion*
- Chore Now buttons work with the script stopped: it starts, does that chore, then stops again.

### Added

- **Companion chore Now while stopped**, merged up from 5.0b4 (details under [5.0b4]). Needs companion adapter 2.2.0.

## [5.4]

### Summary

**Additions**
*Stats*
- Share round stats is available to everyone: it adds your rounds to the global Tsum Tsum Stats site without the starter.

### Changed

- Share round stats (`src/roundShare.ts`) leaves Alpha and posts to the global
  site by default (`ROUND_STATS_URL` in `gap-env.json`). The first upload goes
  without a key; the site joins the device and returns one, kept in
  `round_share_key.json` with its URL and sent as a Bearer key after that. A
  401 drops it.
- Sends at most every 15 minutes, not every minute, so each request carries
  several rounds. The site's daily limits (`quota`, `join-limit`, `budget`)
  wait until 00:00 UTC, and rows the site names in `retry` are sent again.
  When GAP has env vars or network access off, the log says so once a run.

## [5.3]

### Summary

**Additions**
*Settings*
- Buy Open Capsule and Export Tsum List are out of beta.

### Changed

- `RowKey.BuyOpenCapsule` and `RowKey.ExportTsumList` drop `ReleaseStatus.Beta`
  (`src/settings.ts`), so Production offers them.
- `SettingKey.ShareRoundStats` moved from Beta to Alpha: stats are contributed
  through the local stats site, so Beta and Production hide it.

## [5.2]

### Summary

**Fixes**
- Page history no longer saves screenshots unless "Debug game" is on.

### Changed

- `PageRouter.keepShots` follows `ts.debug` again; it was on for every run so a
  report could copy trail frames. Reports now carry frames only with debug on.

## [5.1]

### Summary

**Additions**
*Skills*
- Disney Villains (Set) skill is out of beta.

### Changed

- `SkillType.VillainsSet` moved from `ReleaseStatus.Beta` to `Production` in
  `src/skillOptions.ts`.

## [5.0b10]

### Summary

**Additions**
*Settings*
- Game Region setting: choose whether the International or Japanese Tsum Tsum is launched when both are installed.

**Fixes**
- Auto launch no longer waits 30 seconds for a game that is already open on MuMu (Android 15).

### Added

- **Game Region** (`SettingKey.GameRegion`, General › Run): Automatic, International or Japan. A chosen build wins over the one in front (`chosenGameBuild`, `src/appLifecycle.ts`), and the other build in front counts as off, so it gets replaced. A chosen build that is not installed falls back to Automatic with `app.chosenBuildMissing`. Needs a restart to apply; not shared.

### Changed

- **`MinHost` raised to 3.3** (`config.json`): the first production host with the multi-display focus fix.

### Fixed

- **Focus read on multi-display dumps** (`src/appLifecycle.ts`, `focusedPackage`): GAP hosts before 3.3 (alpha: 4.0) parse only the first `mCurrentFocus` line, which MuMu on Android 15 prints as `null` for another display, so `isAppOn` never saw the game and every `startApp` waited out `AppUpWaitMs` (`app.upTimeout`, `looks:0`). A host answer that is not a package name now falls back to reading every `mCurrentFocus`, then `mFocusedApp`, line of `dumpsys window`. The host has the same fix from 3.3 (production) and 4.0 (alpha).

## [5.0b9]

### Summary

**Additions**

*Boxes*
- Buy open capsule box until sold out: open a capsule in the store yourself (such as the JP one on the store's second page), press Now, and it is bought one at a time until it is gone.

### Added

- **Buy Open Capsule** (`src/boxes.ts`, `buyOpenCapsuleNow`): a Now-only chore that taps no tab and never navigates, so it reaches capsules the tab table does not know. Reuses `buyOneBox` 1-Time and the reveal loop; stops on sold out, no Coins, three misses, or a box drawing the 1-Time/10-Time pair (not a capsule), then stops the run.

## [5.0b8]

### Summary

**Fixes**
- Sending hearts on a slow connection waits out the game's loading and timeout error instead of skipping the rest of the ranking.

### Fixed

- **Heart sweep lost its place on a slow connection**: the send's 5 s toast budget ran out under the "Loading" spinner, the spinner then blocked the next drag, and the unmoved list read as `Hearts.ListEnd` — so the downward half ended early and the heart, sent on the later Retry, went uncounted. Now a still-pink row after OK gets `HeartSlowNetworkMs` (15 s) more, `waitForHeartPage` presses Retry on `NetworkTimeout`/`NetworkDisable` and restarts its clock (`HeartNetworkRetries`, then `Hearts.NetworkDown` ends the run unfinished), and a drag that does not move is retried after 3 s (three times after a failed send) before it counts as the end.

## [5.0b7]

### Summary

**Additions**

*Starter tool*
- On Windows the starter logs each run to starter-log.txt and stays open on an error, so a window that closed straight away can be diagnosed.
- The starter page has a Stop button, so the tool no longer has to be closed with Ctrl+C or by closing its window.

**Fixes**
- Sending hearts on the Japanese game no longer stalls about 5 seconds after every heart.
- On Windows, choosing a device in the starter no longer fails with "Write-NextStep is not recognized".

### Changed

- **Windows starter log** (starter 1.4): `gap.ps1` transcribes each run to `starter-log.txt` (previous run kept as `.prev.txt`), tsum-stats' stderr included, with a trap for the stack trace and the exit code at the end. `Start-Windows.cmd` now pauses on any non-zero exit (negative ones used to close the window) and writes the log itself when PowerShell never reached `gap.ps1`; only new bundles get it, since updates never replace that file.
- **Starter Stop button**: the page's Stop (tsum-stats `POST /api/starter/quit`) shuts the server down for exit 0, so the launcher ends and its window closes. Needs the tsum-stats that adds it; the console hint now points to it.
- **Release-channel gate covers tsum-stats** (`build-starter.sh`): also checks tsum-stats' `defaultReleaseBase`, which kept the old `game-automation-platform` org after the rename, so the page's Update APK got a 404 ("Could not reach the release page").

### Fixed

- **Windows starter device page crashed**: `gap-menu.ps1` called `Write-NextStep`, which was never written. Ported from `menu_next_step` in `gap-menu.sh`, same wording.
- **JP heart toast never matched**: `HeartSent`'s panel probe sat at (540, 890), under the JP wording ("ハートをプレゼントしました!", near full width), so every send waited out `HeartToastMs` (5 s), logged `Hearts.NoToast` and went uncounted. Moved to (540, 820), above the text; within 14 per channel on every toast frame of a JP and an EN recording.

## [5.0b6]

### Summary

**Fixes**
- Sending hearts through the ranking is about 15% faster.

### Changed

- **Build warns on a dev-signed `dist/`**: with `GAP_SCRIPT_KEY` unset, `dist/` is signed with the dev key, which only a GAP started with `--cloud-script-key` trusts; the build now says so.
- **Heart send waits** (`sendOneHeart`): a debug run beside a screen recording put each heart at 2.5 s, ~0.6 s of it three `settleScreen` calls watching a screen already still. Each step now polls its next page every 60 ms (`HeartPollMs`, one capture a look) with time budgets in place of poll counts; the dialog and the toast get a lead-free 60 ms settle for their fade-in; the toast's dismissal waits for `FriendPage` and taps again only while the toast still shows (`dismissHeartToast`). OK still waits until the dialog has been up 230 ms (`HeartDialogReadyMs`; earlier presses are ignored), and `Received` (the mailbox panel) is out of `heartSweepPages()`: the toast's first frame fingerprinted as it and was tapped away, ~0.6 s on 38% of sends. `FriendInfo` is tapped away only when two looks agree. The end-of-screenful toast check is one look unless a no-toast send may still raise one. `settleScreen` takes optional `leadMs` and `spacingMs`.

## [5.0b5]

### Summary

**Fixes**
- Bonus items no longer get scrambled when an event (JP) gives a free item that cannot be turned off.
- Cinderella's skill clears far more: its strokes are drawn slowly enough for the game to follow, stay on the board, and fill her skill time at every level.

### Fixed

- **Event-forced bonus item** (JP "流れ星に願いをかけよう!"): `checkGameItem` tapped it to turn it off, the popup that raised dimmed the screen, and the next pass read every toggle as on and tapped the lot. A toggle whose cost pill is the pink "1回無料" badge (`Button.outGameItemBadges`) is now left on, and each pass reads only a frame that fingerprints as `StartPage` (`awaitBonusItems`, which taps a popup away after 1.5s).
- **Cinderella's right stroke** mirrored about `screenResize` rather than the square's centre (`screenResize - tsumWidth`), so it sat a tsum width right and its first column landed off the board.
- **Cinderella's strokes** went through `linkTsums` at 10ms a point, under one frame, so the game skipped points and the chain broke mid-stroke. Now `cinderellaDraw` holds each point 18ms, strokes alternate until the level's window (`CinderellaConfig.windowMs`, 3–4s, player-observed) would close, instead of a fixed 10, and `beforeActivate` pops the hoarded bubbles so a stroke does not cross one.

## [6.0a1]

### Summary

**Additions**

*GAP Companion*
- GAP Companion notifies your phone when a run stops after its round (with that round's score and coins) and when a chore started with Now (unlock levels, buy boxes, export the Tsum list) is done.

### Added

- **6.0 is the GAP Companion line**, branched from 5.0b4 while 5.x finishes beta. The companion code itself (standard `gap*` globals, signed `dist/`) came in during 5.0.

## [5.0b4]

### Summary

**Additions**

*Debug*
- Copy debug info button: copies your device details and every setting, to paste when asking for help.

*GAP Companion*
- Chore Now buttons work with the script stopped: it starts, does that chore, then stops again.

**Fixes**
- Receiving mail one by one no longer crashes the game after a few minutes on low-memory emulators such as MuMu Player: it restarts the game when memory runs low, and relaunches it if it crashes anyway.

### Added

- **Companion chore Now while stopped**: `unlockLevelsNow`, `buyBoxesNow` and `exportTsumListNow` from the phone with no run arm the chore (`gChoreNowArmed`, 60 s) and answer `start: true`; the phone sends `start`, `gapRemoteStartPrepare` sets the chore's one-shot flag and `choreOnly`, and the sweep calls `requestStop()` once done. Refused (`walkthrough`) when the last settings record a walkthrough. The buttons export `whenRunning: false` (`whenStopped` on `SettingButton`). Needs companion adapter 2.2.0.
- **Copy debug info** (Debug tab, top row): `copyDebugInfo` copies version, device (engine global `debugDeviceInfo`) and every setting by tab, in English, `*` on changed ones. DPI and rooted need the host's newer `deviceInfo()` (`density`, `rooted`); an older host shows "unknown".
- **Emulators on another computer**: `GAP_REMOTE_HOSTS="192.168.1.50"` makes the starter (all three hosts) and `build.js --adb` probe those hosts' emulator ports too, cutting off hung connects and dropping the offline rows a forwarded port with no emulator leaves; the remote PC forwards them with `netsh portproxy` (starter README). `--adb` now merges one emulator seen on two ports by `boot_id`, keeping its 5xxx port (the starter too) and disconnecting a remote emulator's other ports.
- **Private alpha to testers**: `npm run prerelease:alpha` (`tools/release/prerelease.js`) builds Alpha and publishes it to the R2 folder in `config.json`'s `Prerelease`, served only through the tester gate, instead of the public catalogue. It keeps the folder's `Versions` history, uploads the zip before the catalogue and checks both served copies hash right. `release.js` now exports its note and build helpers for it.

### Fixed

- **Mail one by one**: MuMu crashes the game (SIGSEGV in cocos2d `ZipFile` → `inflate`, called from `nativeGetLocalizedMessage` on the UI thread, under ARM translation). The loop now relaunches a game that left the foreground (up to 3 times, `ReceiveOneMaxRelaunches`) instead of tapping the home screen, and settles after Check and OK rather than polling through the animations. Each poll also reads one frame instead of three: `matches(page, frame?)` takes the caller's.
- **Mail one by one, low memory**: the crash follows memory growth (2 min at 4 GB, 3 at 6 GB). Every 10 gifts the loop reads `MemAvailable` from `/proc/meminfo` and logs it (`gifts.receiveOne.freeMemory`); under 600 MB (provisional) it runs `taskTsumAppRestart` and reopens the mail. Needs Auto launch.

## [5.0b3]

### Summary

**Additions**

*Presets*
- Pasting a preset export into the Code box saves its presets (a single line also applies it).

*Settings code*
- Copy with settings list is now on by default.

**Fixes**
- Box Buying no longer stalls on the JP build when a maxed-out Pick-Up Capsule pays out a Premium Ticket.

### Added

- **Preset import**: the Code box's Apply saves each `Name: code` line as a preset (`presetsFromText`, `importPresets`), replacing same-named ones; more than one line saves without applying.

### Changed

- **Copy with settings list** defaults on: `shareListingOn` reads anything but a stored `'0'` as on.

### Fixed

- **JP GET! dialog** (`EventGiftJp`, variant `jp`): とじる covered two of `EventGift`'s Close probes, so the capsule's Premium Ticket prize read as `FriendInfo` and the reveal loop never closed it. Probes the button's flat gold beside and above the text instead.

## [5.0b2]

### Summary

**Additions**

*Quick Bar and settings*
- The Aa button opens Appearance: pick the style (Accessible or Felt), theme (Dark, Light or Device) and size (XS to L); Accessible now starts at Small.

**Fixes**
- Quick Bar dropdown labels (Preset, Bubble, Then) are no longer cut off at the top.

### Changed

- **Appearance panel**: Aa opens `#appearancePanel` (radio groups) instead of toggling felt. Size is `data-size` driving `--a-*` variables in `a11y.css`, Small by default, stored under `tsumtsumsize` (added to `gap-backup.json`).

### Fixed

- **Quick Bar wide chips**: label over value was 27px in a 23px chip, and `.qb-select-value`'s 1.4 line height overrode `.qb-wide-value`'s; now 22px, clipped sideways only (`overflow-x: clip`).
- **Accessible chips**: 1px borders plus an inset ring, since a 2px border clipped the label.

## [5.0b1]

### Summary

**Additions**

*Skills*
- Disney Villains (Set) plays properly, with score and coins recorded.
- Nightmare Before Christmas (Set) rerolls Oogie Boogie's dice only under 7 and tracks shrinking tsums better.
- Gaston, Coronation Day Elsa and Delay Skill ReActivation are out of Beta.
- Large tsums are recognised and chained.

*Bubbles*
- Bottom-row bubbles are popped faster, and Mid Chain strategies no longer let them pile up.
- New Save One and Save One Mid Chain strategies.

*Run control*
- Stop after games: turn off Auto Play, pause or stop after a set number of rounds.
- Quick Bar "Last round" button, and an Auto Play toggle replacing Report.
- Auto Play Game moved to the Round tab; app restart frequency is in minutes, under Device (a saved value in hours is converted).

*Quick Bar and settings*
- Redesigned in the website's playful felt look, with cream and midnight themes, tighter rows that show more at once, and a Code button that copies the settings code.
- New Accessible style, now the default: larger text and buttons, high contrast, no texture or motion, and a light Quick Bar. The Aa button switches to the felt look and back.
- Quick Bar shows average medals per round; tap the readout to copy the run's figures.

*Tsum List*
- Export every Tsum you own to a CSV (Chores > Tsum List > Now), favourites marked.
- It and Unlock Level jump straight to the collection's first page.

*Starter tool*
- The starter tool is now a page in your browser: start the service, install the app, restart adb, and export logs and stats as one zip, with Tsum Tsum Stats built in.
- After installing GAP, the starter asks GAP to add the Tsum Tsum library to its Sources (tap Add on the device); an "Add the Tsum Tsum library" button asks again.
- The starter keeps itself and Tsum Tsum Stats up to date: Stats updates on each start, and the page's Updates section checks for both and installs either with one click, restarting in place.

*Platform and data*
- Requires General Automation Platform 3.1 or newer.
- Each device keeps its own folder, so emulators sharing storage stop overwriting each other's files.
- Share round stats (Beta): sends your round stats to a server set in GAP's Library.
- Receiving hearts one by one always skips the ad mail; Skip first person is gone.

**Fixes**
- Chains no longer break in a round's last seconds.
- Round stats keep score and coins when the rank-up panel appears, and base coins read more reliably.
- Resuming after a pause presses Continue instead of sometimes Try Again.
- Auto Unlock MyTsum Level raises a capped single-tsum party.
- Disney Villains (Set) no longer re-fires its skill with no chains.
- Receiving hearts one by one no longer spins on the ad row.
- The starter website no longer fails with "unknown flag: --starter".
- The starter finds GAP again after its rename to General Automation Platform, instead of saying it is not installed.

### Added

- **Starter website**: `Start-*` now opens a page served by tsum-stats
  `--starter` (`internal/starter` there), downloaded once against the bundle's
  `tsum-stats.txt` pin. It adds a zip export (save picker, else a native
  dialog), round-stats import/delete and an adb restart; `--menu` keeps the
  terminal menu. `build-starter.sh` needs a tsum-stats pin of 0.13 or newer and
  no longer ships itself in the bundle.

- **Starter adds the library source**: GAP no longer lists the Tsum Tsum
  catalogue itself, so a successful `install`/`update` opens GAP's
  `gap://add-source?url=...` link through `am start`, and the new `add-source`
  action (menu 11, a page button) does it alone. `SOURCE_URL` /
  `$global:SourceUrl` / tsum-stats' `sourceURL` hold the catalogue URL. An older
  GAP without the link answers "unable to resolve" and is left alone. The page
  half ships with the next tsum-stats release.

- **Starter updates tsum-stats**: the bundle's pin is now a floor, not an
  exact version. `run_site` / `Start-Site` run `tsum-stats update` before
  serving and relaunch on exit 75 (`TSUM_STATS_RESTART_CODE`), which tsum-stats
  leaves with after the page's Update now. `Start-Site` pipes the server to
  `Out-Host`, so its output reaches the console instead of the return value.

- **Starter updates its own scripts**: `starter/starter-version.txt` versions
  the bundle; `build-starter.sh` adds `update_url` (`--release-url`, default
  this repo's latest release) and `--scripts-only` writes `starter.txt`
  (version, `.tar.gz` URL, sha256) to upload with the archives. tsum-stats
  installs it over the bundle and exits 76 (`GAP_STARTER_RELOAD_CODE`); the
  posix launcher `exec`s `gap.sh` again, the Windows one runs the new `gap.ps1`
  in-process. `Start-Windows.cmd` is never replaced in place.

- **GAP Companion notifications**: `gapNotify` (`src/companion.ts`) emits the
  reserved `gap.notify` event (`Emit.Companion.Notify`), which the companion
  server pushes to the phone (its `cloud/adapters/README.md` § Notifications).
  Sent by `wrapUpIfAsked` (`run` category, tag `run`), the three Now queues in
  `src/index.ts` from the sweep's outcome (`Tsum.lastChore`, set by the
  tasks).

- **Share round stats** (General, Beta, off by default): the script now sends
  its own round stats (`src/roundShare.ts`) instead of handing the CSV pattern
  to the host's `publishStats`, which is gone. The server is the
  `ROUND_STATS_URL` env var declared in `gap-env.json` (new, shipped in
  `dist/` by the `dist:env` step); requests go out as
  `httpRequest('POST', 'env:ROUND_STATS_URL', …)` and the reply is read from
  a network event, so the round loop never waits on the server.
- **Tsum List `favorite` column** (`1`/`0`, empty when the card would not
  select), off the gold/blue star by the panel portrait
  (`TsumListRegions.favorite`); the workflow list file carries it too, and
  the `tsums` list flags it (`GapWorkflowListItem.favorite`).
- **Quick Bar Medals row**: average medals per round, from the tally's medal reading, under Base and Final; a dash until a round earns some. The readout type is smaller so four rows fit the band.
- **Quick Bar readout copies the run's figures** (`qbCopyStats`,
  `src/quickbarPage.ts`): four lines through `setClipboard`, then a banner.
  `RunCoinTally` and `RunClock` grew min/max fields for it; the coin line is base
  coins, and the per-second rates are over time in rounds, not the wall clock. The host hotspot now covers the
  whole readout chip so the tap works mid-run.
- **GAP Companion workflows** (dormant until a sync arrives; `WORKFLOWS.md`).
  `src/gapWorkflow.ts` is the generic runner other scripts vendor; `src/workflow.ts`
  is Tsum's catalog and nodes, and `startWorkflow` a run mode that registers
  only the Workflow job. A whole Tsum List export also writes
  `tsum_list_<device id>.json` for the `tsums` list. Pages mirror presets to
  `presets-<device id>.json` for Import. `npm run workflow:check`. Restart app
  walks the startup screens to the friend list before handing off.
- **GAP Companion screens** (`src/companionScreens.ts`, `gapScreens`): the
  phone's tabs, Stats cards (this run, a coins-per-round chart, recent
  rounds), event wording, My Tsum headline and Stop after this round button
  now come from the script (UI contract 3), so changing them needs no phone
  release. `round.over` carries `round`.
- **GAP Companion standard globals** (`src/companion.ts`): `gapCompanion`,
  `gapRemoteState`, `gapRemoteSet`, `gapRemoteAction`,
  `gapRemoteStartPrepare` / `gapRemoteStartRun`, `gapPresetsLocal` (was
  `presetsLocal`), read by the companion's one generic adapter instead of a
  Tsum adapter. The build signs `dist/` into `gap-signature.json` when
  `GAP_SCRIPT_KEY` is set (`tools/build/signScript.js`); adb pushes all of `dist/`.
- **Save One Mid Chain bubble strategy** (`BubbleStrategy.SaveOneMidChain`,
  share `S`, chip "Save 1 mid"). `popGameBubbles` on a long chain taps all but
  the richest (`richestFirst`), ripe or not; short post-skill hold; the
  overflow pop still applies.
- **Save One bubble strategy** (`BubbleStrategy.SaveOne`, share `s`, chip
  "Save 1"). `popBubbleOverflow` with keep 1 from 2 bubbles, right after each
  scan; the kept (richest) one is the budget-1 mid-chain pop. Short
  post-skill hold, as ASAP.
- **Large tsums.** About 1.85x a normal tsum across, too big for either circle
  pass, so they were missed or read as a stray small tsum. `findLargeTsums`
  now finds one by its flat colour from middle to rim (a colour grid, no Hough)
  and drops the stray circle inside it. `findTsums` samples it with the rest
  and `buildTsumNeighbors` reaches `LargeTsum.grow` farther for it, as the game
  does. Bubbles on a large tsum are not popped. A large *dark* tsum goes unseen.
  A hit must repeat at the same spot for 3 scans running, and none is taken for 1.5s after a skill
  (`LargeTsum.skillQuietMs`), whose animation dims the board. Nothing here is
  per skill: a large tsum can turn up under any of them.
  `board.largeTsums` logs what was found. Confirmed on a device.
- **Trace stream** (`src/trace.ts`, host 3.1+). With a consumer on the host's
  trace port, every log record (debug included, flood guard bypassed) plus
  `board.scan` and `board.paths` snapshots stream live via `emitTrace`; the log
  file is unchanged. The host adds every capture (`frame.*`) and touch
  (`input.*`), `board.scan` names its frame, and the hearts sweep sends `marks`.
  Unwatched, it costs one `traceAttached()` call a second.
- **App restart frequency** stored in minutes under a new key, `tsumAppRestartMinutes`, moved from Experimental to Device. A saved `tsumAppRestartFrequency` (hours) loads once as hours × 60 (`carryRestartHours`, settings.ts). 4.0 reading a 5.0 save finds no hours key and does not restart.
- **Last run settings.** `start()` writes its settings, minus the one-shot
  flags, to `last-settings-<getDeviceId()>.json` in the script folder; a failed
  write only warns. `lastRunSettings()` reads it back, or null.
- **Stop after this round** (Quick Bar page two, "Last round"). A run-time
  flag (`Tsum.wrapUpAsked`), never saved: `stopAfterThisRound()` /
  `cancelStopAfterThisRound()` arm it; it fires at the round's tail
  (`countGameTowardStop`), before a round starts, or via the `wrapUpNow` job
  when no round is being played. Reported as `stopAfterThisRound` in
  `quickBarState`.
- **NBC Set board scale** (`SkillType.NightmareSet`; the skill shipped in 4.0). A burst
  declaring `scalesBoard`: each scan reads tsum spacing (ALT Hough, median of
  5) into `Config.boardScale`, which scales the circle pass, blurs, texture
  disc, bubble pass and link reach. Other skills skip the read and stay at 1.
- **Disney Villains (Set)** (`SkillType.VillainsSet`, Beta). A burst declaring
  `colorBlur` 15 and the new `SkillHandler.chromaCap` 80, which caps each
  tsum's sampled saturation in `findTsums`. Its neon board split one villain
  over many clusters; offline, linkable tsums per board 6.4 -> 10.9.
- **NBC Set: Oogie Boogie's dice.** Any touch during his roll rerolls it once.
  Each board scan looks for his green cut-in (`SkillHandler.watchScan`); from
  there every touch is held, both dice are read at rest (`nbcLook`), and a first
  total under 7 gets one mid-board tap. The tsum size then follows the roll
  (`Tsum.boardScaleTrend`: 7+ shrink only, under 7 grow only).
- `SkillHandler.colorBlur`: NBC Set narrows the colour blur so Sally does not
  cluster with Jack and Zero.
- **`npm run buildAndAdb:beta`** pushes a Beta-channel build, to preview what
  Alpha hides.
- **Stop after games** (`SettingKey.StopAfterGames`, `StopAfterAction`). Counted
  at the play task's tail (`countGameTowardStop`); firing or a new target resets
  the count. Auto Play off removes the `PlayRound` job; Pause calls the host's
  new `pauseScript()` (falls back to Auto Play off on an older host). Both are
  `LiveWhen.Now`, `neverShared`.
- **Quick Bar** page two's bottom row is now Games and Then; the five bonus
  chips there are gone (still on the settings page).

### Changed

- **Felt skin**: `src/felt.css` and `src/feltQuickbar.css` lay the website's "Midnight felt" (stitching, hard edges, tilts) over the GAP component sheets, and tighten the settings rows. Fonts are now Figtree and Caprasimo; Inter and Inter Display were dropped. An untitled settings group no longer draws an empty heading.

- **Accessible style**: `src/a11y.css` and `src/a11yQuickbar.css` are the default style, felt the option. `src/pageStyle.ts` (both pages) switches the `data-style` sheets by `media`, stored under `tsumtsumstyle` (added to `gap-backup.json`); `PageMessage.Style` tells the strip. `tools/inline` now keeps `media` and `data-style` on inlined sheets.

- **Website and starter moved out**: the Docusaurus site left `website/` for the sibling `tsum-tsum-website` repo (it reads this changelog's Summary for its Changelog page); the service starter was copied in as `starter/` (`TsumTsum-Starter` bundle).

- **Host renamed General Automation Platform** in docs, comments and
  `package.json`. The app id and device folder followed in GAP 3.2
  (`com.generalautomation.platform`, `GeneralAutomationPlatform`); repo names
  keep `game-automation-*`.
- **`MinHost` raised to 3.1** (`config.json`): the app will not download or
  run this build on an older host. 3.1 is where the named host calls below
  arrived, so the script uses them unguarded rather than keeping a shell
  fallback behind every `typeof`.
- **Everything the script writes moved into this device's own folder.**
  `Tsum.devicePath` is `getDevicePath()` (`<root>/devices/<name>_<id>`) and
  replaces `storagePath` at every write site. Several emulator instances
  routinely share one root -- MuMu does by default -- so a fixed path under it
  meant each instance overwriting the last. The grouping folder went with it,
  since it is redundant once each device has its own: `Config.statsDir`
  (`stats`) replaces `recordDir` (`tsum_record`), `pageHistory` became
  `history`, `record.txt` became `hearts.json`, and `corpus`, `reports`,
  `walkthrough` and `tmp` sit directly under the device folder. Old files are
  left alone; Tsum Tsum Stats walks the tree, so it still imports them.
- **No `execute()` anywhere in the script.** The shell commands became named
  host calls: `makeDirs`, `listDir`, `removeFile`, `copyFile` for the
  filesystem; `foregroundApp`, `isInstalled`, `launchApp`, `stopApp` for the
  game; `deviceInfo` for the report's device block (one call, not a dozen
  `getprop`s); `dumpUi` for the dialog path's view hierarchy; `touchDevices`
  and `readTouch` for Click Assist. The host composes each command, which is
  steadier across devices, and `statsShellValue` and the `getevent` parsing
  are gone with them.
- **`statsDeviceTag` no longer probes the shell.** `getDeviceId()` is always
  there at 3.1, so the `android_id`/`serialno` hash it fell back to on an older
  host is gone; the cached file and a random tag remain for a host that somehow
  answers nothing.
- **Auto Play Game is live** (`LiveWhen.Now`): `quickBarSyncJob` removes the
  PlayRound job (sweeps keep running) or re-adds it with the sweeps it brings.
  The Quick Bar's side column swaps Report for its toggle; `qbReport` and the
  `quickBar.report*` log events are gone. A workflow owns the setting.
- **DEV deploys are named.** `--adb` pushes a `.gap-install.json` naming the
  folder `Tsum Tsum DEV - <local deploy time>`; the host's list shows that
  instead of `DEV`.
- **Compact settings page.** A 44px app bar over a slim tab row (version
  moved to the foot); 32px controls (`--ctl`), smaller type and padding, no
  720px width cap. Below the kit's sizes on purpose (`DEVELOPMENT.md`). The
  bar's Code button copies the share code (`copySettingsCodeFromBar`), opening
  the share panel if the clipboard fails. `PANEL_TITLE` names the script,
  version and channel for the host's panel header (host 3.0 reads it).
- **Collection scrubber.** The track under the grid jumps to the first page
  when tapped at its left end, the last at its right (`CollectionGrid.scrubFirst`
  / `scrubLast`). `rewindCollection` taps it first, keeping the chevron bursts
  as fallback; `skipCollectionToEnd` and `tsumListTurnPage(run, true)` are new.
  Confirmed on a device.
- **Bubble popping.** Measured on a Villains Set recording: the scan found
  about half of a packed bottom row, and the 2s post-skill hold blocked pops
  for ~30% of the round.
  - `findGameBubbles` adds a looser bottom-band pass (`bandFrom`) filtered by
    `bubbleLooks`; both moved out of Gaston, which now shares them.
  - All Bubbles ASAP skips `ripeGameBubbles` and holds only
    `shortHoldAfterSkillMs` (600ms) after a skill. Its blind sweep fires when a
    scan sees `pileUpSweepAt` bubbles (was: two "bubble events") and covers the
    bottom band only.
  - One/All Mid Chain: `popBubbleOverflow` pops all but the `overflowKeep` (2)
    richest once a scan sees `overflowAt` (4).
- **Quick Bar enum checks.** `quickBarApply` refuses a value an enum setting
  lacks (skill, bubble strategy, box type/size, the two stop actions) with
  `{ok:false, why:"invalid value"}` and a `quickBar.invalidValue` warning.
- Gaston, Coronation Day Elsa and `SkillReactivationTenths` to Production.
- Quick Bar: the skill name no longer widens its column (`.qb-cell-fit`), so a
  long name ellipsises at the bonus cluster instead of pushing the side column.
- Tsum List export writes a `device` column: the host's `getDeviceName()`, the
  name its events carry, so GAP Stats can filter its Catalog by device. Empty on
  a host without it.
- `checkSkillReadiness` reads Far while the bottom chrome is green or purple
  smoke. Villains (Set)'s smoke read Active at the button, so `while (useSkill())`
  re-fired every ~300ms and drew no chains for up to 9s per window. The Quick
  Bar's grey strip hides that chrome, so the side margins at y 1700 back it up.
- **GAP Design System** on both pages. Pico is gone: `index.css` and
  `quickbar.css` use only `src/gapTokens.css` (the kit's tokens, copied
  verbatim). Fonts are Latin woff2 subsets in `src/fonts/`, inlined by the
  build as data URIs. Dark is the default theme.
- **Design kit v2.** Tokens re-copied; fonts are now Inter / Inter Display
  (opsz instances, subset with fonttools) plus IBM Plex Mono. Blue `tap` edge
  marks tappable, solid `selected` marks on; settings groups are flat
  read-only cards and controls inside them are fill only. Text sizes kept a
  step above the kit's so legibility matches. Quick Bar reaches full size at
  460dp (was 440) because Inter runs wider than Plex.
- Settings tabs scroll as pills with "+N" overflow cues (`updateTabOverflow`);
  stepper buttons turn dashed at the row's min/max (`syncStepLimits`).
- Quick Bar toggles are solid blue with a check; "applies now" is green,
  "next round" amber; coin and time figures use the data colours.
- **Ad mail stepped past, not opened.** `outReceiveOneAd` is an always-on
  `mailRowToOpen` skip (`gifts.receiveOne.skipAd`), and rows are found
  whenever `MailBox` shows, not only under Skip Medals / Skip Ruby or when
  `outReceiveOne` reads gold -- on the ad row it reads the film icon, which
  left the loop spinning to its 100-pass limit. Removed with it: the
  `receiveHeartsSkipFirst` setting, the start-time `outReceive*` y patching
  (the y's are fixed in `data.ts`), and `skipAd`'s blind delete taps.

### Fixed

- **Starter: unknown flag --starter.** tsum-stats 0.15 was cut without the
  starter; the floor is now 0.16, and a first download updates straight to the
  newest release instead of stopping at the pin.
- **Starter: "GAP is not installed".** GAP 3.2 changed its app id to
  `com.generalautomation.platform`; the starter scripts (1.2) and tsum-stats
  (floor now 0.17) look for the new id.
- **Base coins unread on a '6'.** The dimmed level-up counter draws a '6' with a
  filled lower loop that led '8' by under the margin; it now has a second '6'
  shape (`6b`), and the margin is measured to another digit.
- **Resume mid-round tapped the pause menu.** A paused run is parked inside its
  next touch, so on Resume the rest of a chain planned before the pause landed on
  the pause menu (Try Again, To Home Screen) before the loop pressed Continue.
  New `onResume()` host hook (host: `ScriptRuntime.runResumeHook`, before the
  flag lifts) presses Continue and waits for the board; `onPause` records the
  pause (`ts.pauses`, `pausedAt`, `pausedInRound`); `link` drops the rest of a
  batch a pause landed under; the paused time is credited to `roundStartedAt`.
- **Rank-up panel stalled the score wait.** The ranking panel read `ClosePage`,
  which nothing taps during the wait; it now has its own page (`RankUp`) and
  `dismiss.rankUp` closes it.
- **Last-seconds edge wash no longer breaks chains.** The game washes the
  screen edges cyan ~0.55s of every second in the last 5s; edge tsums read the
  wrong colour then. `waitOutEdgeWash` waits for the dim part before planning
  (max 800ms).
- **NBC Set roll handling**: no skill-loop taps during Oogie's roll
  (`beforeActivate`); the wait ends 0.5s after he and the dice are gone
  (`NbcDice.goneMs`); a first roll must hold 250ms before a reroll
  (`NbcDice.settleMs`); pip thresholds fit the device's `findContours`
  outline area (`pipMinRel` 0.006, `pipMinFill` 0.45; harness shim matches).
  Temporarily each first roll is saved to `<storage>/tmp/nbc-dice-*.png`
  (`nbcSaveRoll`).
- **NBC Set board scale** takes the nearest 0.05 step over a 9-read median once
  3 reads are in, with no dead-band; the radius read is used only while growing.
- `TsumLevelUpSingleTsum` moved two probes off the icon column and the "x2"
  badge. Villains (Set)'s level-up read as unknown, so base coins were never
  sampled and the tally wait gave up with the panel still up: every stats field blank.
- `LevelUpMyTsumCard`: lone-card padlock read at top + 104 (was 119, below the
  lock) and column x 511 (515 was the lock's edge). A capped single-tsum party was
  never seen, so Auto Unlock MyTsum Level never raised it.
- **`npm run adb` and `debug_deploy.ps1` pushed to a folder nothing installs.**
  The catalogue publishes as `Tsum Tsum Scripts`, so `Publisher` is that now and
  `adb` pushes to `scripts/Tsum Tsum Scripts/Tsum Tsum/Tsum-Tsum/`. The release's
  closing hint names `build-catalogue` instead of `build-official`.

## [5.0a1]

### Summary

- Tsum List export added (Chores > Tsum List > Now): writes every Tsum you own, with its level, skill level, progress to the next skill level and month acquired, to a CSV.

### Added

- **Tsum List export** (`src/tsumList.ts`). Sorts the collection by Date acquired
  with owned Tsums only, rewinds, taps each card, and writes
  `stats/tsum_list_<stamp>.csv` after every page. Queued on a live run.
  Started from a stopped script (`SettingKey.TsumListOnly`), the run exports and
  stops. Beta.
- The Tsum List CSV ends in a `build` column (`global`/`jp`), so a reader such
  as the stats site can tell an INTL list from a JP one.
- `round.start` and `round.end` carry `build`, and `round.end` also `myTsum` and
  `skill`, so a live consumer can file a round without waiting for its CSV row.
- **Naming** is by portrait first: `src/tsumsCollection.dat`, rendered from
  each tsum's `_l` art. When the portrait can't separate art twins (Donald and
  his variants, the Minnies, Piglet), the name printed on the panel decides:
  `src/tsumNames.dat`, from the game's `win_tsumname_<id>` strips. On emulator
  this named all 355 of 355 correctly, 350 of them by portrait alone.
- **`skill_progress`**: percent through the current skill level, read off where
  the skill bar's yellow fill ends (fitted on 25/37/50/75%, all within 0.2%).
  Empty at MAX. Reads ~2 points high near 0%.
- The level row ends short of the "x2" badge some tsums wear beside it.
- After a card is tapped, the export waits for the portrait to change and then
  hold still before reading it (`awaitCollectionPortrait`). For ~270ms the old
  portrait holds still, so a stillness check alone reads the previous tsum.
- **`src/tsumsCollection.dat`**: the portrait fallback, rendered from the `_l`
  art. On its own it named only 4 of 39 live panels: many panels draw a
  different image, such as McQueen's side view.
- **Digit reader**: a `StatsRegion` can read `/` as a field break (`slash`) and
  enlarge small text (`scale`). The collection's 9px dates are read under five
  floor/scale pairs until two agree.

### Changed

- `sortCollection` can also set "Show owned Tsums only" and returns the dialog's
  previous state; `restoreCollectionSort` puts both back.
- `collectionOffersRaise` is split out of `raiseSelectedLevelCap`. The export
  also uses it, because the level row moves right when the padlock is drawn.

## [3.0b5]

### Summary

- Settings page reorganized: Skills, Round (chain limits and bonuses) and Hearts are the first three tabs, the run settings moved to General, and setting descriptions are shorter.
- Japanese (日本語) added as a language for the settings page, Quick Bar and log.
- Copy with settings list option added: a copied settings code can carry a short list of its skill type and the settings changed from default.
- Quick Bar gained a second page, switched by the dots beside Report: heart sending and one-by-one receiving, Unlock now, Copy settings code and the other bonus items; the coin readout has its own toggle to show round/run times.
- Sending hearts through the ranking is faster, and hearts sent without a "Heart sent!" popup are now counted.

### Added

- **Japanese** (`ja-JP`): `src/uiJa.ts` and `src/logsJa.ts`. Bubbles are ボム, as in
  the Japanese game. Skill, box and Quick Bar labels stay English, as in zh-TW;
  every log sentence is translated.
- **Copy with settings list** (General > Settings code). A page-only switch in
  localStorage (`tsumtsumsharelisting`), not a setting. When on, Copy puts the
  skill type and the rows that differ from default on one line under the code; the QR stays the
  bare code and paste still reads only the code.
- **Quick Bar page two**, flipped by a toggle stacked over Report (`.qb-side`),
  so it costs no width; Report is now glyph-only. Both pages share one grid
  area so the strip does not jump. The hotspot now covers the whole side
  column, so pages can be switched mid-run.
- **Hearts toggles are live.** `sendHeartsAuto` and `receiveHeartsOneByOne` are
  `LiveWhen.Now`; `quickBarSyncJob` adds or removes their job using
  `runTaskTable`'s spec. The settings panel gets this too.
- **Strip actions.** Lvl (an open padlock) calls `unlockLevelsNow()`; Copy code broadcasts
  `PageMessage.CopyShareCode` and the settings page (which owns the codec)
  copies from the store and answers `ShareCodeCopied`/`NotCopied`. Both chips
  sweep (`data-busy`, `qbBusyStart`/`qbBusyEnd`) until answered, and the outcome
  is a banner rather than a colour. The strip's banners and log lines go through
  `runScriptCallback`: a `runScript` counts as a run, and its end cleared them.
- **Readout toggle**: two stacked dots on the coin readout's left edge flip
  `<body data-readout>` between the coins and times tables, independent of the
  page. `qbNameHotspot` sends one rect covering the side column and this toggle.
- **`ts.runClock`** counts round time at every round end (stats on or off) for
  the readout's times table.

### Changed

- **Settings tabs regrouped** as Skills, Round, Hearts, Gameplay, Chores,
  General, Debug. Round holds chains per scan, max chain and the bonuses.
  Run-level rows (auto launch/play, round delay, max round, stats, app restart)
  moved to General; Advanced is gone. `SHARE_TABS` now covers Round, so share
  codes and presets carry the same rows as before.
- **Setting help text shortened** to about one line each, English and
  Chinese; conflicts, coin/ruby spending and what 0 means are kept.
- **Faster heart sweep.** `dragList` settles on `settleScreen` instead of a
  fixed 900ms rest (mail scrolls too), and the extra 400ms rest after each
  friend-list scroll is gone. A send whose toast never shows (~6% on BlueStacks,
  each ~5s of polling) now ends once its row turns blue, and is counted. The
  row turns blue ~0.5s before the toast, so that wait is `HeartNoToastPolls`,
  and a screenful that reads empty after sending clears any late toast before
  scrolling past its rows.

## [3.0b4]

### Summary

- Fixed Box Buying stalling on the box's reveal card while the Quick Bar is up.
- Delay Skill ReActivation setting added: holds a full gauge for a set time after each activation so a skill with a duration is not wasted.
- Wait for Settle is now set in seconds (0.0-3.0) instead of milliseconds.

### Added

- **Delay Skill ReActivation** (Skills tab, Beta). Stored as
  `skillReactivationTenths`; `skillStillRunning` refuses an activation within
  it of `useSkill`'s last tap, so every activation path honours it. Live on the
  next activation; last share slot. Number rows gained `scale` so a tenths value
  shows as seconds.

### Changed

- **Wait for Settle shown in seconds.** Still stored as `skillSettleMs`, so
  saved settings and share codes carry over; the row uses `scale: 1000`. Scaled
  rows now show one decimal, step by 0.1 on the fine buttons and open a decimal
  keypad.
- **`build --adb` pushes to every emulator in `adb devices`** instead of a
  hardcoded serial; `--device SERIAL` still picks one.

### Fixed

- **Box reveals close under the Quick Bar.** The strip hides the reveal card's
  foot probe, so the card read only as `ClosePage` and `clearBoxReveals` tapped
  the blind advance forever. It now presses Close on `ClosePage` too.

## [3.0b3]

### Summary

- Fixed Unlock Level and Box Buying repeating back to back instead of waiting their set hours, and Unlock Level missing capped Tsums when the collection opened past its first page.

### Fixed

- **Unlock Level and Box Buying no longer loop.** Their `true` ("ran" for the
  Now queue) reached the scheduler as "due again next pass"; `taskBody` now
  drops it. A device ran the sweep every ~7s for hours.
- **The level-cap rewind waits for the grid to load.** After a re-sort the grid
  shows placeholder cards for ~0.5s with no left chevron, so the first-page
  check said yes on any page and the sweep read nothing capped.
  `awaitCollectionLoaded` polls `CollectionGrid.loading*` before rewinding.

## [3.0b2]

### Summary

- The next round starts about 3 seconds sooner after the score tally, and the tally's count-up is now skipped with round stats off too.
- Gaston skill improved and moved to Beta.
- Fixed Unlock Level and Box Buying repeating back to back instead of waiting their set hours, and Unlock Level missing capped Tsums when the collection opened past its first page.

### Fixed

- **The play job is due again as soon as a round ends.** The scheduler stamps
  `lastRunTime` after a job returns, so the play job's 3s interval kept the
  finished tally on screen for 3s before Play was pressed. A job may now return
  `true` to be due on the next pass; `taskPlayGameQuick` does after a round.
  The count-up tap itself worked -- on the device it cut ~0.6s off a count-up
  under a second long.
- **The count-up tap is retried after 400ms, not 1000ms.** With stats off the
  first look at the tally comes straight off the level-up panel, mid-fade, and
  the game drops that tap; the count-up (~1.25s) had ended before the retry.

## [3.0b]

### Summary

- New "Wait for Settle" setting on the Skills tab: once the gauge fills, waits up to a chosen number of milliseconds (steps of 200) for the board to refill before firing the skill, popping bubbles into a board still moving as the Bubble Strategy allows, so it goes off on a full board rather than a half-empty one.
- Bubbles are no longer popped the moment they appear or right after a skill fires, when the burst has left nothing round them to clear; the Bubble Strategy spends them once the board has refilled.
- The score tally's count-up is tapped through whether or not round stats are being recorded, so the next round starts sooner.
- Box Buying can buy the Pick-Up Capsule: pick it under "Box to buy" and the sweep buys from the capsule while one is on sale, opening each and closing its prize, whether a tsum or an item, closes the Last Prize the final capsule hands out, and stops once the capsule is sold out.

### Added

- **`BoxType.Capsule` -- the Pick-Up Capsule under "Box to buy".** It shares
  the store's limited-time tab with the Select Box, so `readBoxTabs` reads
  the tab's icon (`BoxStore.capsuleIcon`: the machine's red base, either side
  of its gold plate) and reports `limited` -- `capsule` or `select` -- which
  `openBoxTab` puts in the slot; a player who picked one never buys the
  other. The capsule sells singly, so any size buys one at a time. Its
  confirmation (`ConfirmPurchaseCapsulePage`) is retuned to today's "Left: N"
  dialog on the cyan bands instead of the dome gradient; the reveal loop taps
  through "TAP! OPEN!" and the ~9s spin blind, and closes either the reveal
  card (a tsum) or the game's GET! dialog, `EventGift` (an item), which it
  now treats like the card. The last capsule follows its GET! with "Last
  Prize!" over the store -- the same dialog, another title -- which the first
  device run stuck on: `EventGiftLastPrize` (`EventGift`'s `lastPrize`
  configuration) carries the GET! entry's chrome with two probes on the wider
  title, thresholds sized to the sparkles that play over it, and the loop
  closes it like the rest. The sold-out store reads as it does for a box (the
  tab's ribbon stops above the icon probes; the button is blue), so the next
  pass ends on `box.soldOut`. The tab read, the confirmation, the spin and
  the GET! Close ran on MuMu; the Last Prize entry and the sold-out pass are
  proven on the device's own captures only.

- **`src/chainCounter.ts`: every measured drag reads the game's own chain
  counter.** The number the game draws beside a chain's head is its outline
  (`game_num_48_blue` over the white plate) boxed off a navy mask, sampled to
  a 20x28 grid and scored against `ChainDigits`, templates the development
  toolkit's `chain:digits` renders from the sprite itself. Read with the
  finger still down, `settleMs` after the last MOVE. Gaston's passes log it
  as `registered` beside `chain` (and `skill.gaston.done` lists both), with
  `counter` saying where the number sat and what else was on the frame, and
  `registeredLate` a held chain's count again before its release; the play
  loop's chains log `board.chainDrawn` under a skill that sets
  `SkillHandler.readsChainCounter`, which Gaston does. Nine recordings of his
  drag were tuned without this number ever being in the log.
- **`SettingKey.SkillSettleMs`.** `useSkill` runs `settleBoard` with the
  setting as the budget and no floor between the gauge read and the activation
  tap, ahead of the fever hold-off and `beforeActivate` -- the tap goes out the
  moment the tsums have landed, or at the deadline. Milliseconds rather than
  fractional seconds because a share code carries whole numbers. Live (`Now`,
  read per activation), in share codes, presets and the stats CSV, and a Run
  order chip when set. With it on, `maybeAutoTapSkill` stops blind-tapping
  `bareTapActivates` skills and reads the gauge instead, since a blind tap
  cannot wait for the board. `skill.use` carries `settleMs` (what the wait
  took) and `settled`.
- **`settleBoard` takes an `onMoving` callback**, run once at the first reading
  that shows the tsums moving. The settle look above uses it to
  `popGameBubbles()` -- the Bubble Strategy's own budget, under the same
  hold after an activation as `link` -- so a board found refilling gets its
  bubbles spent into the drop, and a board already still keeps them.

### Changed

- **The tally's count-up tap is a dispatch handler, not `waitForScorePage`'s.**
  `dismiss.tallyCountUp` fires on every look that names the tally -- the play
  loop's, a chore's, `navigate`'s -- where with stats off nothing aimed a tap
  at the count-up at all, only `nav.move.exit`'s Close at a button not yet
  drawn. `record.tallyRow` (`readTallyRow`) reads the button row, the medals row
  and Play off one frame into `Tsum.tallyRow`; the count-up tap, the Play
  shortcut (`nav.move.tallyToGame`, which used to capture its own frame through
  `tallyPlayShown`) and the stats read (`roundMedalsRow` is gone) all read that.
  Each tap logs `page.scorePage.skipping` and is followed by a settle, so the
  next look reads the finished row; `stats.tallySkipped` still sums them.
- **Gaston's route is the longest path over the Gastons, from wherever it
  starts.** `gastonChain` runs `findLongestTsumPath` over every component of
  the free board under `GastonConfig.searchSteps`. The snake from a top corner
  (`gastonSnake`, `gastonRows`, `gastonHops`, `rowGap`, `rowHeight`,
  `snakeSteps`) is gone: on the device a route forced from the corner ran
  upward into dead ends, into bubbles and back over itself, and the game
  stopped linking there. Replayed over 725 logged boards it plans 15,917 tsums
  to the snake's 15,743. `skill.gaston.pass` carries `bubbleAt`, the bubble
  centres, so a hop across one can be checked offline.
- **Gaston's route is planned over the tsums the game paints, from the head
  the finger is on.** `gaston_8.mp4` aligned to its log: the colour cluster
  held Donald, the Cheshire Cat and an orange tsum on most boards under the
  fever tint, every route through one stalled or lost its head (the six held
  chains registered 7-19 of 24-37), and the head check's eight far probes
  were mostly those same tsums, so it read live heads dead 27 times in 40 and
  each lift popped a chain of three. Now `gastonLinkChain` lands on the head,
  waits `paintMs`, and reads every circle's floor rise (`gastonFloorRead`,
  `paintRise`): what rose is Gaston, the route is `gastonChainFrom` over
  those, a head that painted nothing is lifted with one tsum under it and the
  pass tries another (`deadRetries`). No read inside `paintBlackoutMs` of the
  close; a pass that cannot read plans off the last read's leftovers
  (`gastonCarry`, `carryMatch`, pruned by each cancel's blast), else the
  cluster. `skill.gaston.pass` now logs the whole scan as `board`, with
  `painted`, `head`, `source` and `carried`; `deadAt` is gone.
- **Gaston's hops cross nothing.** The game links along the line between two
  MOVEs and takes a line back over the previous link as undoing it (a 37 planned
  registered 7 that way). `gastonNeighbors` keeps only hops whose segment
  passes no other tsum's centre within `crossAvoid` nor a bubble; replayed over
  103 logged boards the routes plan 99.5% of the unfiltered length.
- **Gaston's drag starts from the route's higher end.** `gaston_7.mp4` aligned
  to its log: five of seven dead drags began on a leftover at the bottom of
  the pile, where a longest path's tip lands. `gastonOrient` draws from the
  higher end, an end touching a known leftover losing (`frontierAvoid`).
- **Gaston's window is two cancelled chains, then one held through the
  close.** A chain released while the skill still runs charges nothing, even
  the part of its clear that pops after the close, so after `passesBeforeHold`
  cancelled passes the next chain's finger stays on its last tsum until
  `holdPastCloseMs` past the estimated close (`gastonLinkChain`), and from the
  release the button is spammed until the gauge reads full (`gastonSpamSkill`,
  replacing `gastonAwaitGauge` and the chain drawn after the close). Bubbles
  are the skill's from the first activation to the tally
  (`claimsBubbles` off `roundStartedAt`) and the Bubble Strategy's before it;
  the cancel spends every bubble (`bubbleReserve` 0, since each activation
  leaves one), the one over the most leftovers first (`gastonBubbleWorth`,
  logged as `near`). `skill.gaston.pass` carries `heldMs`; the done record
  carries `heldMs`, `releaseLeadMs` and `spamTaps` in place of `charged`.
- **The hold after a skill activation is two seconds from the tap, not one
  scan.** `GameBubbleConfig.holdAfterSkillMs` replaces `settleScansAfterSkill`.
  `useSkill` stamps it at the activation, so an auto-tapped skill is covered
  too (only the play loop's own path stamped the old one), and
  `bubbleTapBudget`, `link`'s per-chain pops and the All Bubbles ASAP sweep
  all honour it (`bubble.heldAfterSkill`). A blind-tapped burst reads the
  button once after the tap while bubbles are on the board: still Active means
  it fired, so the hold is stamped and the scan's bubbles dropped
  (`skill.blindTapFired`). A skill's own pops and sweeps are untouched.
- **A bubble is held for a second after it is first seen**
  (`GameBubbleConfig.minAgeMs`). The blast count is one frame's reading, and a
  burst's bubble first shows mid-clear, where it can read surrounded over a
  hole -- Ariel+ popped hers the instant she made them. `trackGameBubbles`
  carries sightings across scans by position (`GameBubble.firstSeen`), and the
  unripe release is per bubble by age (`unripeReleaseMs`, 3s) instead of five
  consecutive scans. `bubble.found` and `bubble.unripe` carry `age`.
- **`gaston.ts`'s comments trimmed** to what the code needs: recording notes,
  measurements and history removed (3416 to 2522 lines, no code change).
- **Gaston's disabled fever dodges removed.** The fever-switch and fever
  start/end waits (`dodgeSwitch`, `dodgeFever`), their rescan and the per-hop
  steps (`stepsPerHop`, `pacedMoves`) were all off; `skill.gaston.pass` drops
  `waitedMs`, `replanned`, `fever`, `feverWaitMs` and `feverRing`. The antler
  read stays (`gastonWatchAntlers`, `antlerProbe`).
- **Gaston's Debug-tab experiments removed**: Drag dwell, Board colour model
  (radial) and Merge cluster fragments. The paint read replaced them; the scan
  no longer reads each tsum's rim drop.

### Fixed

- **Gaston's route is the board's biggest colour cluster, and nothing else.**
  The palette -- learned by size on the window's first board, matched by colour
  after -- is gone with `gastonPalette`, `paletteShare`, `paletteMinShare`,
  `paletteDistance` and the pass record's `palette`. A recorded round read
  chain by chain (`gaston_2.mp4`) had ten of 21 chains start on a leftover the
  palette had admitted, by size on a board still half leftovers or by colour
  within the scan's merge distance, and link one to four tsums of 17-33
  planned; a fever-tinted board also left one window scanning 18 passes at 4
  matched tsums. A route over one cluster is at worst a chain of one leftover
  colour.
- **Gaston's drags stay out of the fever switch, where the game stops
  linking.** The game takes no link for 0.5-0.75s as the fever backdrop
  switches, and a drag under way loses its head there: `gaston_4.mp4` had 33
  planned register 11 with the drawn line frozen for 1.1s, and `gaston_6.mp4`
  had the fever's exit land inside four of eight held chains (13, 9, 14 and 24
  of 32, 22, 24 and 30 planned), two of which then never filled the gauge. The
  exit is predictable -- the backdrop comes on 1.3s after the tap as the face
  fades (`faceMs`) and stays exactly 8.35s (`feverMs`, nine of nine) -- so a
  drag that would straddle it waits for the switch and the freeze behind it
  (`gastonAwaitSwitch`, `switchFreezeMs`), and a switch seen just before any
  drag holds it the rest; the backdrop is read as the chrome beside the score
  not being its plain-board colour (`plainChrome`), since each fever theme
  paints its own there. Two approaches to the freeze came first. A synchronous
  MOVE at the host (`moveTo`'s `wait` flag, Gaston's `pacedMoves`) on the
  theory that the UI thread blocked and the moves batched: measured at ~2ms a
  hop with the chains dying all the same, so the freeze is the game's own; the
  flag is off. And a probe of the coin the game draws on a
  linked tsum, with a hold on a miss, which lost more than it saved
  (`gaston_5.mp4`: 13 chains in a round where the one before drew 23) -- the
  scan's centres sit ~14px off the sprites, and the game reads a finger
  returning to the previous tsum as undoing the last link. `stepsPerHop` is 0:
  a midpoint sample linked neighbours out of order. `skill.gaston.pass`
  carries `dragMs`, `overMs` (the wait on the game beyond the dwells),
  `waitedMs` (the hold-back from a switch) and `fever`. `GastonConfig.dodgeSwitch`
  false turns the hold-back off while the backdrop is still watched, so `fever`
  still says which drags went out under one.
- **Gaston's charge opens the next window itself, and no activation goes out
  inside a window.** The spam tap's read of a full gauge was handed to
  `useSkill` for the tap, but once the button has fired the empty gauge
  behind its flash reads empty, so `useSkill` saw no activation and the play
  loop played the window: `gaston_6.mp4` had it chain a Gaston board for
  eleven seconds, and once fire a second activation four seconds into a
  window, wasting the rest of it. `afterActivate` now runs `gastonWindow`
  after `gastonWindow` while each charge fires the next, anchoring each at
  the read that saw the gauge full and logging `skill.use` with `charged`;
  and `SkillHandler.stillRunning`, which Gaston answers until the window can
  have closed, makes `useSkill` and `maybeAutoTapSkill` leave a full gauge
  alone (`skill.stillRunning`). The spam loop stops when the round ends under
  it, and a pass whose scan reads well under the board the gate just saw full
  rescans for up to `flashRetryMs` (`rescans` in the pass record) -- the fever
  label's flash read 29 of 40 and drew a chain of 5.
- **Gaston's drag is the play loop's, 10/10/10 and unpaced.** It dwelt 40ms
  a tsum with a paced MOVE for a while, on `gaston_3.mp4`'s finding that an
  18ms dwell registered 279 of 456 planned -- measured on the snake route,
  whose reach-length hops and back-crossings the crossing-free route has
  since removed. At 40ms a thirty-chain was 1.3s and the window's three
  passes outran its six seconds: the device log of 2026-09-21
  (`muc2hht99b`) had the closing drag out 1.2-3.8s past the close in every
  window, while the play loop's 10ms chains ran the same Gaston boards
  whole between windows. A thirty-chain is ~0.35s.
- **A Gaston chain with no bubble to cancel it is held when its pop would
  refill past the close.** The pass used to wait out the pop
  (`chain * popPerTsumMs + popTailMs`, 3.4s for a thirty) and draw the next
  chain on the refill; past the close that refill is leftovers. Three of six
  windows in `muc2hht99b` lost their charge that way, and the next
  activation then opened on a full board of leftovers. `gastonLinkChain`
  now asks a `holds` rule at the head -- the tail, or no bubble and the pop
  running past `closesAt` -- in place of `cancelBefore`.
- **Gaston's cancels no longer tap the HUD buttons.** The hem the bubble
  capture runs below the play square brings in the two round buttons under the
  bowl, read as bubbles on every pass; `hemButtons` names them and
  `gastonNotButtons` drops them, so a cancel lands on a bubble in play and a
  pass with none waits out the pop.
- **Gaston's routes keep clear of the bubbles resting on the bowl.** Four
  recordings at dwell 10/20/34 (2026-09-21), the planned route drawn over
  the frames: every chain that died mid-drag died on a bubble the pass had
  not read -- the Hough pass loses the resting ones under the rim lights, the
  scan reads a bubble's icons as a tsum, and the paint read passed it.
  `gastonBubbles` now adds a second Hough at `bandParam2` over the bowl's
  bottom (`band`) and the round's memory of every read
  (`gastonRememberBubbles`, `soft`), both planned round. The pass record
  carries `band`, `soft` and every circle's paint `rises`. Clean routes
  registered whole at 10ms, so the dwell was not the lever. The first run on
  this charged 13 windows of 18 (5 of 23 before); `bubbleAvoid` was 1.4
  widths for that run and cut a full board into routes of 4-13, so it is
  back at 1.0.
- **The band's bubbles are tapped as cancels.** They were `soft` too at
  first, and the resting ones stood untouched: over six runs on 2026-09-22,
  30 of the 35 chains released without a cancel had bubbles on the board,
  all soft, 66 of the 78 in the band and read hard by the next pass often
  enough. `gastonCancelBubble` and the no-bubble hold now count the band's
  finds (`gastonTappableBubbles`); only the memory's stay untapped, since a
  remembered bubble may have rolled when a clear went out from under it.
- **A starved carry falls back to the cluster.** The window's first read
  finds a board of leftovers; the first clear slides them into the positions
  the carry remembered and the Gastons that land read as leftovers too, so
  221 of 291 passes that day planned nothing and six windows of 23 drew no
  chain at all. A pass whose carry leaves nothing plans from the colour
  cluster and drops the carry until the next read (`starved` on the record).
- **Gaston's window checks each step instead of assuming it.** On
  2026-09-23 (`mudehgre4r`) three passes went uncancelled with a remembered
  bubble on the board, and six charges failed. After each failed charge the
  next activation opened on leftovers, and it took windows to recover. A
  cancel is now checked off the tsum count (`cancelDrop`). One that did not
  take taps the remembered bubbles too, then waits out the pop instead of
  planning over it. The charge stops spamming once the held clear is over
  (`chargeTailMs`), and a short chain is followed by other colours' chains
  (`mixedChains`).
- **Gaston's chains without a paint read are planned over his colour cluster,
  less the carry.** `gaston_100.mp4` (2026-09-23), aligned to its log, had
  three of four failed charges on held chains planned without a read over
  tsums that were not his. The carry alone took everything dropped since the
  read for Gaston, so two ran through Lotsos and Stitches. On the third,
  reads had been switched off after three lifted heads that *had* painted.
  Now only heads that painted nothing (`blank`) switch reads off, as the
  header always said.
- **Gaston's pass scans again after waiting out the fever switch, and a missed
  cancel reads the board again.** `gaston_101.mp4` (2026-09-23) charged 5 of 7
  windows. One failure was a held chain drawn 1.5s after its scan: the pile
  had moved, and it linked 7 of 19. The other was a cancel tapped on a tsum
  the band pass took for a bubble. The real bubble sat beside it, and the
  36-chain popped slowly through the close. A wait over `replanAfterWaitMs`
  now rescans, and an unconfirmed cancel taps whatever a fresh read finds
  (`freshTaps`). The refill gate after an uncancelled pass now also waits
  out the extra chains' pops (`popMs`).
- **Gaston's no-bubble hold is judged against the earliest close, and a read
  route keeps his tsums along the top.** `gaston_102.mp4` (2026-09-23)
  charged 6 of 7 windows. The skill closes at tap+9.65s (the antler backdrop
  went at 9.60-9.72 in all seven); `closesAt` puts it 1.0-1.65s later. The
  one miss was a 29-chain with no bubble, judged to pop out before that late
  close: it went unheld and refilled with leftovers. Both holds now use
  `refillBy` (tap + `openMinMs` + duration). The HUD band also cut the
  Gastons joining a pile's halves (6 planned of 14 painted); painted circles
  are now cut only above `paintedHudBand`, 8% more planned over 153 passes.
- **Gaston's drags wait out a fever starting or ending.** Checked on video,
  `gaston_102`-`104.mp4` broke most chains short, about a third of them at a
  fever's start or end, which the antlers hide from the chrome probe. The ring
  round the fever gauge shows both: a drag now waits `feverStartMs` past it
  lighting, and for it to go dark when the fill says the fever ends inside
  the drag (`dodgeFever`, `feverWaitMs` on the pass record). Off by default:
  `gaston_105.mp4` broke as many chains with it on, and its waits cost time.
- **Gaston keeps a bubble for the next cancel.** `gaston_107.mp4` spent 2 and
  3 bubbles cancelling chains of 4 and 5; two held chains then had none and
  the next window's 29-chain went out uncancelled. A chain under
  `cancelMinChain` now spends no bubble, and a cancel leaves one standing
  (`bubbleReserve` 1; `spared` on the pass record).
- **Gaston's drag dwells 30ms a tsum (was 10).** On BlueStacks, `gaston_102`-
  `103.mp4` at 10ms linked 17 of 41 chains whole; `gaston_104`-`108.mp4` at 30
  linked 44 of 75 (73-87% of planned tsums against 57-67%).
- **Gaston's drag picks a stalled chain back up.** About 1.8% of hops fail
  at random, breaking ~40% of thirty-chains. Every 4 tsums and at the end, a
  capture looks for the game's gold coin on the tsums behind the finger; with
  none on four, the finger walks the route back to the last coin (the undo
  unwinds the chain to there) and draws on (`rewind`, `rewinds` and `coins` on
  the pass record). A stall that comes back at the same place is the route's
  (`gaston_111.mp4`: three of four redraws stalled where the first had), so it
  is planned afresh from the chain's end without the failing tsum, or the drag
  stops there; no walk back runs into the close.
- **Gaston's closing chain goes out at once and lets go as the antlers leave.**
  The switch wait held it 0.8-2.6s past the close on `gaston_108`/`109.mp4`,
  and the hold ran to `closesAt`, 1.0-1.6s late. The antlers stay up 8.4-8.6s,
  so the close is timed off them (`antlerMs`); the chain is cut to end
  `closeLeadMs` before it (drags over the close broke 5 of 7), held, and let go
  `antlerReleaseMs` after the antlers leave the chrome. `dodgeSwitch` is off.
- **Gaston's coin check no longer throws mid-drag, and a throw lifts the finger.**
  It called `getImageWidth`, which `globals.d.ts` declared but the host does
  not have: every drag of 12+ threw with the finger down (`gaston_110.mp4`),
  and five in a row restarted the app. `globals.d.ts` now declares only what
  the host registers (12 phantom natives dropped), and `gastonLinkChain` lifts
  the finger on any throw.
- **Gaston's play-loop rules start at his first activation.** `chainLimits`
  (one uncapped chain a scan), `extraClusterSlots` and `readsChainCounter`
  (a counter read per chain) held from the round's start,
  so the loop chained almost only Gaston before the skill had ever fired, and
  `gaston_112.mp4` redrew the same three short chains for 15s. All three now
  follow `gastonActivated`; `SkillHandler` takes a function for the last two.
- **Gaston's windows spend spare bubbles.** An uncharged window hands the
  board to the play loop, which keeps its bubbles for the windows; the windows
  spared every chain under `cancelMinChain` and never popped on a pass with
  no chain, so `gaston_113.mp4` had ten along the bottom by the fourth window,
  refills with no room and 29 of 44 passes drawing nothing. From
  `surplusBubbles` (3) every release is cancelled, and a pass with no chain
  pops all but the reserve (`popped` on `skill.gaston.done`).
- **Gaston's windows clear the other tsums off a crowded board.** Other
  colours' chains went out only after a Gaston chain under 15, four at most
  inside 600ms, and never on a pass with no Gaston chain -- 26 of those in
  `gaston_113.mp4` lifted the finger on boards of 20-odd leftovers. Now a
  board with `mixedFrom` (15) leftovers gets them too, every chain that fits
  in `mixedChainMs` (1000) top of the pile first, and a pass with no Gaston
  chain clears them instead (`gastonClearLeftovers`, `skill.gaston.clear`),
  all while their refill still lands as Gaston. A cancel is judged on the
  whole clear, not the Gaston chain alone.
- **Gaston's window holds its closing chain whenever another would not fit.**
  A chain was held only when it ended inside 800ms of the earliest close, so
  on `gaston_114.mp4` four windows of ten cancelled a second chain that ended
  just short of that and drew a third after the antlers had gone -- released
  0.5-1.8s late, each window 1.5s longer. Now a chain is held when the next
  pass (`nextPassMs`, 1.5s, plus a drag as long) could not end before the
  close. A drag stopped mid-route also reports what it linked, not what was
  planned, so the log, its pop wait and the charge go by that (`gaston_114`
  logged 33, 28 and 23 for drags that had linked about 5, 13 and 9).
- **Gaston's stalled chains walk back to the chain's real end.** Most stalls
  came back on every redraw: on `gaston_114.mp4` a tsum was linked early,
  from one three before its turn, so the chain ended one short of the last
  coin and the next hop was out of that tsum's reach -- the walk back to the
  last coin, the redraw and the replan all started from the wrong tsum. The
  walk back now goes to the tsum before the last coin, the end in either
  case, and plans a fresh route from there clear of what is linked. A stopped
  drag logs its whole route again.
- **Gaston's refill gate starts at the release.** Its floor ran from after the
  cancel's check, adding that check to every pass; it now runs `fillMinMs`
  (800) from the release, and the full, still count decides the rest. The
  hold judges the next pass on the round's measured refill cycle, and each
  pass logs its timings (`headMs`, `releaseMs`, `prepMs`, `cycleMs`): on
  `gaston_116.mp4` a cancel's refill landed 0.95s after the release and the
  next grab came 0.65s after that.
- **Gaston's window plays two cancel rounds, then the closing chain as the
  skill ends.** Holding the second chain whenever a third as long would not
  fit made every window on `gaston_116.mp4` one cancel and a hold idle a
  second into the close. Now both cancelled chains are cut to an even share
  of the time to the last cancel, timed so its refill lands as the antlers
  go (the round's measured refill cycle), and the closing chain is drawn the
  moment they leave -- the game links right after the close, only not across
  it -- cut to `closeChainMax` (20) and released at once, about 0.9s later.
  A closing chain that fits before the close is still drawn and held.
- **Gaston's closing chain is long enough to fill the gauge again.** Only
  its clear fills the gauge, and the 20 cap of the entry above left it short:
  on `gaston_117.mp4` every charge waited ~2s on the chain's own pop, the
  gauge stayed empty through the next window, and five of sixteen never
  filled, where the 23-35 of `gaston_116.mp4` filled it before the next
  window's first chain. `closeChainMax` is 28 (release ~1.2s after the
  antlers), and a closing chain begun before the close stands still through
  it and finishes after (`pausedMs`).
- **Gaston's closing chain reads the paint when it starts past the close.**
  The read was off from `paintBlackoutMs` before the close, so a closing
  chain begun once the antlers had gone was planned off the colour cluster:
  on `gaston_118.mp4` one linked 1 and others broke at 16-24 of 28, charging
  the gauge in 1.3-2.1s instead of at once. Past the close a touched Gaston
  paints the rest as it does inside the window, so that chain reads again,
  and a stall in it can replan.
- **Gaston keeps one bubble from cancel to cancel.** A cancel tapped only
  the bubbles its own read found, remembered ones only when those did not
  take, and a short chain spared them all until three were up: passes on
  `gaston_119.mp4` saw four to seven, each cutting the routes round it. Now
  every cancel taps every known bubble but one -- kept out toward the rim,
  where it cuts the fewest routes -- and from two up (`surplusBubbles`) a
  short chain is cancelled too.
- **Gaston finds the bubbles the Hough misses at the bottom rim.** Lit by the
  rim, they went unread, the tsum scan took them for tsums -- the paint read
  for Gastons, the one behind showing through -- and routes ran into them
  and popped the chain there (two of four late boards on `gaston_120.mp4`),
  while the cancels left them standing. A scanned circle in the bottom band
  whose coin grid reads `bubbleGold` gold (their icons) is now a bubble:
  planned round, and tapped. A chain with no bubble to cancel it is judged
  on every known bubble, remembered ones included, since the cancel taps
  those too now.
- **A Gaston closing chain that stops short is followed by another.** Only
  the closing chain charges the gauge, and one that stalled and stopped at 9
  or 8 (two of ten windows on `gaston_121.mp4`) left the window uncharged
  and the play loop to fill it. While the closing chains total under
  `gaugeChain` (24), another is drawn once the last one's pop has landed --
  every clear past the close fills the gauge -- up to `closeRetries` (2).
  The gauge is tapped through the short chain's pop first and the retry
  goes out only if it did not fill: on `gaston_122.mp4` a 23 was retried,
  the retry found nothing, and the spam's budget had run out behind it, so a
  gauge that may have been full was never tapped (`chargeMinMs`).
- **Gaston's cancel after a long chain keeps no bubble back.** The chain
  earns one as it clears, and that one is the next cancel's; keeping the
  reserve as well left two to four on every board of `gaston_122.mp4`. A
  chain under `bubbleEarnChain` (12) still keeps one.
- **Gaston's stall recovery keeps to the pass's slot and the chain's head.**
  On `gaston_123.mp4` rewinds ran three cancelled passes 0.4-1.6s past their
  slots, and each of those windows lost its second cancel; a redraw is now
  cut to what still fits, as the first draw is. A stall in the first four
  tsums found no coin (they carry dots), walked back to the head, redrew the
  same stall and stopped at 1 -- 1 drag in 10-20. The last coin is now looked
  for from the second tsum (`coinBackFrom`), and a repeat stall at the head
  replans clear of the route's second tsum.
- **Gaston's windows play to the end of the round.** A pass ended its window
  whenever the screen did not read as the game, which the last five seconds'
  flashing border does not: the last windows of `gaston_123`/`124.mp4` quit
  under it and the play loop drew short chains of any colour to the end.
  Only a round-over page ends a window now, as in the play loop.
- **The chain counter reads every colour the game draws it in.** Navy is only
  1-9; past that it is crimson on a pink plate, slate, brown with the digits
  touching, and rainbow from 30, so Gaston's counts -- mostly past 10 when
  read -- registered on 15% of drags. Each colour is its own mask now
  (`styles`), touching digits are split, and the plate may be pink: 67% of
  `gaston_124.mp4`'s drag frames read, 2 to 40. Gaston's rewinds log the count
  at each (`stallCounts`).
- **Gaston's last cancel keeps a recovered chain.** Cut to its slot after a
  rewind, `gaston_124.mp4`'s recovered chains went out at 10 and 13 of 45;
  the last cancelled pass's redraw may now run `rewindGraceMs` (500) past it.
- **Gaston's stall check believes the game's count over the coins.** On
  `gaston_125.mp4` a chain the game counted at 24 was walked back to route 12
  on a coin read that missed. A coin stall is now overruled when the count is
  within `countSlack` (3) of the finger (`countKept`), and a count past the
  last coin moves the walk back up to it, keeping what is linked.
- **The chain counter is quick again.** Its colour masks box ~7 digit-sized
  shapes each on a Gaston board, and the full plate read of every one took a
  read to 76ms (341 at worst); 16 plate points per box, in one read, drop
  most of them first (`plateProbeFrac`). A read along a route now looks only
  round its last `nearTail` (12) tsums, where the counter is.
- **Gaston's cancelled chains go out at a stall instead of being redrawn.**
  Over `gaston_124`-`126.mp4` a cancelled pass's rewinds won a median 5 tsums
  for 610ms -- time the next pass draws ~20 in -- and the trims that followed
  were most of `gaston_126.mp4`'s cut-off chains. A cancelled chain releases
  at a stall once `stopFrom` (8) are linked, or after one redraw below that.
  A closing chain stops when the game's count has not moved since the last
  stall (the board sat pale for 3s after a close the fever ended at), and the
  retry now judges the gauge on the game's count, not the route drawn
  (`gaston_126.mp4`: 42 drawn, 6 linked, no retry).
- **Gaston's window opens no earlier than 4.6s.** The skill's own drop and
  the last closing chain's pop both play out after the animation, so a count
  full at ~3.8s was a board about to clear: those windows drew 0-14 on their
  first pass (dead heads, short routes, a fever starting). Over 637 windows
  to `gaston_129.mp4`, gates that left before 4.6s drew a median first chain
  of 6-11, those from 4.8s on 23-24. The gate's floor is now `openFloorMs`.
- **Gaston's cancelled chains let go at their last tsum.** Each waited
  ~170-200ms there -- the end coin check's 80ms settle, then the count's
  60ms settle and read -- for a stall it would release as it stood anyway
  and a count only the log used: ~6 tsums of every cancelled slot, which now
  goes to the chain. Held chains keep both reads; a released one logs no
  `coins` or `registered`.
- **Gaston's routes plan no hop over 1.6 tsum widths** (`hopReach`, was the
  play loop's 1.9). Over `gaston_121`-`128.mp4` hops of 1.6-1.9 widths were 7%
  of those drawn and 39% of the stalls, at 5-8 times the rate of the rest;
  replayed over 774 logged boards the cap costs 1.7 tsums of plan, mostly
  past what the slots draw.
- **Gaston's cancelled chains run to the end of their slot.** They were cut
  before the drag off a 26ms-a-hop estimate; hops take ~22ms, and on
  `gaston_129.mp4` every trimmed chain let go 120-170ms early, ~6 tsums. A
  cancelled chain now lets go at the hop that would pass its slot's end,
  timed off its own hops; the closing chain keeps the cut up front. One the
  whole route would be held for (no bubble left) is not cut: it ends the
  window anyway (`gaston_132.mp4` held two cut to 32 and 36 of 41 and 42).
- **Gaston reads bubbles better.** Over 108 bubbles marked by hand on
  `gaston_138`/`141.mp4` the reads found 65 and took 11 other circles for
  bubbles -- a Gaston or a Stitch at the rim once took a cancel's taps while
  the real bubble went untapped (`gaston_138.mp4`). Both Hough passes now run
  lower (`hardParam2` 24, `bandParam2` 14, `bandMaxRadius` 20) and every
  circle must look like a bubble inside: no dark hair showing through, not
  white (`bubbleDarkMax`, `bubbleWhiteMax`). The same frames: 85 found, 13
  others, several of those real bubbles the marking missed.
- **Gaston's first window of a round clears the other tsums.** It starts on
  an ordinary board, half of it other tsums packed at the bottom, and only
  what the window clears comes back Gaston. On `gaston_140.mp4` the bottom
  half never cleared, the closing chain found 20 Gastons and drew 16, and the
  charge never came; 4 of 25 first windows to then failed to charge. A
  window the play loop opened now follows each cancelled pass's Gaston chain
  with other-colour chains for up to `convertChainMs` (1.5s), past the pass's
  slot, while the refill still lands before the close (`convert`). The
  scan's colour groups found almost none on `gaston_141`/`142.mp4` (0 and one
  5-chain), so the time left goes to the paint read: a finger on the densest
  leftover paints its kind, and the chain is planned over those, up to
  `convertReads` (3) kinds a pass (`gastonPaintedLeftovers`).
  Its charge spams the whole `gaugeWaitMs`: the gauge starts empty there,
  and `gaston_145.mp4`'s first window stopped at 3.7s with it 0.3s from full.
- **Gaston's last cancel redraws a stall while its slot has room**
  (`lastRewindRoomMs`). A cancelled chain releases at a stall once 8 are
  linked; for the last cancel the time it frees only waits for the antlers,
  and `gaston_138`/`139.mp4` let five go at 13-18 with 0.2-0.9s unused.
  The first cancel does the same with 400ms of its own slot left
  (`firstRewindRoomMs`): 7 of 19 let go at 8-15 with 0.4-0.7s to spare.
- **Gaston's chains stuck at the head start over from the other end.** A
  tsum the game links off the route beside the head leaves the chain stuck
  at 1-3; walking back cannot undo it, and redrawing the same route stalled
  the same way -- 55 of 80 such stalls to `gaston_136.mp4` ended the drag at
  1, most of them the window's first cancel. The finger now comes up and
  goes down on the route's far end (`restartBelow`, `restartSkip`), judged
  on the coins where the count reads lower. The first check stays at the
  twelfth tsum (`checkMinSpan`): moved to the eighth, it read the first
  links' late coins as a stall and walked chains of 9-10 back.
- **Gaston's passes pass over a lookalike.** A game box can hold a second
  dark-haired tsum that clusters with Gaston by colour, and a finger on one
  paints only its own kind: `gaston_134.mp4`'s heads painted 6-17 of 23-30,
  the route ran over the lookalikes, the read then took the real Gastons for
  leftovers, and the whole round drew 3-17 first chains. A head that paints
  under `strayPaint` (12) and under half its cluster is lifted, and the next
  start is tried clear of everything it painted (`stray`).
- **Gaston's last cancel lets go 120ms later** (`closeSlackMs`). Over
  `gaston_130`-`133.mp4` the closing pass was through its refill gate a
  median 113ms before the antlers left and waited 162ms for them; that time
  now goes to the two cancelled chains, whose medians sat at 30 and 31.
- **Three native-image throw windows closed.** The host keeps every capture
  until `releaseImage`, so a native throwing between a capture and its guard
  leaked a frame for the rest of the run: `buildBoardGray` and `tiaraCapture`
  now release on a throw before the return, and `scanBoardQuick`'s overload
  tap moved inside its `try`. Nothing leaked on a normal path.

## [2.1b2]

### Summary

- The script no longer sits on the game's pause menu flipping the Gyro switch when a chore starts during a round; the chore waits for the round instead.
- Max round duration: once it stops playing a long round it now waits for the game over screen however long that takes, instead of picking the round back up after a few minutes.

### Fixed

- **A capped round is left alone until it ends.** Coasting gave up after three
  minutes and handed the task back, and the next pass found the board still up,
  restamped the clock and played on -- so a round the cap had stopped was played
  again in stretches for hours. The give-up is gone: a coast ends only on game
  over or a stop, and `play.roundCoasting` (`ranMs`, `coastedMs`) goes out once
  a minute so a long one is visibly alive. `play.roundCoastGaveUp` is retired.

- **The pause menu's Gyro toggle is no longer tapped once a second.**
  `Page.GamePause.back` sat on the Gyro switch (318,1078), and `PageRoutes`
  declared it an exit, so a `navigate` with any goal but the board -- the
  mailbox or heart chore starting while a round was up, which only stood aside
  for the pause menu -- pressed Pause and then toggled the gyro every pass until
  the stall guard restarted the game (`gyro_stuck.mp4`). The pause menu now
  declares no exit (its other buttons forfeit the round), `back` names To Home
  Screen, and every chore stands aside for a round in progress through
  `roundInProgress` (`src/pages.ts`), logged as `task.stoodAside`.

## [2.0]

### Summary

- Version bump from 1.0 to 2.0
- "Auto Unlock MyTsum Level" setting added: when the level-up screen after a round shows "Raise level cap!" on your MyTsum, the script buys that one raise from the Tsum list and plays on.
- "Hold bubbles last fever seconds" setting added: leaves bubbles alone while a fever is about to end, so they are there to pop into the first chains after it and start the next fever sooner.
- Bubbles are popped once tsums have refilled around them, so one a burst skill leaves is no longer spent on the empty space it left.
- Skip Ruby now works like Skip Medals: rubies are left in the mailbox and the mail under them is still taken, instead of the chore stopping at the first ruby.
- Skip Medals / Skip Ruby no longer open the last mail on a scrolled screen, which on a full medal box left the chore opening the same medal over and over.
- Box Buying no longer stalls on the "You got a Patch!" popup a purchase can come with: it is closed like the reveal card and the sweep goes on.
- Box Buying handles the store refusing a 10-Time purchase on a nearly empty box ("You can't use 10-Time Purchases"): the sweep ends there instead of retrying into it, and the new "Ten, then one until sold out" size carries on singly to empty the box. "Buy ten at a time" became the "Boxes per purchase" dropdown.
- Auto launch finds the Japan game on its own: whichever build is installed is the one started, so nothing has to be set for it. The stats CSV gains a `build` column.
- The selected tsum is named as the running game prints it: in English on the international game, in Japanese on the Japan game.
- The JP game's Magical Time offer is now recognised and cancelled like the EN one.
- Debug tab: a Detect MyTsum button reads which tsum the pre-round screen shows selected, without playing a round.
- Rounds turn over faster: the score tally's count-up is tapped through instead of waited out.
- Round stats: a medal count with a 0 in it is no longer left blank.

### Added

- **`SettingKey.AutoUnlockMyTsumLevel`** (Chores tab, Beta). `record.myTsumLevelCap`
  reads the level-up panel's first card off `LevelUpMyTsumCard` (`src/data.ts`):
  the card is found by scanning the gutter column for panel blue -- the stack
  is still bouncing into place on the frame the router first names, and a
  fixed row read the "Lv" text as the padlock -- and the padlock's white body
  read at its middle. `raiseMyTsumLevelCapIfPending` (`src/levelCap.ts`) runs
  from the play task's tail: to the collection, the greyed "MyTsum Set" button
  proves the panel shows the MyTsum, then the sweep's own raise
  (`raiseSelectedLevelCap`, split out of `raiseCardLevelCap`). A failed raise
  holds the next attempt off for 30 minutes. Live (`LiveWhen.Now`). Proven
  on 14 level-up and 3 collection frames through the bundle; not yet on a
  device -- `unlock.myTsum.*` is what to read.
- **`SettingKey.HoldBubblesLastFeverSec`.** A hold over every Bubble Strategy
  rather than a fourth entry: `bubbleTapBudget` answers 0 while
  `bubblesHeldForFever` (`src/board.ts`) holds, and the All ASAP blind sweep
  stands down too; the strategy resumes when `gFever` calls the fever over.
  Live (`LiveWhen.Now`), shared, a stats column, and a Run order chip.
  `bubble.held` logs each refused pop with the fever's remaining ms.
- **`Tsum.feverRemainingMs` (`src/fever.ts`), `FeverBar` (`src/data.ts`).**
  How long a fever has left, off a ~2.4ms crop of the bar's fill taken per
  pop, the way `checkSkillReadinessFast` reads the gauge -- twenty samples at
  y=1670, lit above a value of 150, each worth 500ms. Read at the moment it
  is asked rather than estimated from the watcher's last look, so a fever the
  game has paused under a skill animation reads as paused. Gated on
  `gFever.active`, because an ordinary full gauge is just as bright. Measured
  on the six corpus fever frames.
- **`Tsum.gameBuild` (`src/appLifecycle.ts`), `GameBuild` (`src/globals.d.ts`).**
  Which build this device plays: the one in front (`focusedGameBuild`, off the
  same `dumpsys window` line `isAppOn` reads, now shared as `focusedPackage`),
  else the one last seen in front, else the one installed (`installedGameBuilds`,
  one `pm path` per package, at most once a run). Both or neither installed
  answers global. `app.build` logs the installed-package read.
- **`BoxTenTimeRefused` (`src/data.ts`).** The "You can't use 10-Time
  Purchases" toast, `targeted` like `LevelCapRaised` because it is the
  `HeartSent` sprite -- a sweep over it answers `HeartSent` -- with one probe
  in the gap between its two lines of wording that refuses both twins.
  Authored on two frames cut from `no_more_10box.mp4`. `Tsum.awaitBoxDialog`
  (`src/boxes.ts`) watches for it beside the purchase confirmation after a
  10-Time press, taps it away, and `buyOneBox` reports `tenRefused`.
- **`BoxPurchaseSize` and `SettingKey.BuyBoxSize` (`src/shared.d.ts`).** One,
  Ten, or TenThenOne, replacing the `buyBoxTenTimes` switch; `loadSettings`
  carries a stored `true` over to Ten once. `buyBoxes` reads it into the
  `tenTimes` it already ran on, which the refusal clears under TenThenOne.
  `Log.Box.TenRefused` records the refusal; `Log.Box.End` reports
  `10-time refused` when it ended the sweep.
- **`BoxPatchPurchasedPage` (`src/data.ts`).** The "You got a Patch!" popup,
  a `patch` configuration of `BoxPurchasedPage`, so `clearBoxReveals` taps
  its Close. The reveal card's entries missed it on the two probes that read
  that card's lit backdrop, which is near-black here; the loop then tapped
  its blind advance point for the whole reveal budget. Authored on a frame
  cut from `premium_plus_badge.mp4`.
- **`MagicalTimeJp` (`src/data.ts`).** The JP build draws the dialog at the
  pre-2025 position with three footnote lines under the buttons; the pre-2025
  entry missed it on its Cancel probe, which reads the wider キャンセル glyphs.
  Probes on the flat button ends either side of the text, and a foot probe
  below where the EN panel ends so the two entries stay apart.

### Changed

- **Skip Ruby** (`receiveHeartsSkipRuby`) goes through the row walk Skip Medals
  built: `mailRowToOpen` reads every found row at each badge its switch turned
  on, opens the first row carrying none, and answers `MailAllSkipped` (was
  `MailAllMedals`) when the screenful is all skipped mail, which scrolls on. The
  fixed ruby probe and the idle-out it forced are gone from the loop.
  `gifts.receiveOne.skipRuby` marks each row stepped past;
  `gifts.receiveOne.medalsOnly` is `gifts.receiveOne.skippedOnly`.
- **The Bubble Strategy pops only bubbles worth popping.** `findGameBubbles`
  counts each bubble's `near` -- the scan's tsum circles within
  `GameBubbleConfig.blastReach` past its edge -- and `popGameBubbles`' default
  path takes only those at `minTsumsInBlast` or more, richest first
  (`ripeGameBubbles`, `src/board.ts`), leaving the rest for the next scan. A
  Burst activation is a blind tap that never arms `settleScansAfterSkill`, so
  the bubble it left was tapped in the hole it sat in. Bounded by
  `unripeHoldScans` (`bubbleUnripeScans`, counted per scan) so a misread cannot
  park one; a skill's explicit limit still takes every bubble. `bubble.unripe`
  logs a refused pop, and `bubble.found` / `bubble.popped` carry `near` / `held`.
- **`src/tsums.dat` is `v2`: a name column per build.** English and Japanese
  side by side, blank where that build's pack has no strip (84 Japanese-only,
  38 with neither). `myTsumLoadLibrary` refuses a v1 file; `selectedTsum` names
  the match by the build in front, falling back to the other column, then the
  id. `tsums.identified` / `tsums.detected` carry `build`.
- **`detectMyTsum` (`src/roundStats.ts`).** The Debug tab's Detect button,
  reached by name through `runScriptCallback` like `reportIssue`. Refuses a
  live run (the loop reads the same screen itself), else builds a throwaway
  `Tsum` on the page's settings for the geometry, sleeps
  `DetectMyTsumSettleMs` for the closed panel to leave the frame -- the host
  captures every window -- and answers the `MyTsumSelection` or a
  `DetectMyTsumRefusal` (`src/shared.d.ts`) as JSON. `tsums.detected` is its
  own event so a log reader cannot take a press for a round's read; the
  banner carries the name with score and margin.
- **`askDetectMyTsum` / `onMyTsumDetected` (`src/settings.ts`).** Closes the
  panel the way the Now buttons do, sends the form, and words the answer under
  the row (`tpl-detect`) in the page's language, so it is there when the
  panel is reopened.
- **`skillWaitOutEndingFever` reads its fill geometry off `FeverBar`** instead
  of its own 345/733 constants; the measured fill runs 350-705, so the
  "nearly over" mark moves by a few px.
- **`waitForScorePage` taps the tally through its count-up
  (`src/roundStats.ts`).** A tap skips the animation and the game draws the
  final figures with the button row at once; the tap is retried every
  `StatsSkipTapMs` while the row is missing, at the spot the overlay tap already
  uses (`StatsBlindTapSpot`, was `StatsUnknownTapSpot`), which is inert on the
  finished tally and on every panel that can drop over it. Only on a look that
  named the tally, so a panel in front is still cleared by its own handler
  first. `stats.tallySkipped` records the taps and how long the row took.

### Removed

- **`SettingKey.JpVersion`.** Its row had been commented out since the public
  release, so `startApp` always launched the international package and a
  Japan-only device never came up. Launch, the force-stops, `selectedTsum`, the
  stats CSV (`build` column, in place of `jpVersion`), the report manifest
  (`script.build`) and the corpus sidecar (`build`; `load.js` still reads
  `isJP` off old ones) all take `gameBuild()` instead. `Tsum`'s constructor
  loses its first argument.

### Fixed

- **A fever is recognised on the 2025 layout.** `FeverProbes`' two
  dimmed-chrome pixels sat under the gauge, and on MuMu that build ends the
  game in a black band there, so `isFeverTime` was false on every frame and
  `gFever` never went active on that device -- the new bubble hold could not
  engage, and the "No skill last fever seconds" hold-off, whose own backdrop
  probe at (340,310) lands on that layout's gem icon, had never fired either.
  Both now read the chrome beside the score capsule, where
  `LevelUpDimmedChrome` reads; the ring thresholds go to 100 for the same
  frames. Measured on three of the device's own trail frames, filed in the
  corpus as `mumu-360x640-fever*`.
- **`renderPage` now drops `reportPanel` with the other panels.** A language
  change re-renders `#tabPanels`, and the Report row's panel was the one still
  pointing at the detached copy.
- **A scrolled mail list no longer opens the row under the Claim All bar.**
  `MailList.scroll` lands the rows half a pitch out of phase, where the last
  row's Check button is whole but its badge is under the bar -- so the medal
  probe read the bar's cyan, the row went as a heart, and with the medal box
  full the pass tapped the same medal over and over (a JP recording).
  `mailRowToOpen` now leaves a row whose deepest probe falls past
  `MailList.buttonColumn.toY` for the next scroll (`gifts.receiveOne.rowUnderBar`).
  `toY` is 1340, the last list pixel: at 1345 the scan's last sample sat on
  the bar, so a button it cut never registered as clipped. Reproduced offline
  by shifting the medals corpus frame.
- **A medal count with a `0` in it reads.** The tally's medals row draws its
  glyphs 19px tall on the 540 emulator where the coin row's are 20, and at that
  height the `0` led `9` by 0.029 -- a thousandth under `StatsMinGlyphMargin`
  -- so 401, 380 and 400 all went to the CSV blank. `StatsDigits` recut with
  two of those tallies in the sample; the worst lead over the corpus is 0.036.

## [1.0]

### Summary

- Version bump from 0.13 to 1.0

### Changed

- **Log sentences shortened.** Every `message` is written to the log file
  verbatim and the `event` id already names what happened, so the English and
  zh-TW catalogues now carry short phrases; the explanations moved out of the
  log line.
