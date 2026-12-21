// ---------------------------------------------------------------------------
// Round stats
//
// One row per played round, appended to <device folder>/stats/stats_<YYYYMMDD>.csv
// -- one file per day, named for the day the round was played. A row carries
// when it was played, which build of the script played it, how long it ran, the
// final score, coin and medal totals off the score page, and the in-game coin
// counter as it stood when the round ended.
//
// The engine has no OCR, so the digits are read here. Each field is a fixed
// rectangle: crop it, mask it to the digit colour with inRange(), take one
// bounding box per glyph from findContours(), squash each glyph to a 10x14
// bitmap and compare it against the templates below. The game draws every
// number in the same typeface -- the big orange score and the white coin
// counters normalise to the same shapes -- so one template set covers all of
// them. A box the mask joined across two glyphs ("44" on the dimmed HUD) is
// cut back into them first (`statsSplitJoined`).
//
// **Which screen a field is read on is part of the measurement, not an
// implementation detail.** Both of the numbers this file gets wrong, it gets
// wrong by reading the right rectangle at the wrong moment:
//
//   base coins   the in-game counter, read off the TsumLevelUp panel. The board goes
//                on paying out for seconds after the round timer stops, so the
//                counter holds the round's figure only once that is over, and
//                the level-up panel is the first screen that is certainly after
//                it. It also dims the HUD behind it, which is why that region
//                carries its own colour cutoffs.
//   score,       all read off the ScorePage, and only once its button row is
//   final coins  up: the page arrives counting the numbers up from zero and
//   medals       holds the row back until it has finished.
//
// **Medals move two of those.** A game carrying medals draws a medal counter to
// the left of the in-game coin counter, and a medals row between the exp and
// coin rows of the tally -- so both coin figures sit somewhere the rectangles
// aimed at them used to be background. The two screens are told apart
// differently, because what is cheap on each differs:
//
//   the HUD      one rectangle spans the whole counter row and the reader
//                returns its fields (`readStatsNumbers`). One field is coins
//                alone; two are medals then coins. Nothing has to be recognised,
//                which matters on a panel still fading in.
//   the tally    `ScorePageMedalRow` is scored on the frame that already had to
//                be taken to see the button row, so the layout costs no capture
//                and the three rows stay separate rectangles.
//
// A tally with no medals row is the game saying none were earned, so `medals` is
// 0 there rather than blank.
//
// A glyph that matches nothing well enough fails the whole field, which is
// written as an empty cell. Guessing would be worse than a gap: the numbers are
// the only reason the file exists. Note that the floating window is composited
// into getScreenshot(), so a log panel expanded over the top of the screen sits
// on the in-game coin counter and that field will come back empty.
// ---------------------------------------------------------------------------

const StatsGlyphW = 10;
const StatsGlyphH = 14;

/**
 * The glyph sample grid, row-major, built once at load.
 *
 * Every glyph is read at exactly this size, so the coordinates never vary --
 * which is what makes one batched `getImageColors` possible here. Reading them
 * one pixel at a time cost 140 engine crossings per glyph, so around a thousand
 * for a seven-digit score, and every field is read at least twice
 * (`readSettledStatsNumbers`).
 */
const StatsGlyphPoints: Point[] = (function() {
  const pts: Point[] = [];
  for (let y = 0; y < StatsGlyphH; y++) {
    for (let x = 0; x < StatsGlyphW; x++) {
      pts.push({x: x, y: y});
    }
  }
  return pts;
})();

// Digit shapes, normalised to StatsGlyphW x StatsGlyphH. What `pages:stats
// --digits` prints: the per-pixel majority of every glyph the corpus labels --
// 616 of them, across the three sizes the game draws a number at (the orange
// score ~50px, the tally rows ~20px, the dimmed level-up counter ~17px), on
// 540 emulators (RGB565 MuMu-style ones included), a 1080 phone and the
// collection panel -- then the few pixels its samples split on, flipped
// wherever that lifts a glyph over the floors. Every one of them clears both
// (worst score 0.779, worst lead 0.036). Recut the same way from fresh frames
// if the game ever changes its typeface.
//
// Cut from tally-size glyphs as much as score-size ones, because that is where
// a template goes wrong: a stroke is two pixels of this grid there rather than
// three, and twice a bolder template cost a whole field. The old '5' had a
// three-row top bar where the game draws one, so on the coin row it read as
// '6'. The old '9' closed its loop with two full-width rows where the game
// draws a thin loop and a hooked tail, so at 20px it was 0.021 from '0' --
// under `StatsMinGlyphMargin` -- and every coin figure with a 9 in it was
// written blank. The tally's bonus and high-score rows are in the sample for
// the same reason: they are the only place the corpus draws a small '6' or
// '8', and the 1080 phone's halved '8' had read as '3' without them.
//
// The medals row is its own size. On the 540 emulator its glyphs come out 19px
// tall where the coin row's are 20 -- the row sits half a pixel off, so the
// antialiased top and bottom land at 214, just under the white floor -- and a
// '0' cut that way has a thinner lower-left stroke than the coin row's. With
// no such '0' in the sample it led '9' by 0.029, one thousandth under the
// floor, and every tally with a '0' in its medal count was written blank. Two
// of those tallies are in the sample now, and the '9' lost the two pixels of
// its lower loop that a '0' cut short shared with it.
const StatsDigits: {[digit: string]: string[]} = {
  '0': ['...####...',
        '..######..',
        '.##....##.',
        '.##....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '.##....##.',
        '.##....##.',
        '.####.##..',
        '...####...'],
  // Second '0': the dimmed counter on RGB565 emulators draws it with
  // two-pixel strokes leaning right (every 10,xxx, Daisy's 1,038), which led
  // '6' by 0.021 under the shape above. Cut from the 22 samples closest to it;
  // the one-sample cut 6.0b9 shipped sat on the same counter's thin '9'.
  '0b': ['...####...',
        '.###..###.',
        '.##....##.',
        '.##....##.',
        '##......##',
        '##......##',
        '##......##',
        '##......##',
        '##......##',
        '##.....###',
        '.##....##.',
        '.##....##.',
        '..##..##..',
        '...####...'],
  '1': ['.....#####',
        '..########',
        '##########',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '.....#####',
        '......####'],
  '2': ['...#####..',
        '.###..###.',
        '.##....###',
        '.##....###',
        '.#.....###',
        '.......###',
        '......###.',
        '.....####.',
        '...####...',
        '..####....',
        '.###......',
        '.##.......',
        '####......',
        '##########'],
  '3': ['..######..',
        '.###..###.',
        '.##....##.',
        '.#.....##.',
        '.......##.',
        '......##..',
        '...####...',
        '......###.',
        '.......##.',
        '.......###',
        '##.....###',
        '##.....##.',
        '.###..###.',
        '..#####...'],
  '4': ['......##..',
        '.....###..',
        '....####..',
        '....####..',
        '...##.##..',
        '...#..##..',
        '..#...##..',
        '.##...##..',
        '.#....##..',
        '##....##..',
        '##########',
        '.#########',
        '......##..',
        '......##..'],
  '5': ['.########.',
        '.########.',
        '.##.......',
        '.##.......',
        '###.###...',
        '#########.',
        '###...###.',
        '.#.....###',
        '.......###',
        '.......###',
        '##.....###',
        '##.....##.',
        '.###..###.',
        '...####...'],
  '6': ['...#####..',
        '..##...##.',
        '.##.....#.',
        '.##.......',
        '###.......',
        '########..',
        '###....##.',
        '###....###',
        '###....###',
        '###....###',
        '.##....###',
        '.##....##.',
        '.###...##.',
        '...####...'],
  // Second '6': the dimmed level-up counter at 17px draws a filled lower loop,
  // which scored 0.02 above '8' under the shape above and failed the margin.
  // Cut from the 22 samples closest to it.
  '6b': ['.....#....',
        '..#######.',
        '.###...##.',
        '###.....#.',
        '###.......',
        '########..',
        '####..###.',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '.##....###',
        '.########.',
        '...####...'],
  '7': ['##########',
        '##########',
        '.......###',
        '.......##.',
        '......###.',
        '......##..',
        '.....###..',
        '.....##...',
        '....###...',
        '...###....',
        '...###....',
        '..###.....',
        '..###.....',
        '..##......'],
  '8': ['...####...',
        '.###..###.',
        '.##...###.',
        '.##....##.',
        '.##....##.',
        '.###..###.',
        '..######..',
        '.###..###.',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '.###..###.',
        '...#####..'],
  '9': ['..######..',
        '.###..###.',
        '.##....##.',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '.###..####',
        '..####.###',
        '.......###',
        '.......###',
        '.##....##.',
        '.###.###..',
        '...####...']
};

// Width over height of each digit as the game draws it. Squashing every glyph
// into the same box throws those proportions away, and '1' is the one digit
// they identify on their own -- it is half the width of everything else.
const StatsDigitAspect: {[digit: string]: number} = {
  '0': 0.79, '1': 0.50, '2': 0.73, '3': 0.77, '4': 0.80,
  '5': 0.74, '6': 0.77, '7': 0.75, '8': 0.76, '9': 0.75,
  '/': 0.36
};

// The slash in "5/10" and "2026/05" (the collection screen), matched only in a
// region marked `slash`, where it ends one number and starts the next. Cut from
// the level row and the card dates; against every digit it scores under 0.56.
const StatsSlash: string[] = [
  '.......###',
  '......####',
  '......###.',
  '.....####.',
  '.....###..',
  '....####..',
  '....###...',
  '...###....',
  '...###....',
  '..###.....',
  '.###......',
  '.###......',
  '###.......',
  '##........'
];
const StatsSlashDigits: {[digit: string]: string[]} = Object.assign({'/': StatsSlash}, StatsDigits);

// Capture rectangles in logical 1080x1920 coordinates, each with the colour
// range (r/g/b low, then high) that separates its digits from the background.
// Every rectangle is padded well past the widest number its field can hold, and
// the padding only ever covers background: the gold coin icon beside every coin
// value is nowhere near any cutoff -- its blue channel is single digits -- and
// nothing else on those rows is either.
//
// Each region is only ever read on the page named beside it, which is what lets
// the coin fields carry different cutoffs for what is the same white counter
// drawn on two screens.
//
// **The white floors are just under white, not mid-grey.** The counters are
// drawn pure white with an antialiased skirt, and on a 1080 capture the crop is
// halved on its way out of getScreenshotModify, which averages that skirt thin.
// A 540-wide device gets no such shrink, and at a 150 floor the skirt of one
// digit reaches the next: '5' and '4' of "3,954" came back as a single contour
// and the field read empty. Everything from 215 to 225 reads both corpus
// tallies -- the 1080 one and the 540 one -- so 220 sits in the middle of the
// band rather than on an edge of it. The orange score has the same story at a
// lower absolute level.
const StatsRegions: {
  score: StatsRegion;
  finalCoins: StatsRegion;
  finalMedals: StatsRegion;
  finalCoinsMedals: StatsRegion;
  baseCounters: StatsRegion;
  liveCounters: StatsRegion;
} = {
  // ScorePage: the big orange total. One rectangle for both tally layouts --
  // the medals row is below it and the block grows downwards from here.
  score: {
    name: 'score',
    x: 60, y: 604, w: 960, h: 162,
    lo: [200, 140, 0], hi: [255, 255, 150]
  },
  // ScorePage, no medals row: the round's coins, in the row under the star.
  finalCoins: {
    name: 'final coins',
    x: 400, y: 1046, w: 376, h: 80,
    lo: [220, 220, 220], hi: [255, 255, 255]
  },
  // ScorePage, medals row present: the medal count, between the exp and coin
  // rows. Starts at x 400 because the crystal icon at 334-380 is white enough to
  // mask in; the count is right-aligned at 710 and its digits are pitched 34
  // apart, so the rectangle holds nine of them and the icon is never the limit.
  finalMedals: {
    name: 'final medals',
    x: 400, y: 980, w: 376, h: 90,
    lo: [220, 220, 220], hi: [255, 255, 255]
  },
  // ScorePage, medals row present: the same coin figure as `finalCoins`, in the
  // row the medals pushed it down to.
  finalCoinsMedals: {
    name: 'final coins (medals)',
    x: 400, y: 1072, w: 376, h: 88,
    lo: [220, 220, 220], hi: [255, 255, 255]
  },
  // TsumLevelUp: the in-game counter row, seen through the dimming that screen
  // lays over the board -- so the digits are not white here. Their cores read
  // 72-79 on the level-up frames in the corpus against a background packed
  // into 0-15, and the same counter under the Magical Time offer and the pause
  // menu, which dim harder, reads 48-55. A floor of 40 sits below every one of
  // those and above every background, so it is a cutoff for "the counter with
  // a panel over it" rather than one tuned to a single screenshot.
  //
  // The undimmed counter does not read through this at all -- too much of the
  // live HUD clears a floor that low -- and that is the safe direction: an
  // unreadable field is left empty, where a wrong one would be recorded. (The
  // `themedLo` retry below can read it, and reads it right.)
  //
  // The whole row rather than the coin figure alone, because a game carrying
  // medals draws a second counter to the left of it and pushes the coins ~130px
  // right. `readStatsNumbers` splits what it finds and coins are the last field
  // either way. The left edge clears the medal icon (302-354) and the right one
  // the Pause button (from 818).
  //
  // That left edge is the one real limit here. The medal count is right-aligned
  // at 500 and pitched 30 apart, so four digits reach x 384 and clear it, while
  // five would start under the icon and be cut by the edge. A clipped glyph
  // fails, and it fails the *row*, so a five-digit medal count would cost
  // `base_coins` as well. Medal awards seen so far are in the hundreds.
  //
  // `themedLo` is for the Change tsums, which draw the HUD in their own colours
  // (Magic Wand Daisy's: a pastel pink band round a purple pill). Dimmed, that
  // band reads ~(73,58,73) and clears 40, so it masks as one blob round the
  // pill and hides the digits. The digits are still neutral grey (~75), and
  // a pastel has one channel below that, so a higher floor keeps the digits
  // and drops the band. Only tried when 40 reads nothing.
  //
  // 67 because MuMu captures RGB565: there the digits read (74,77,74) and
  // Daisy's band (74,65,74), so the floor has to clear 65 and stay under 74;
  // 66-69 read her MuMu frames, best from 67. Minnie's band, (73,63,63)
  // lossless, is the palest so far. Frames cut from screen recordings blur
  // the digits and read only up to 65-66, so they do not set this.
  //
  // Some themes draw art the digits' own grey (Hero Style Stitch's flowers)
  // that runs off this crop and fails both floors as a clipped glyph; the
  // last retries read past it (`statsReadFields`' `pastArt`).
  //
  // `bandLo` is for a band no floor can split from the digits. Magic Wand
  // Clarice's mint band is low in red, and RGB565 steps red by ~8: the band
  // reads (57|66,73,74) and the digits' edges (66,69,66), so 67 also cuts the
  // digits ('9' falls in two). Under the band's darkest, 57, the whole band
  // masks as one blob that runs off the crop and past-art drops it, while the
  // pill's dark inside keeps the digits apart; its rim (40-49) joins them at
  // 49 and below. 50-56 read all 8 of her frames alike; 54 is mid-window.
  baseCounters: {
    name: 'base counters',
    x: 368, y: 286, w: 432, h: 78,
    lo: [40, 40, 40], hi: [255, 255, 255],
    themedLo: [67, 67, 67],
    bandLo: [54, 54, 54]
  },
  // GamePlaying: the same counter row undimmed, read mid-round by the Coin
  // Target setting (src/coinTarget.ts). Pure white digits on the dark pill, so
  // the tally's white floor; read right on every in-round 540 corpus frame,
  // fever and themed HUDs included. The 360x640 MuMu frames read nothing,
  // which the setting treats as unreadable.
  liveCounters: {
    name: 'live counters',
    x: 368, y: 286, w: 432, h: 78,
    lo: [220, 220, 220], hi: [255, 255, 255]
  }
};

// Fraction of the tallest glyph below which a shape is a thousands separator
// rather than a digit. Commas measure ~0.41 of a digit in every size the game
// uses, so the gap either side of this is wide.
const StatsSeparatorHeight = 0.62;

// A horizontal gap this many glyph-heights wide starts a new number.
//
// What separates "1,015" from "154  2,075" without knowing which screen is
// being read. Measured in glyph heights so it holds at any capture size: on the
// level-up HUD the two counters are 2.6 heights apart, while the widest gap
// inside a number -- the one straddling a thousands separator, which is dropped
// before this is measured -- is 0.5, and on the big orange score it is 0.42.
const StatsFieldGapHeights = 1.2;

// Read past HUD art (`statsReadFields`' `pastArt`), the number needs this many
// glyph heights of unlit columns either side. Digits sit 0.1-0.3 apart, so art
// that swallowed one is closer; Stitch's flowers are 1+ clear of his counter.
const StatsArtClearHeights = 0.5;

// The narrowest and widest a digit is, in glyph heights: '1' measures 0.39-0.47
// and '4' up to 0.84 on every frame in the corpus. A contour wider than the
// tallest glyph in its row is two glyphs the mask joined, and the cut between
// them (`statsSplitJoined`) has to leave a digit's width either side.
const StatsDigitMinWidth = 0.33;
const StatsDigitMaxWidth = 0.9;

// A glyph has to match its best template this well, and beat the runner-up by
// this much, for the field to be accepted. The worst genuine digit over the
// 275 glyphs the templates were cut from scores 0.800 with a 0.043 lead.
const StatsMinGlyphScore = 0.72;
const StatsMinGlyphMargin = 0.03;

// More glyphs than this means the crop is showing something other than the
// number it was aimed at.
const StatsMaxDigits = 12;

// One window, spent on one thing at a time: how long the tally gets to arrive,
// then how long the count-up it arrives running gets to finish, then how long a
// number gets to come back the same twice. All three give up rather than block
// the task controller behind a screen that is never going to show what they are
// after; the round is still recorded, just with the fields that could not be
// read left empty.
const StatsScorePageWaitMs = 15 * 1000;
const StatsSettleMs = 8 * 1000;

// A field that has not produced a single reading is given up on after this
// many looks, well before the settle window runs out. A sparkle crosses a
// rectangle rather than camping on it, so this many misses with not one
// readable frame in between means the rectangle itself is wrong -- the other
// layout's row, or something parked over the tally -- and the rest of the
// window would only prove that again, at half a second a look.
const StatsSettleMissLimit = 6;

// The whole wait, however often the window above is renewed. The renewals are
// what stop a long post-round sequence from being read as a late tally, and this
// is what stops them running for ever -- a dismiss tap that never lands, or a
// panel the game leaves up.
const StatsScorePageMaxWaitMs = 60 * 1000;
// The same cap once a bingo card has shown: it takes a tap for every cleared
// mission and a Close for every line.
const StatsBingoMaxWaitMs = 3 * 60 * 1000;

// Where the post-round blind taps land, and how often for each of the two
// things tapped: the tally while it is still counting up (`dismiss.tallyCountUp`,
// pageHandlers.ts -- on every look at the tally, stats or not), and a screen
// `waitForScorePage` cannot name once the tally has been seen. One spot for
// both, so a re-measurement cannot leave them on different pixels. It has to be
// inert on everything that can be in front of it then: on the tally it is the
// panel's number rows, on the event page the map art, on the new-record,
// rank-up and Magical Time panels their body, and all of them keep their
// buttons well below it. On what it is aimed at -- a tally mid-count, an
// event's result overlay, its card reveal -- any tap counts.
//
// The skip is retried on the next look: the game draws the final figures on
// the tap itself, so that look says whether it landed, and one that went out
// while the panel was still fading in is simply lost. Short, because the whole
// count-up is only ~1.25s on the device -- at 1000ms the retry came after it
// had already finished, which is what happened whenever the first look caught
// the fade (stats off, straight off the level-up panel). The overlay interval
// is longer because it has to leave an exit animation time to finish before the
// next look.
const StatsBlindTapSpot = {x: 540, y: 1000};
const StatsSkipTapMs = 400;
const StatsUnknownTapMs = 1500;

// The unknown screen is given up on once this many overlay taps in a row left
// it as it was (`ScreenSettle`'s grid, read before each tap). The overlays this
// tapping is for move on a tap or animate (the token walk); a page that wants
// more than a tap -- an event page that needs a drag -- otherwise used up all of
// `StatsScorePageMaxWaitMs` before anyone was asked. Five taps is ~9s, about
// when `directUnknownPage` would ask anyway, so waiting less gains nothing.
const StatsStuckTaps = 5;

// How many failed reads of the coin counter it takes, with none having
// succeeded, before the level-up screen is kept for diagnosis. The screen is
// polled every few hundred milliseconds and its first frames can still be
// fading in, so a shot taken on the first miss would mostly catch a half-drawn
// panel; by the fourth the counter is up and genuinely unreadable.
const StatsBaseCoinShotAfter = 4;

// The screens between a finished round and its tally. While one of these is up
// the score page is not late, it is not yet due, so `waitForScorePage` gives
// itself a fresh window on each.
//
// Two sorts, and the difference does not matter to the wait. `MagicalTime`,
// `HighScore` and `AccountLevelUp` stand *in front of* the tally and are cleared
// by a dismiss handler; `TsumLevelUp` comes *before* it, closes itself, and is
// where `record.baseCoins` reads the coin counter. What they share is that the
// game decides when the tally arrives, and the seconds they are up are not
// seconds it was late by.
//
// `TsumLevelUp` is the one this list was missing, and it is the expensive one:
// it is up for seconds, and the payout it waits on is in front of it. Since the
// play loop stopped going quiet for a round's closing seconds
// (`GamePlayingLastSeconds`, src/data.ts) those seconds are played like any
// other, so there are more chains still paying out when the timer stops and a
// bigger score to count up afterwards -- which is how a round that ended
// perfectly normally started spending the whole window before the tally had been
// drawn, and writing itself with no score.
// The list itself is `preTallyPages()` (pages.ts): every page declaring
// `PageRole.PreTally`, which the event card's screens do too -- the event page
// the result overlay's tap lands on, whose Close restores the tally, and the
// card reveal and gift dialog the event puts up at its milestones. The overlay
// itself is not a page; it is what the blind tap in `waitForScorePage` is for.

// Cap on debug screenshots per run of the script. A round whose numbers cannot
// be read tends to be followed by more of the same, and a full-screen PNG is a
// megabyte or two.
const StatsMaxDebugShots = 30;

/** First column of every row, and the only one a deduplicating reader needs. */
const StatsIdColumn = 'id';

// 'id' is the row's dedupe key, unique across every device and player; see
// "Row identity" below. 'datetime' is UTC, like every timestamp the script
// writes. 'script_version' is the build that played the round -- without it a
// change in the numbers cannot be told apart from a change in the script that
// produced them, and the app's envelope names the app's version but not this
// one. 'tsum' is the short name of the tsum that played the round, read off
// the pre-round screen by identifyMyTsum(). Empty when nothing in the library
// matched it well enough. 'build' is which game played it, a `GameBuild` --
// the two are separate apps with their own events and economies, so their
// rounds compare only with each other. 'medals' is the round's medal award off
// the tally, and 0 -- not empty -- on a tally with no medals row, because that
// is the game saying none were earned rather than a figure that could not be
// read.
const StatsBaseColumns = [StatsIdColumn, 'datetime', 'script_version', 'skill_type', 'tsum', 'build', 'duration_seconds', 'score', 'base_coins', 'final_coins', 'medals'];

// One file per UTC day in stats/, named for the day the round was played:
// stats_20260825.csv. The engine cannot append, so writing a row rewrites the
// whole file -- a day bounds how big that gets, where one file collecting
// months did not.
function statsFileName(date: Date): string {
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  return 'stats_' + date.getUTCFullYear() + (month < 10 ? '0' : '') + month
    + (day < 10 ? '0' : '') + day + '.csv';
}

// The gameplay settings each round was played under, one column each, so a run
// can be sliced by what it was set to. One column per setting rather than a
// packed "key=value;key=value" cell: the point of the file is to be grouped and
// charted, and a packed cell has to be taken apart before any of that can start.
//
// Named exactly as the settings UI names them, so a column maps straight back to
// the control that set it. Values are written as the settings object holds them
// -- `true`/`false` for switches, the number for the rest -- including the ones
// that were off, because "coins with +Coin off" is half of every comparison
// anyone would want to make.
//
// Read off the copy `beginRoundStats` took when the round started, never off
// the live object -- the Quick Bar changes settings mid-run, and a row has to
// say what its own round was played under. See `statsSettingsSnapshot`.
//
// Typed as keys of `Settings` so renaming a setting fails the build here rather
// than quietly writing a column of blanks.
//
// Deliberately absent: `autoPlayGame`, `clickAssist` and `trackRoundStats`,
// because a row only exists when the first is on, the second is off and the
// third is on, so all three would be the same in every row; `skillType`, which
// is already the second column; and the heart, mailbox and
// app-restart chores, which do not touch what happens inside a round.
const StatsSettingColumns: (keyof Settings)[] = [
  SettingKey.BubbleStrategy,
  SettingKey.UseFan,
  SettingKey.MaxChainsPerScan,
  SettingKey.MaxChain,
  SettingKey.LinkReachPercent,
  SettingKey.PrioritizeMyTsum,
  SettingKey.BonusScore,
  SettingKey.BonusCoin,
  SettingKey.BonusExp,
  SettingKey.BonusTime,
  SettingKey.BonusBubble,
  SettingKey.Bonus5to4,
  SettingKey.BonusCombo,
  SettingKey.SkillLevel,
  SettingKey.SkillWaitingTime,
  SettingKey.SkillAutoTap,
  SettingKey.LorcanaCard,
  SettingKey.NoSkillLastFeverSec,
  SettingKey.HoldBubblesLastFeverSec,
  SettingKey.SkillSettleMs,
  SettingKey.SkillReactivationTenths
];

/**
 * The same settings, as `round.start` and `round.end` carry them -- so an event
 * and the CSV row for the same round describe it the same way, off the same
 * list. A consumer that groups rounds by what they were played under no longer
 * has to wait for the file.
 *
 * `Partial` because a snapshot may be missing a key the build knows about; the
 * columns above have the same gap and write it as an empty cell.
 */
type RoundSettings = Partial<Settings>;

/**
 * The snapshot reduced to those settings, with the values left as they are.
 *
 * Not `statsSettingValue`: a CSV cell has to be a string, and a JSON payload
 * does not -- so a switch goes out as `true`, not `"T"`, and a number stays a
 * number a consumer can compare.
 */
function statsSettingsPayload(settings: Settings | undefined): RoundSettings | undefined {
  if (!settings) {
    return undefined;
  }
  const from = settings as unknown as {[key: string]: unknown};
  const out: {[key: string]: unknown} = {};
  for (let i = 0; i < StatsSettingColumns.length; i++) {
    out[StatsSettingColumns[i]] = from[StatsSettingColumns[i]];
  }
  return out as RoundSettings;
}

/** One CSV row, keyed by column name; a column with no value is written empty. */
type StatsRow = {[column: string]: string | number | undefined};

/**
 * The engine returns a raw 0 when it could not produce an image; the nominal
 * NativeImage type cannot express that, so the check goes through here.
 */
function statsImageOk(img: NativeImage): boolean {
  return !!(img as unknown as number);
}

/**
 * Shrinks a glyph to the template grid and reads it back as row strings.
 * resizeImage is INTER_LINEAR, which samples rather than averages and so drops
 * whole strokes when it shrinks by much more than half in one go -- hence the
 * halving loop instead of one jump to the final size.
 */
function statsGlyphBitmap(mask: NativeImage, box: ContourBox): string[] | null {
  let cur = cropImage(mask, box.x, box.y, box.width, box.height);
  if (!statsImageOk(cur)) {
    return null;
  }
  try {
    while (true) {
      const size = getImageSize(cur);
      if (size.width <= StatsGlyphW * 2 && size.height <= StatsGlyphH * 2) {
        break;
      }
      const nw = Math.max(StatsGlyphW, Math.ceil(size.width / 2));
      const nh = Math.max(StatsGlyphH, Math.ceil(size.height / 2));
      if (nw === size.width && nh === size.height) {
        break;
      }
      const half = resizeImage(cur, nw, nh);
      if (!statsImageOk(half)) {
        return null;
      }
      releaseImage(cur);
      cur = half;
    }
    const small = resizeImage(cur, StatsGlyphW, StatsGlyphH);
    if (!statsImageOk(small)) {
      return null;
    }
    releaseImage(cur);
    cur = small;
    const samples = getImageColors(cur, StatsGlyphPoints);
    const rows: string[] = [];
    for (let y = 0; y < StatsGlyphH; y++) {
      let row = '';
      for (let x = 0; x < StatsGlyphW; x++) {
        row += samples[y * StatsGlyphW + x].r >= 110 ? '#' : '.';
      }
      rows.push(row);
    }
    return rows;
  } finally {
    releaseImage(cur);
  }
}

/** Whether any pixel in the crop's columns x0..x1-1, rows y0..y1-1 is in the region's range. */
function statsInked(img: NativeImage, region: StatsRegion, x0: number, x1: number, y0: number, y1: number): boolean {
  const size = getImageSize(img);
  const points: Point[] = [];
  for (let y = Math.max(0, y0); y < Math.min(size.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(size.width, x1); x++) {
      points.push({x: x, y: y});
    }
  }
  if (points.length === 0) {
    return false;
  }
  const pixels = getImageColors(img, points);
  for (let i = 0; i < pixels.length; i++) {
    const p = pixels[i];
    if (p.r >= region.lo[0] && p.g >= region.lo[1] && p.b >= region.lo[2]
        && p.r <= region.hi[0] && p.g <= region.hi[1] && p.b <= region.hi[2]) {
      return true;
    }
  }
  return false;
}

/**
 * Cuts a contour the mask joined across two glyphs back into them, or returns
 * it alone.
 *
 * '4' is the digit that joins. Its bar reaches the edge of its own box, so two
 * of them stand bar to bar with only the kerning between, and on the level-up
 * panel -- read at a floor of 40, because the HUD is dimmed to 72-79 there --
 * the antialiased skirt between "44" reads 40-49 and links them into one
 * 30-wide contour. That matches nothing, so every counter ending in 44 was
 * written empty.
 *
 * No digit is wider than 0.84 of its height, so a box wider than the row's
 * tallest glyph holds more than one. The cut goes at the column with the least
 * light above the region's floor, read off the crop rather than the mask: a
 * join is skirt sitting on the floor, where the thinnest column a real glyph
 * has -- the middle of a '0', two pixels -- is core, and counting mask pixels
 * would make those a tie. Only columns leaving a digit's width either side are
 * candidates; with none the box is left whole and fails as it always did,
 * rather than reading wrong. Each half is re-bounded to its own pixels, so it
 * is the box `findContours` would have returned without the join, and the
 * remainder is cut again if it is still too wide.
 */
function statsSplitJoined(img: NativeImage, region: StatsRegion, box: ContourBox, tallest: number): ContourBox[] {
  if (box.width <= tallest) {
    return [box];
  }
  const minW = Math.ceil(tallest * StatsDigitMinWidth);
  const first = minW;
  const last = Math.min(Math.floor(tallest * StatsDigitMaxWidth), box.width - 1 - minW);
  if (first > last) {
    return [box];
  }
  const points: Point[] = [];
  for (let y = 0; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) {
      points.push({x: box.x + x, y: box.y + y});
    }
  }
  const pixels = getImageColors(img, points);
  // Per column: how far above the floor its in-range pixels sit, and whether
  // any pixel is in range at all (the mask, re-derived so no second read).
  const light: number[] = [];
  const inked: boolean[][] = [];
  for (let x = 0; x < box.width; x++) {
    light.push(0);
  }
  for (let y = 0; y < box.height; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < box.width; x++) {
      const p = pixels[y * box.width + x];
      const above = Math.min(p.r - region.lo[0], p.g - region.lo[1], p.b - region.lo[2]);
      const on = above >= 0 && p.r <= region.hi[0] && p.g <= region.hi[1] && p.b <= region.hi[2];
      row.push(on);
      if (on) {
        light[x] += above;
      }
    }
    inked.push(row);
  }
  let cut = first;
  for (let x = first + 1; x <= last; x++) {
    if (light[x] < light[cut]) {
      cut = x;
    }
  }
  // The join can be two columns wide; drop the whole run at the minimum.
  let cutEnd = cut;
  while (cutEnd < last && light[cutEnd + 1] === light[cut]) {
    cutEnd++;
  }
  const bound = function(x0: number, x1: number): ContourBox | null {
    let minX = box.width, maxX = -1, minY = box.height, maxY = -1, area = 0;
    for (let y = 0; y < box.height; y++) {
      for (let x = x0; x < x1; x++) {
        if (!inked[y][x]) {
          continue;
        }
        area++;
        if (x < minX) { minX = x; }
        if (x > maxX) { maxX = x; }
        if (y < minY) { minY = y; }
        if (y > maxY) { maxY = y; }
      }
    }
    return maxX < 0 ? null
      : {x: box.x + minX, y: box.y + minY, width: maxX - minX + 1, height: maxY - minY + 1, area: area};
  };
  const left = bound(0, cut);
  const right = bound(cutEnd + 1, box.width);
  logDebug(Log.Stats.JoinedGlyphsCut, {
    region: region.name,
    x: box.x,
    width: box.width,
    tallest: tallest,
    cutAt: cut,
    cutWidth: cutEnd - cut + 1,
    light: light[cut],
  });
  const parts: ContourBox[] = [];
  if (left !== null) {
    parts.push(left);
  }
  if (right !== null) {
    const rest = statsSplitJoined(img, region, right, tallest);
    for (let i = 0; i < rest.length; i++) {
      parts.push(rest[i]);
    }
  }
  return parts;
}

/**
 * Best-matching digit for one normalised glyph, with how clear the win was.
 * `slash` adds '/' to the candidates.
 */
function statsMatchGlyph(rows: string[], aspect: number, slash?: boolean): {digit: string; score: number; margin: number} {
  const templates = slash === true ? StatsSlashDigits : StatsDigits;
  let best = -1;
  let second = -1;
  let digit = '';
  for (const key in templates) {
    const template = templates[key];
    // A key like '6b' is a second shape for digit '6'.
    const d = key.charAt(0);
    let same = 0;
    for (let y = 0; y < StatsGlyphH; y++) {
      const got = rows[y];
      const want = template[y];
      for (let x = 0; x < StatsGlyphW; x++) {
        if (got.charAt(x) === want.charAt(x)) {
          same++;
        }
      }
    }
    let score = same / (StatsGlyphW * StatsGlyphH);
    // Only penalise proportions that are clearly wrong: the digits other
    // than '1' sit within 0.07 of each other, which is inside the noise of
    // where the mask cuts an antialiased edge.
    const off = Math.abs(aspect - StatsDigitAspect[d]);
    if (off > 0.12) {
      score -= 0.35 * off;
    }
    if (d === digit) {
      // Shapes of the same digit do not compete: the margin is to another digit.
      best = Math.max(best, score);
    } else if (score > best) {
      second = best;
      best = score;
      digit = d;
    } else if (score > second) {
      second = score;
    }
  }
  return {digit: digit, score: best, margin: best - second};
}

/**
 * Reads the number in one region, or null if any part of it is unclear.
 *
 * A region is expected to hold exactly one number: two of them is a rectangle
 * pointed at the wrong thing, and concatenating their digits would record a
 * figure no screen ever showed. `readStatsNumbers` is the caller for a region
 * that may legitimately hold more.
 */
Tsum.prototype.readStatsNumber = function(region) {
  const fields = this.readStatsNumbers(region);
  return fields !== null && fields.length === 1 ? fields[0] : null;
};

/**
 * Reads every number in one region, left to right, or null if any part of it is
 * unclear.
 *
 * Glyphs are grouped into numbers by the gaps between them
 * (`StatsFieldGapHeights`), which is what lets one rectangle cover a row whose
 * contents change shape: the level-up HUD draws coins alone, or medals and then
 * coins, and this answers `[coins]` or `[medals, coins]` without being told
 * which. An empty region is null rather than `[]` -- "nothing there" and "there
 * but unreadable" are both a gap in the CSV, and no caller wants to tell them
 * apart.
 */
Tsum.prototype.readStatsNumbers = function(region) {
  const origin = this.toRealXY(region.x, region.y);
  const w = Math.floor(region.w * this.captureGameRatio);
  const h = Math.floor(region.h * this.captureGameRatio);
  if (w < 16 || h < 8) {
    return null;
  }
  // Bring the crop back to the 540-wide space the templates were measured in,
  // but never enlarge it: on a 540-wide screen the capture is already there.
  // A region with `scale` is read that many times larger instead -- text too
  // small to mask cleanly at 540 (the collection's 9px dates) is enlarged.
  const scale = region.scale !== undefined ? region.scale : 1;
  let outW = Math.floor(region.w / 2 * scale);
  let outH = Math.floor(region.h / 2 * scale);
  if (outW === w || (outW > w && scale <= 1)) {
    outW = 0;
    outH = 0;
  }
  const img = getScreenshotModify(origin.x, origin.y, w, h, outW, outH, 100);
  if (!statsImageOk(img)) {
    return null;
  }
  try {
    const fields = statsReadFields(img, region);
    if (fields !== null || region.themedLo === undefined) {
      return fields;
    }
    // A themed HUD: retry the same crop at the stricter floor, then past art
    // running off the crop at either floor, then under the band's colour.
    const themed = Object.assign({}, region, {name: region.name + ' (themed)', lo: region.themedLo});
    return statsReadFields(img, themed)
      ?? statsReadFields(img, Object.assign({}, themed, {lo: region.lo}), true)
      ?? statsReadFields(img, themed, true)
      ?? (region.bandLo !== undefined
        ? statsReadFields(img, Object.assign({}, themed, {lo: region.bandLo}), true)
        : null);
  } finally {
    releaseImage(img);
  }
};

/**
 * `readStatsNumbers`' work on a crop it has already captured, at the region's `lo`.
 *
 * `pastArt` (the last themed retries only) skips blobs on the crop's top or
 * bottom edge as HUD art instead of failing on them: Hero Style Stitch's
 * flowers are the digits' own grey, sit either side of the pill and run off
 * the crop. Art can also swallow digits, so a joined box fails rather than
 * being cut, and the number must have clear space either side.
 */
function statsReadFields(img: NativeImage, region: StatsRegion, pastArt = false): number[] | null {
  let mask: NativeImage | null = null;
  try {
    // inRange takes its bounds per BGRA channel, so the region's r/g/b
    // arrays go in reversed.
    const masked = inRange(img,
      region.lo[2], region.lo[1], region.lo[0], 0,
      region.hi[2], region.hi[1], region.hi[0], 255);
    if (!statsImageOk(masked)) {
      return null;
    }
    mask = masked;
    const cropH = getImageSize(mask).height;
    let boxes = findContours(mask, 2, 0);
    if (pastArt) {
      boxes = boxes.filter(function(b) { return b.y > 0 && b.y + b.height < cropH; });
    }
    if (boxes.length === 0) {
      return null;
    }
    boxes.sort(function(a, b) { return a.x - b.x; });
    let tallest = 0;
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].height > tallest) {
        tallest = boxes[i].height;
      }
    }
    // One box per glyph: separators and speckle out, and a contour the mask
    // joined across two glyphs cut back into them.
    const glyphs: ContourBox[] = [];
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.height < tallest * StatsSeparatorHeight || box.width < 2) {
        continue;  // thousands separator, or speckle the mask let through
      }
      // Every rectangle is padded above and below the row it is aimed at, so
      // a glyph on the crop's edge is a row the rectangle is not for -- the
      // other layout's coin row, the exp row above the medals one. The cut
      // stroke can still look like a digit: a '9' with its tail off is a '0'.
      if (box.y === 0 || box.y + box.height >= cropH) {
        logDebug(Log.Stats.ClippedGlyph, { region: region.name, x: box.x, y: box.y, height: box.height, cropHeight: cropH });
        return null;
      }
      // Past art, a box wider than two digits is digits run into it (Minnie's
      // band at 40 read 1,635 as 686): fail rather than cut it. Two digits wide
      // is the '44' join `statsSplitJoined` is for (Stitch's 9,442).
      if (pastArt && box.width > tallest * 2 * StatsDigitMaxWidth) {
        return null;
      }
      const parts = statsSplitJoined(img, region, box, tallest);
      for (let j = 0; j < parts.length; j++) {
        glyphs.push(parts[j]);
      }
    }
    // Past art, digits the art swallowed leave the rest touching it: a live
    // orange HUD took '8,39' of 8,391 and left the '1'.
    if (pastArt && glyphs.length > 0) {
      const first = glyphs[0];
      const last = glyphs[glyphs.length - 1];
      let top = cropH;
      let bottom = 0;
      for (let i = 0; i < glyphs.length; i++) {
        top = Math.min(top, glyphs[i].y);
        bottom = Math.max(bottom, glyphs[i].y + glyphs[i].height);
      }
      const clear = Math.ceil(tallest * StatsArtClearHeights);
      const right = last.x + last.width;
      if (statsInked(img, region, first.x - clear, first.x, top, bottom)
          || statsInked(img, region, right, right + clear, top, bottom)) {
        return null;
      }
    }
    const fields: number[] = [];
    const gap = tallest * StatsFieldGapHeights;
    let digits = '';
    let read = 0;
    // Right edge of the last glyph taken, so the gap that starts a new number is
    // measured digit to digit -- a thousands separator is dropped before it
    // counts, and the gap either side of one is small anyway.
    let prevRight = -1;
    for (let i = 0; i < glyphs.length; i++) {
      const box = glyphs[i];
      if (read >= StatsMaxDigits) {
        logDebug(Log.Stats.TooManyGlyphs,
          { region: region.name, digits: read, maxDigits: StatsMaxDigits });
        return null;
      }
      const rows = statsGlyphBitmap(mask, box);
      if (rows === null) {
        return null;
      }
      const match = statsMatchGlyph(rows, box.width / box.height, region.slash);
      if (match.score < StatsMinGlyphScore || match.margin < StatsMinGlyphMargin) {
        logDebug(Log.Stats.UnreadableGlyph, {
          region: region.name,
          x: box.x,
          bestDigit: match.digit,
          score: +match.score.toFixed(2),
          margin: +match.margin.toFixed(2),
          minScore: StatsMinGlyphScore,
          minMargin: StatsMinGlyphMargin,
        });
        return null;
      }
      if (match.digit === '/') {
        // Ends the number before it; a slash with no number before it is not
        // the text this region was aimed at.
        if (digits === '') {
          return null;
        }
        fields.push(parseInt(digits, 10));
        digits = '';
        prevRight = box.x + box.width;
        continue;
      }
      if (digits !== '' && box.x - prevRight > gap) {
        fields.push(parseInt(digits, 10));
        digits = '';
      }
      digits += match.digit;
      read++;
      prevRight = box.x + box.width;
    }
    if (digits !== '') {
      fields.push(parseInt(digits, 10));
    }
    for (let i = 0; i < fields.length; i++) {
      if (isNaN(fields[i])) {
        return null;
      }
    }
    return fields.length > 0 ? fields : null;
  } catch (e) {
    logDebug(Log.Stats.ReadFailed, { region: region.name, errorText: String(e) });
    return null;
  } finally {
    if (mask != null) {
      releaseImage(mask);
    }
  }
}

/**
 * Is the score page's button row up?
 *
 * Which is the game's own signal that the page has finished animating: it
 * counts the score and the coins up from zero on arrival and withholds the row
 * until that is done. Reading before then measures a frame of the count, and the
 * numbers on it are real enough to pass every check the digit matcher makes --
 * they are simply not the round's.
 *
 * Read off the Close button alone, where the ordinary row and the point-battle
 * one overlap (`ScorePageButtons`, src/data.ts). The point battle's tally has no
 * Play, and asking for one is what left those rounds unread.
 *
 * This is the *only* check that the count-up is over: `Page.ScorePage` used to
 * carry a pair of button probes among its five and no longer does, because
 * requiring them to name the page meant a tally still counting up was `unknown`
 * rather than "here, not finished". So it is load-bearing -- drop it and these
 * fields start filling with mid-animation numbers, and nothing about them would
 * look wrong. Read on a fresh frame on every look at the tally (`readTallyRow`),
 * so the look that ends the wait is the one immediately before the numbers.
 *
 * Scored through `PageRouter.score`, the same way a `Page` entry is, so "the
 * buttons are there" cannot come to mean two things. `pass` needs both probes.
 *
 * Takes the frame rather than capturing one, because the caller asks it,
 * `statsScoreMedalsShown` and `statsScorePlayShown` about the same frame --
 * three questions, one capture, and no chance of the tally changing between
 * them.
 */
function statsScoreButtonsReady(ts: Tsum, img: NativeImage): boolean {
  return gPages.score(ts, img, 'ScorePage.buttons', StatsScoreButtons).pass;
}

/**
 * Is this tally drawing a medals row?
 *
 * Which of the two ScorePage layouts is up, and so which rectangles hold the
 * coin figure and the medal count. Asked only on a frame that said the count-up
 * had finished -- by then the page is fully drawn, so there is no half-faded
 * frame for this to be wrong about.
 *
 * Scored against `ScorePageMedalRow`, the same two pixels `Page.ScorePageMedals`
 * fingerprints the layout with. The alternative -- reading the medal rectangle
 * and taking a number as proof -- cannot tell "no medals row" from "the medal
 * row would not read", and getting that backwards puts the coin rectangle on the
 * wrong row.
 */
function statsScoreMedalsShown(ts: Tsum, img: NativeImage): boolean {
  return gPages.score(ts, img, 'ScorePage.medals', StatsScoreMedalRow).pass;
}

/**
 * Is this tally drawing Play, beside Close?
 *
 * The third question about the same button row, and the one asked by
 * navigation rather than the stats read: `nav.move.tallyToGame` presses Play to
 * open the next round from here rather than from the hub, and a round played in
 * a point battle ends on a tally that draws one centred Close and no Play at
 * all. `ScorePagePlay` (data.ts) is two pixels on the button's own face, 160px
 * clear of where that layout's Close ends.
 */
function statsScorePlayShown(ts: Tsum, img: NativeImage): boolean {
  return gPages.score(ts, img, 'ScorePage.play', StatsScorePlay).pass;
}

/**
 * Read the tally's button row off a fresh frame into `tallyRow`.
 *
 * `record.tallyRow` calls this on every look at the tally, before anything can
 * tap it, and the three readers of the answer take it from the field rather
 * than capturing again: `dismiss.tallyCountUp` taps the count-up on while
 * `buttons` is off, `nav.move.tallyToGame` presses Play only when `play` is on,
 * and `waitForScorePage` ends on the look that turns `buttons` on -- so the
 * frame the numbers are read after is the one that said the count-up was over.
 *
 * The frame is taken here rather than handed down from the detection: the
 * router has released the sweep's by the time the queue runs.
 */
Tsum.prototype.readTallyRow = function() {
  const img = this.screenshot();
  try {
    const buttons = statsScoreButtonsReady(this, img);
    this.tallyRow = {
      buttons: buttons,
      medals: buttons && statsScoreMedalsShown(this, img),
      play: buttons && statsScorePlayShown(this, img),
    };
  } finally {
    releaseImage(img);
  }
};

/** `ScorePageButtons` as an entry `PageRouter.score` will take. */
const StatsScoreButtons: PageDef = {
  name: PageName.ScorePage,
  colors: ScorePageButtons,
  back: Page.ScorePage.back,
  next: Page.ScorePage.next
};

/** `ScorePageMedalRow` as an entry `PageRouter.score` will take. */
const StatsScoreMedalRow: PageDef = {
  name: PageName.ScorePage,
  colors: ScorePageMedalRow,
  back: Page.ScorePage.back,
  next: Page.ScorePage.next
};

/** `ScorePagePlay` as an entry `PageRouter.score` will take. */
const StatsScorePlay: PageDef = {
  name: PageName.ScorePage,
  colors: ScorePagePlay,
  back: Page.ScorePage.back,
  next: Page.ScorePage.next
};

/**
 * Read numbers until each has come back the same twice.
 *
 * A second line of defence rather than the count-up handler it started as --
 * `waitForScorePage` no longer reports the page until its buttons say the
 * count-up is over. What is left for this to catch is a one-off misread, and on
 * a settled number it costs one extra read and one sleep.
 *
 * The fields are read in turn with one sleep between passes, so a tally of
 * three numbers pays the gap once rather than once per field. Each field still
 * needs two agreeing reads at least that far apart.
 *
 * The two agreeing reads do not have to be consecutive, and a failed read
 * discards nothing. The tally glitters for as long as it is up, and a sparkle
 * drifting through the rectangle fails that one read whole -- it clears the
 * digit mask, lands as one more contour, and the glyph it deforms misses the
 * templates. Requiring agreement in a row made every such frame restart the
 * confirmation, which could spend the entire window over a number sitting
 * there readable between sparkles, and then write the field empty. The buttons
 * gate has already said the count-up is over by the time this runs, so a value
 * seen twice around an obscured frame is the same evidence as twice in a row.
 *
 * A field is given up on after `StatsSettleMissLimit` looks when nothing has
 * ever read and at the end of the window otherwise -- the first means the
 * rectangle is wrong and more looking will not fix it, the second that a real
 * value is still one clean frame from confirmation.
 */
Tsum.prototype.readSettledStatsNumbers = function(regions) {
  const deadline = Date.now() + StatsSettleMs;
  const values: (number | null)[] = regions.map(() => null);
  // How often each distinct value has come back, per field. Kept per value
  // rather than as "the previous read" so that neither a failed read nor a
  // one-off misread takes away the sighting the real number already has.
  const seen: {[value: number]: number}[] = regions.map(() => ({}));
  const reads = regions.map(() => 0);
  const misses = regions.map(() => 0);
  const open = regions.map(() => true);
  let left = regions.length;
  while (this.isRunning && left > 0) {
    for (let i = 0; i < regions.length; i++) {
      if (!open[i]) {
        continue;
      }
      const value = this.readStatsNumber(regions[i]);
      if (value !== null) {
        reads[i]++;
        seen[i][value] = (seen[i][value] || 0) + 1;
        if (seen[i][value] >= 2) {
          values[i] = value;
          open[i] = false;
          left--;
        }
      } else {
        misses[i]++;
        if (reads[i] === 0 && misses[i] >= StatsSettleMissLimit) {
          logWarn(Log.Stats.NeverRead, 'A stats number would not read at all; leaving it blank',
            { region: regions[i].name, looks: misses[i] });
          open[i] = false;
          left--;
        }
      }
    }
    if (left === 0) {
      break;
    }
    if (Date.now() > deadline) {
      for (let i = 0; i < regions.length; i++) {
        if (open[i]) {
          // `values` says which failure this was: empty means every read
          // missed, one entry means the number read but never twice, two or
          // more means the reads disagreed -- and those want three different fixes.
          logWarn(Log.Stats.NeverSettled, 'A stats number never settled; leaving it blank',
            { region: regions[i].name, reads: reads[i], misses: misses[i], values: seen[i] });
        }
      }
      break;
    }
    this.sleep(350);
  }
  return values;
};

// ---------------------------------------------------------------------------
// Which tsum is playing
//
// The CSV's most confounded comparison was "these rounds earned more" with
// nothing saying which tsum earned them -- `skill_type` is the setting the user
// chose, and several tsums share one. So the pre-round screen is read for the
// thumbnail in its lower-right button, and that is matched against the library
// in `src/tsums.dat`.
//
// That library is not photographed, it is reconstructed: the development
// tools' lexicon draws each tsum's own sprite into the game's own blank button at the transform the
// game uses, so a library signature and the icon on screen are the same
// picture. Which is why the thresholds beside it can be as tight as they are.
//
// Same shape as the digit reader above, for the same reason: crop, shrink,
// sample once, compare against templates, and require the winner to be both
// good and clearly ahead. A tsum that matches nothing well enough is written as
// an empty cell -- guessing which tsum played a round would poison exactly the
// comparison the column exists for.
//
// The library serves both builds of the game and carries a name per build,
// because each prints its own: English on the global one, kana on the Japanese
// one. Which to show is read off the focused package (`Tsum.gameBuild`), not
// off a setting, so the banner says what the screen says.
// ---------------------------------------------------------------------------

/**
 * The signature's cells, as sample points inside a `grid` x `grid` image.
 *
 * Built once at load for the same reason `StatsGlyphPoints` is: every portrait
 * is read at exactly this size, so one batched `getImageColors` replaces ~200
 * engine crossings. The masked cells are simply absent from the list, which is
 * what keeps a template and a query the same length without either side having
 * to know why a cell was dropped.
 */
const MyTsumPoints: Point[] = (function() {
  const n = MyTsumPortrait.grid;
  const bottom = Math.round(n * MyTsumPortrait.maskBottom);
  const pts: Point[] = [];
  for (let y = 0; y < n - bottom; y++) {
    for (let x = 0; x < n; x++) {
      // Outside the ellipse is not the tsum on either side -- it is the orange
      // button on the icon and the blue panel on the portrait. Comparing those
      // compares the game's furniture to itself, and it was costing more than
      // everything else here put together.
      const dx = (x + 0.5) / n - 0.5;
      const dy = (y + 0.5) / n - 0.5;
      if (Math.sqrt(dx * dx + dy * dy) > MyTsumPortrait.maskRadius) {
        continue;
      }
      pts.push({x: x, y: y});
    }
  }
  return pts;
})();

/** How many channel values a well-formed signature decodes to. */
const MyTsumChannels = MyTsumPoints.length * 3;

/** Code point to 6-bit value; -1 for anything outside the base64 alphabet. */
const MyTsumBase64: number[] = (function() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const table: number[] = [];
  for (let i = 0; i < 128; i++) {
    table.push(-1);
  }
  for (let i = 0; i < alphabet.length; i++) {
    table[alphabet.charCodeAt(i)] = i;
  }
  return table;
})();

/**
 * A packed signature back to `[17, 170, 34, ...]`: base64 to six-bit groups to
 * four-bit channels, in `MyTsumPoints` order, scaled back to the 0-255 the
 * query side samples at.
 *
 * Sixteen levels per channel rather than 256. The library covers 769 tsums, and
 * at a byte a channel it was the largest file in the tree by a distance;
 * halving it was measured, not assumed -- across every tsum under pixel shift,
 * 1080p resampling, gamma and JPEG, coarse and fine agreed on every match that
 * cleared the thresholds. What quantising costs is margin on the art twins
 * (`flynn`/`flynn2`), and those are rejected either way.
 *
 * Those four-bit channels are then packed two to a byte and base64'd, which is
 * another third off the file and nothing off the match -- the values that come
 * out here are the same ones a hex library held, character for character.
 *
 * Null rather than a short array for a character outside the alphabet or a
 * signature too short for this build's grid: both mean the row was not written
 * for this build, and a partial vector would score against everything.
 */
function myTsumDecode(packed: string): number[] | null {
  return myTsumUnpack(packed, MyTsumChannels);
}

/** `count` four-bit values out of a packed signature; null when short or malformed. */
function myTsumUnpack(packed: string, count: number): number[] | null {
  const out: number[] = [];
  let bits = 0;
  let held = 0;
  for (let i = 0; i < packed.length; i++) {
    const code = packed.charCodeAt(i);
    const value = code < 128 ? MyTsumBase64[code] : -1;
    if (value < 0) {
      return null;
    }
    // Six in, four out: `held` is never more than 8, so a byte of window is
    // all this needs and the trailing bits of an odd signature fall off the
    // end rather than becoming a channel.
    bits = ((bits << 6) | value) & 0xff;
    held += 6;
    while (held >= 4) {
      held -= 4;
      out.push(((bits >> held) & 15) * 17);
    }
  }
  if (out.length < count) {
    return null;
  }
  out.length = count;
  return out;
}

/**
 * A row's board colour: six hex characters, HSV, one byte a channel.
 *
 * Held in a `Color` the way every other colour off an HSV image is -- `b` is
 * the hue, `g` the saturation, `r` the value. Confusing read cold, but it is
 * what `getImageColor` hands back after `convertColor(img, 40)`, so a board
 * cluster and this can be compared without either being converted first.
 *
 * Null for anything that is not exactly six hex characters, which lands the
 * tsum on the button sample rather than on a colour read out of a bad row.
 */
function myTsumDecodeColor(hex: string): Color | null {
  if (hex.length !== 6) {
    return null;
  }
  const v: number[] = [];
  for (let i = 0; i < 6; i += 2) {
    const byte = parseInt(hex.substring(i, i + 2), 16);
    // parseInt('0x', 16) is NaN, and NaN in a colour propagates silently
    // through distance3D as "never nearest" rather than as an error.
    if (!(byte >= 0 && byte <= 255)) {
      return null;
    }
    v.push(byte);
  }
  return { b: v[0], g: v[1], r: v[2] };
}

/**
 * What `short` looks like on the board, or null if the library cannot say.
 *
 * The reference "Link MyTsum first" picks a colour cluster against. Null for
 * an unnamed tsum (`identifyMyTsum` leaves `ts.myTsum` empty when it is not
 * confident), for a library too old to carry the column, and for one whose
 * derivation does not match this build -- all three meaning "sample the button
 * instead", which is what the feature did for every tsum before this.
 */
function myTsumBoardColor(short: string): Color | null {
  if (short === '') {
    return null;
  }
  const lib = myTsumLibrary();
  for (let i = 0; i < lib.length; i++) {
    if (lib[i].short === short) {
      return lib[i].board;
    }
  }
  return null;
}

/** The decoded library, built on first use. Empty when there is none to load. */
var myTsumLibraryCache: MyTsumEntry[] | null = null;
/** How many distinct tsums that library holds, for the logs. */
var myTsumLibraryTsums = 0;

/**
 * A library file, read and decoded. `myTsumLibrary` loads the pre-round one
 * once, on the first round that asks; `withBoard` is whether this file carries
 * board colours (the collection library does not).
 *
 * It ships beside the bundle rather than inside it -- see the header of
 * `src/tsums.dat`. Two thirds of `index.js` used to be this table, and none of
 * it is needed until a pre-round screen is up, so it is read lazily and the
 * cache holds whatever came back. An empty result is cached too: a device with
 * no library file should cost one failed read per run, not one per round.
 *
 * Every way this can fail ends in the same place -- an empty library, which
 * `selectedTsum` turns into "no tsum was identified" and the CSV into an empty
 * cell. Each says which failure it was exactly once, because the alternative
 * symptom is a column that quietly stops filling.
 */
function myTsumLoadLibrary(file: string, withBoard: boolean): MyTsumEntry[] {
  const empty: MyTsumEntry[] = [];
  // Defined by the host per load, so it exists whenever a script is running.
  // Guarded anyway: without it there is no path to try, and an offline harness
  // that evaluates the bundle is exactly the caller that will not have it.
  if (typeof getScriptPath !== 'function') {
    logWarn(Log.Tsums.NoLibrary, { reason: 'no script path' });
    return empty;
  }
  const path = getScriptPath() + '/' + file;
  // readFile answers '' for both a missing file and an unreadable one, and
  // neither is worth telling apart here: the fix is the same.
  const text = readFile(path);
  if (text === '') {
    logWarn(Log.Tsums.NoLibrary, { reason: 'unreadable', file: path });
    return empty;
  }

  const lines = text.split('\n');
  const lib: MyTsumEntry[] = [];
  let header = false;
  let stale = 0;
  // Whether this file's board colours were derived the way `MyTsumBoard`
  // expects. Versioned apart from the signatures because the two fail
  // differently: a stale signature names no tsum, a stale colour picks the
  // wrong chains. So a mismatch drops the fourth column and keeps the rest.
  let boardOk = false;
  for (let i = 0; i < lines.length; i++) {
    // The trailing \r a file that has been through a Windows tool carries.
    // It would otherwise land on the end of a signature and reject the row.
    let line = lines[i];
    if (line.charAt(line.length - 1) === '\r') {
      line = line.substring(0, line.length - 1);
    }
    if (line === '' || line.charAt(0) === '#') {
      continue;
    }
    if (!header) {
      // The first line that is not a comment states what the file is and what
      // grid it was cut through. A library from another build scores against
      // the wrong cells, so it is refused whole rather than row by row.
      header = true;
      const fields = line.split(' ');
      if (fields[0] !== MyTsumPortrait.magic || fields[1] !== MyTsumPortrait.format) {
        logWarn(Log.Tsums.StaleTemplate, { file: path, header: line });
        return empty;
      }
      let cells = -1;
      for (let f = 2; f < fields.length; f++) {
        if (fields[f].substring(0, 6) === 'cells=') {
          cells = parseInt(fields[f].substring(6), 10);
        }
        if (fields[f].substring(0, 6) === 'board=') {
          boardOk = fields[f].substring(6) === MyTsumBoard.tag;
        }
      }
      if (cells !== MyTsumPoints.length) {
        logWarn(Log.Tsums.StaleTemplate,
          { file: path, cells: cells, expected: MyTsumPoints.length });
        return empty;
      }
      if (withBoard && !boardOk) {
        logWarn(Log.Tsums.NoBoardColors, { file: path, expected: MyTsumBoard.tag });
      }
      continue;
    }
    // Five fields: the id, the name each build prints (either may be blank),
    // the signature, the board colour; then, for a tsum the global build has
    // not named, our own English name. Read leniently past the signature: a
    // row with no colour is a tsum that falls back to sampling the button, not
    // a row worth throwing away.
    const parts = line.split('\t');
    const sig = parts.length >= 4 ? myTsumDecode(parts[3]) : null;
    if (sig === null) {
      stale++;
      continue;
    }
    // A build with no strip for the tsum borrows the other's name, or the id;
    // the global build takes our English name first.
    const own = parts.length >= 6 ? parts[5] : '';
    const en = parts[1] !== '' ? parts[1] : own !== '' ? own : parts[2] !== '' ? parts[2] : parts[0];
    const jp = parts[2] !== '' ? parts[2] : en;
    // Prepared once, at load: a template's vector never changes, and doing it
    // here is what makes a round's match one dot product per entry.
    lib.push({
      short: parts[0],
      names: { [GameBuild.Global]: en, [GameBuild.Japan]: jp },
      english: parts[1] !== '' ? parts[1] : own,
      vec: myTsumPrepare(sig),
      board: boardOk && parts.length >= 5 ? myTsumDecodeColor(parts[4]) : null,
    });
  }
  if (stale > 0) {
    logWarn(Log.Tsums.StaleTemplate, { file: path, ignored: stale, kept: lib.length });
  }
  if (lib.length === 0) {
    logWarn(Log.Tsums.NoLibrary, { reason: 'no usable rows', file: path });
  } else {
    logDebug(Log.Tsums.LibraryLoaded, { file: path, tsums: lib.length });
  }
  return lib;
}

/**
 * The library, loaded on first use.
 *
 * One entry per tsum: the library is rendered from a single sprite each, so
 * there is one way a tsum can look and no need for alternates.
 */
function myTsumLibrary(): MyTsumEntry[] {
  if (myTsumLibraryCache !== null) {
    return myTsumLibraryCache;
  }
  const lib = myTsumLoadLibrary(MyTsumPortrait.library, true);
  myTsumLibraryCache = lib;
  myTsumLibraryTsums = lib.length;
  return lib;
}

/**
 * A signature, prepared so that comparing two of them is a dot product.
 *
 * Three things happen here, and all three were measured against a 312-portrait
 * library rather than assumed.
 *
 * **Opponent-colour axes.** RGB is rewritten as brightness, red-vs-green and
 * yellow-vs-blue. Straight RGB is three correlated copies of mostly the same
 * picture, so shape dominates and colour barely registers -- and the tsums that
 * are hard to tell apart are precisely the ones that differ *only* in colour.
 * Chip and Dale are the same drawing with a black nose or a red one. Splitting
 * the axes gives that difference a third of the weight instead of a sliver, and
 * took the collection's separable share from 270/312 to 291/312.
 *
 * **Centring, per axis.** Correlation about each axis's own mean, which is what
 * OpenCV calls TM_CCOEFF_NORMED and what the host's `findImage` uses. Without
 * it the shared background and palette dominate: plain absolute difference
 * scored the right tsum 0.92, the best wrong one 0.78, and two *different*
 * library entries 0.82. Centred, the same right answer sits at 0.93 and the
 * best wrong one at 0.20.
 *
 * **Unit length.** Which is what makes the comparison a bare dot product with
 * no per-pair normalisation, so a round costs one pass over the library.
 */
function myTsumPrepare(sig: number[]): number[] {
  const v: number[] = [];
  for (let i = 0; i + 2 < sig.length; i += 3) {
    const r = sig[i];
    const g = sig[i + 1];
    const b = sig[i + 2];
    v.push((r + g + b) / 3, r - g, (r + g) / 2 - b);
  }
  for (let axis = 0; axis < 3; axis++) {
    let mean = 0;
    let n = 0;
    for (let i = axis; i < v.length; i += 3) {
      mean += v[i];
      n++;
    }
    mean /= n;
    for (let i = axis; i < v.length; i += 3) {
      v[i] -= mean;
    }
  }
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i] * v[i];
  }
  const norm = Math.sqrt(sum);
  if (norm > 0) {
    for (let i = 0; i < v.length; i++) {
      v[i] /= norm;
    }
  }
  // A flat crop -- a blank rect, or a capture that came back one colour -- has
  // no variance to correlate against, and is left as zeroes so it scores 0
  // against everything rather than matching whatever it is compared with.
  return v;
}

/** How alike two prepared signatures are, from -1 to 1. */
function myTsumSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length && i < b.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

/**
 * The closest library entry to one signature, named as `build` prints it.
 * `library` defaults to the pre-round one; the Tsum List export passes its own.
 *
 * With a single entry there is no runner-up and `margin` is the score itself:
 * nothing to beat is not the same as a tie.
 */
function myTsumMatch(sig: number[], build: GameBuild, library?: MyTsumEntry[]): MyTsumMatch | null {
  const lib = library !== undefined ? library : myTsumLibrary();
  const vec = myTsumPrepare(sig);
  let best = -2;
  let second = -2;
  let winner = -1;
  let runnerUp = -1;
  for (let i = 0; i < lib.length; i++) {
    const score = myTsumSimilarity(vec, lib[i].vec);
    if (score > best) {
      second = best;
      runnerUp = winner;
      best = score;
      winner = i;
    } else if (score > second) {
      second = score;
      runnerUp = i;
    }
  }
  if (winner < 0) {
    return null;
  }
  return {
    short: lib[winner].short,
    full: lib[winner].names[build],
    build: build,
    score: best,
    // -2 is the sentinel: correlation cannot leave [-1, 1], so anything below
    // that means no second entry was scored at all.
    margin: second < -1 ? best : best - second,
    rival: runnerUp < 0 ? '' : lib[runnerUp].short,
    rivalGap: runnerUp < 0 ? 2 : 1 - myTsumSimilarity(lib[winner].vec, lib[runnerUp].vec)
  };
}

/**
 * Whether a pre-round match may be believed: a good score, and clear of the
 * runner-up -- by `minMargin`, or for an art twin by `twinShare` of the gap
 * between the two library entries (see `MyTsumPortrait`).
 */
function myTsumConfident(match: MyTsumMatch): boolean {
  const p = MyTsumPortrait;
  if (match.score < p.minScore) {
    return false;
  }
  if (match.margin >= p.minMargin) {
    return true;
  }
  return match.rivalGap < p.minMargin && match.rivalGap >= p.twinGap
    && match.margin >= p.twinShare * match.rivalGap;
}

Tsum.prototype.myTsumSignature = function(rect) {
  const from = this.toRealXY(rect.from.x, rect.from.y);
  const to = this.toRealXY(rect.to.x, rect.to.y);
  const w = to.x - from.x;
  const h = to.y - from.y;
  const n = MyTsumPortrait.grid;
  if (w < n || h < n) {
    return null;
  }
  // Native resolution, no JPEG: outW/outH of 0 means "do not resize", and the
  // matcher's own capture is 360px wide, which leaves this rect about 41px
  // across -- under three pixels per cell, and the artwork gone with them.
  let cur = getScreenshotModify(from.x, from.y, w, h, 0, 0, 100);
  if (!statsImageOk(cur)) {
    return null;
  }
  try {
    // The halving loop from statsGlyphBitmap, and for the same reason:
    // resizeImage is INTER_LINEAR, so it samples rather than averages, and one
    // jump from 300px to 16 would read 256 lone pixels instead of 256 averages.
    while (true) {
      const size = getImageSize(cur);
      if (size.width <= n * 2 && size.height <= n * 2) {
        break;
      }
      const nw = Math.max(n, Math.ceil(size.width / 2));
      const nh = Math.max(n, Math.ceil(size.height / 2));
      if (nw === size.width && nh === size.height) {
        break;
      }
      const half = resizeImage(cur, nw, nh);
      if (!statsImageOk(half)) {
        return null;
      }
      releaseImage(cur);
      cur = half;
    }
    const small = resizeImage(cur, n, n);
    if (!statsImageOk(small)) {
      return null;
    }
    releaseImage(cur);
    cur = small;
    const samples = getImageColors(cur, MyTsumPoints);
    const sig: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      sig.push(samples[i].r, samples[i].g, samples[i].b);
    }
    return sig;
  } catch (e) {
    logDebug(Log.Tsums.ReadFailed, { errorText: String(e) });
    return null;
  } finally {
    releaseImage(cur);
  }
};

/**
 * Which tsum is selected in game right now, read off the pre-round screen's
 * lower-right button icon.
 *
 * The question anything may ask; `identifyMyTsum` is the stats path's use of
 * it. Every call takes a capture and rescores the library, so it answers about
 * the screen as it is rather than about a remembered reading, and it is
 * deliberately ungated -- the caller decides whether that capture is worth it.
 *
 * A match below the thresholds is returned with `confident` false rather than
 * dropped: which tsum nearly won, and by how little, is the whole diagnosis
 * when a template needs recutting. Null is the other thing entirely -- there
 * was nothing to score, because the icon could not be read or this release
 * carries no library.
 */
Tsum.prototype.selectedTsum = function() {
  const read = myTsumRead(this);
  return read === null || typeof read === 'string' ? null : read.selected;
};

/**
 * Whether the pre-round screen draws the MyTsum button at all (`MyTsumButton`).
 * Tiny raw captures (3x3 around each probe) rather than `t.screenshot()`, which also answers a
 * pending Take over and so must not run off the Debug tab's Detect.
 */
function myTsumButtonShown(t: Tsum): boolean {
  for (const p of MyTsumButton.points) {
    const real = t.toRealXY(p.x, p.y);
    const img = getScreenshotModify(Math.max(real.x - 1, 0), Math.max(real.y - 1, 0), 3, 3, 0, 0, 100);
    if (!statsImageOk(img)) {
      continue;
    }
    try {
      if (isSameColor(MyTsumButton.color, getImageColor(img, 1, 1), MyTsumButton.threshold)) {
        return true;
      }
    } finally {
      releaseImage(img);
    }
  }
  return false;
}

/** `noButton` when the screen has no MyTsum button, else `read` unchanged. */
function myTsumNoButton<T>(t: Tsum, read: T): T | 'noButton' {
  if (myTsumButtonShown(t)) {
    return read;
  }
  logInfo(Log.Tsums.NoButton, {});
  return 'noButton';
}

/**
 * `selectedTsum`, plus the icon's prepared signature, which an unknown icon is
 * remembered by. `unreadable` when there is no icon to score (a failed capture,
 * or a flat one: every library entry scores 0 against it); `noButton` when the
 * screen draws no MyTsum button to read; null with no library.
 */
function myTsumRead(t: Tsum): { selected: MyTsumSelection; vec: number[] } | 'unreadable' | 'noButton' | null {
  // Before the capture, not after it: with no library there is nothing to score
  // the icon against, and reading one costs a screenshot and a resize chain on
  // every pre-round screen. myTsumLibrary() has already said why, once.
  if (myTsumLibrary().length === 0) {
    return null;
  }
  const sig = t.myTsumSignature(MyTsumPortrait.icon);
  const vec = sig === null ? [] : myTsumPrepare(sig);
  if (sig === null || myTsumSimilarity(vec, vec) < 0.5) {
    // Only a read that would end in an ask checks for the button (a Point
    // Battle draws none), so a confident read never depends on it.
    const gated = myTsumNoButton(t, 'unreadable' as const);
    if (gated === 'unreadable') {
      logWarn(Log.Tsums.Unreadable, 'Could not read the pre-round tsum icon', { flat: sig !== null });
    }
    return gated;
  }
  // Named as the build in front prints it.
  const match = myTsumMatch(sig, t.gameBuild());
  if (match === null) {
    return null;
  }
  const read = {
    selected: {
      short: match.short,
      full: match.full,
      build: match.build,
      score: match.score,
      margin: match.margin,
      rival: match.rival,
      rivalGap: match.rivalGap,
      confident: myTsumConfident(match)
    },
    vec: vec,
  };
  return read.selected.confident ? read : myTsumNoButton(t, read);
}

/**
 * Read the pre-round button icon and remember which tsum it is.
 *
 * Called from `record.myTsum` on the pre-round screen, before anything taps it.
 * Ungated: the CSV was the only reader when it was gated on the stats setting,
 * and the floating banner is now a second one -- which tsum is about to be
 * played is worth a line on screen whether or not the round is being recorded.
 * `selectedTsum` costs a capture, once per arrival on that screen.
 */
Tsum.prototype.identifyMyTsum = function() {
  const read = myTsumRead(this);
  const selected = read !== null && typeof read !== 'string' ? read.selected : null;
  // The CSV carries the short name, and only when the match cleared both
  // thresholds: an empty cell is honest, a coin flip between two lookalikes is
  // not. myTsumRead() has already said why on the other paths.
  this.myTsum = selected !== null && selected.confident ? selected.short : '';
  this.myTsumName = this.myTsum !== '' && selected !== null ? selected.full : '';
  if (read === 'unreadable') {
    // Nothing to ask about, but its rounds still need a shot to be filled in by.
    this.myTsumAsk = null;
    myTsumShotFor(this, []);
    return;
  }
  if (read === 'noButton') {
    // No tsum on screen to name (a Point Battle): no shot and no ask. Its row
    // stays empty without a shot of its own, so it is not one to backfill.
    this.myTsumAsk = null;
    this.banner('Tsum: not shown on this screen');
    return;
  }
  if (read === null || selected === null) {
    return;
  }
  // One record either way, carrying the runner-up gap. Which tsum nearly won,
  // and by how little, is what a recut is decided on, and nothing else can
  // supply it after the fact.
  if (selected.confident) {
    logInfo(Log.Tsums.Identified, {
      tsum: selected.short,
      name: selected.full,
      build: selected.build,
      score: +selected.score.toFixed(3),
      margin: +selected.margin.toFixed(3),
      rival: selected.rival,
      rivalGap: +selected.rivalGap.toFixed(3),
    });
    this.myTsumAsk = null;
    myTsumNamed(this, selected.short, selected.full);
  } else {
    logWarn(Log.Tsums.Unidentified,
      'No tsum in the library matched the pre-round icon well enough; leaving the column empty', {
      best: selected.short,
      score: +selected.score.toFixed(3),
      margin: +selected.margin.toFixed(3),
      rival: selected.rival,
      rivalGap: +selected.rivalGap.toFixed(3),
      minScore: MyTsumPortrait.minScore,
      minMargin: MyTsumPortrait.minMargin,
      signatures: myTsumLibrary().length,
      library: myTsumLibraryTsums,
    });
    myTsumUnknownSeen(this, read.vec, selected.short);
  }
};

/** A named tsum on the run: the banner, Auto Set Skill Level and the add-ons' hook. */
function myTsumNamed(t: Tsum, short: string, full: string): void {
  // On the banner for the round it belongs to, not for a fixed few seconds:
  // one showing, and the next pre-round screen replaces it.
  t.banner('Tsum: ' + full);
  t.applyAutoSkillLevel(short);
  // Add-ons last: one may put a setting on the run for the round about to start.
  gapAddonsMyTsum(t, short, full);
}

// ---------------------------------------------------------------------------
// An icon the library cannot name
//
// Its rounds go into the CSV with an empty `tsum`. Two things make them
// recoverable: one full-screen shot per stretch of them in stats/
// (`mytsum-unknown-<stamp>.png`, or `mytsum-unreadable-` when the icon could
// not be read at all), so a row can be backfilled later -- every empty row
// belongs to the last such shot before it -- and the Quick Bar asking the user
// which tsum it is (`myTsumPick`). A pick names this round's row and every later
// round with the same icon, for the rest of the run.
// ---------------------------------------------------------------------------

/**
 * How alike two reads must be to be the same icon, with the same library tsum
 * nearest to both. Art twins pass the first test (one pair reads 0.99 alike),
 * so the second is what keeps them from sharing a pick.
 */
const MyTsumSameIcon = 0.95;
/** How many of the library's nearest tsums the strip offers; the paused sheet has them all. */
const MyTsumCandidateCount = 24;
/** Shots of unknown icons per run, in case reads keep disagreeing; as `StatsMaxDebugShots`. */
const MyTsumMaxShots = 30;

/** The last ask id handed out: a time, so no earlier run or load shares one, and rising. */
var gMyTsumAskId = 0;

/** The unknown icon this run already holds that this read is of, or null. */
function myTsumUnknownFor(t: Tsum, vec: number[], best: string): MyTsumUnknown | null {
  let found: MyTsumUnknown | null = null;
  let top = MyTsumSameIcon;
  for (const unknown of t.myTsumUnknowns) {
    const score = myTsumSimilarity(vec, unknown.vec);
    if (score >= top && unknown.best === best) {
      top = score;
      found = unknown;
    }
  }
  return found;
}

/** Every library tsum, one entry each, nearest `vec` first; `count` of them when given. */
function myTsumCandidates(vec: number[], build: GameBuild, count?: number): MyTsumCandidate[] {
  const best = new Map<string, { score: number; name: string }>();
  for (const entry of myTsumLibrary()) {
    const score = myTsumSimilarity(vec, entry.vec);
    const held = best.get(entry.short);
    if (held === undefined || score > held.score) {
      best.set(entry.short, { score: score, name: entry.names[build] });
    }
  }
  const ranked = [...best.entries()].sort((a, b) => b[1].score - a[1].score);
  return (count === undefined ? ranked : ranked.slice(0, count))
    .map(([short, held]) => ({ short: short, name: held.name }));
}

/**
 * `identifyMyTsum`'s unconfident path: an icon picked earlier this run is named
 * by that pick, one turned down stays unnamed, and any other is asked about.
 */
function myTsumUnknownSeen(t: Tsum, vec: number[], best: string): void {
  let unknown = myTsumUnknownFor(t, vec, best);
  const fresh = unknown === null;
  if (unknown === null) {
    gMyTsumAskId = Math.max(Date.now(), gMyTsumAskId + 1);
    unknown = {
      id: gMyTsumAskId,
      vec: vec,
      best: best,
      since: Date.now(),
      shot: '',
      candidates: myTsumCandidates(vec, t.gameBuild(), MyTsumCandidateCount),
      pick: '',
      declined: false,
      seen: 0,
    };
    t.myTsumUnknowns.push(unknown);
  }
  if (unknown.pick !== '') {
    const name = myTsumLibraryName(unknown.pick, t.gameBuild());
    t.myTsum = unknown.pick;
    t.myTsumName = name;
    t.myTsumAsk = null;
    logInfo(Log.Tsums.PickReused, { tsum: unknown.pick, name: name, id: unknown.id });
    myTsumNamed(t, unknown.pick, name);
    return;
  }
  // A new arrival: the strip shows an ask put away with ✕ again.
  unknown.seen++;
  t.myTsumAsk = unknown.declined ? null : unknown;
  if (fresh) {
    t.banner('Tsum not recognised: pick it on the Quick Bar', 6000);
  }
  if (myTsumShotFor(t, vec)) {
    unknown.shot = t.myTsumShotPath;
  }
}

/**
 * One shot per stretch: taken unless the last shot this run was of an icon at
 * least `MyTsumSameIcon` like this one (`[]` is the unreadable icon). Only the
 * stats need it. True when a shot was saved.
 */
function myTsumShotFor(t: Tsum, vec: number[]): boolean {
  if (!t.trackRoundStats) {
    return false;
  }
  const last = t.myTsumLastShot;
  if (last !== null && (vec.length === 0 ? last.length === 0 : myTsumSimilarity(vec, last) >= MyTsumSameIcon)) {
    return false;
  }
  if (t.myTsumShots >= MyTsumMaxShots) {
    if (t.myTsumShots === MyTsumMaxShots) {
      t.myTsumShots++;
      logWarn(Log.Tsums.ShotsCapped, 'No more unrecognised-tsum shots this run; later empty rows have none',
        { maxShots: MyTsumMaxShots });
    }
    return false;
  }
  t.myTsumShots++;
  // Before the save, so a failing save is not retried every round.
  t.myTsumLastShot = vec;
  const path = t.devicePath + '/' + Config.statsDir + '/mytsum-'
    + (vec.length === 0 ? 'unreadable' : 'unknown') + '-' + statsFileStamp(new Date()) + '.png';
  let img: NativeImage | null = null;
  try {
    img = t.dialogScreenshot(t.originScreenWidth, t.originScreenHeight);
    saveImage(img, path);
    t.myTsumShotPath = path;
    logWarn(Log.Tsums.ShotSaved, 'Saved the screen of an unrecognised tsum',
      { path: path, shot: t.myTsumShots, maxShots: MyTsumMaxShots });
    return true;
  } catch (e) {
    logWarn(Log.Stats.ShotSaveFailed, 'Could not save the stats screenshot',
      { path: path, errorText: '' + e });
    return false;
  } finally {
    if (img !== null) {
      releaseImage(img);
    }
  }
}

/** `short`'s name as `build` prints it; '' when the library has no such tsum. */
function myTsumLibraryName(short: string, build: GameBuild): string {
  for (const entry of myTsumLibrary()) {
    if (entry.short === short) {
      return entry.names[build];
    }
  }
  return '';
}

/** The run's ask with this id, or null when there is no run or it has moved on. */
function myTsumAskById(id: number): MyTsumUnknown | null {
  if (!gRunActive || ts === undefined) {
    return null;
  }
  const ask = ts.myTsumAsk;
  return ask !== null && ask.id === id ? ask : null;
}

/**
 * The Quick Bar's answer to the ask (`myTsumAsk`), by name from the strip. A
 * library tsum names the round in play (its row is written at the end) and every
 * later round with the icon; '' turns the ask down for the run. `id` guards
 * against an ask that has moved on. Answers `ok`, `stale` or `not offered`.
 *
 * Runs on the host's thread, so the add-ons' hook waits for the next pre-round
 * read (`PickReused`): an add-on may touch the screen, which only the run does.
 */
// noinspection JSUnusedGlobalSymbols
function myTsumPick(id: number, short: string): string {
  const ask = myTsumAskById(id);
  if (ask === null || ts === undefined) {
    return 'stale';
  }
  const run = ts;
  const name = short === '' ? '' : myTsumLibraryName(short, run.gameBuild());
  if (short !== '' && name === '') {
    return 'not offered';
  }
  run.myTsumAsk = null;
  if (short === '') {
    ask.declined = true;
    logInfo(Log.Tsums.Picked, { tsum: '', id: ask.id, best: ask.best, shot: ask.shot });
    return 'ok';
  }
  ask.pick = short;
  run.myTsum = short;
  run.myTsumName = name;
  logInfo(Log.Tsums.Picked, {
    tsum: short,
    name: name,
    id: ask.id,
    rank: ask.candidates.findIndex((c) => c.short === short) + 1,
    best: ask.best,
    shot: ask.shot,
  });
  run.banner('Tsum: ' + name);
  run.applyAutoSkillLevel(short);
  return 'ok';
}

/**
 * Takes back the strip's last answer for `id` (its Undo) and asks again. Does not
 * put back a skill level the pick applied. Answers `ok` or `stale`.
 */
// noinspection JSUnusedGlobalSymbols
function myTsumUnpick(id: number): string {
  if (!gRunActive || ts === undefined) {
    return 'stale';
  }
  const run = ts;
  const unknown = run.myTsumUnknowns.find((u) => u.id === id);
  if (unknown === undefined || (unknown.pick === '' && !unknown.declined)) {
    return 'stale';
  }
  if (unknown.pick !== '' && run.myTsum === unknown.pick) {
    run.myTsum = '';
    run.myTsumName = '';
  }
  logInfo(Log.Tsums.Unpicked, { tsum: unknown.pick, id: unknown.id });
  unknown.pick = '';
  unknown.declined = false;
  run.myTsumAsk = unknown;
  return 'ok';
}

/** Every library tsum for the ask `id`, nearest first, as JSON: the paused sheet's list. */
// noinspection JSUnusedGlobalSymbols
function myTsumAskList(id: number): string {
  const ask = myTsumAskById(id);
  if (ask === null || ts === undefined) {
    return '[]';
  }
  return JSON.stringify(myTsumCandidates(ask.vec, ts.gameBuild()));
}

/**
 * How long `detectMyTsum` waits before its capture.
 *
 * The host captures every window, the settings panel included. The page closes
 * the panel before asking, but that close is a post to the UI thread while the
 * ask comes down its own socket, so the first frame here could still be the
 * panel. A few frames of grace.
 */
const DetectMyTsumSettleMs = 500;

/**
 * Reads which tsum the pre-round screen shows selected, on demand.
 *
 * A global for the same reason `reportIssue` is: the Debug tab's Detect button
 * reaches it by name through `JavaScriptInterface.runScriptCallback`. It is how
 * `selectedTsum` is tried without playing a round -- leave the game on the
 * pre-round screen, press the button, read the banner.
 *
 * With no run up, a throwaway `Tsum` built on the page's settings supplies the
 * screen geometry the capture needs, and nothing else is built. A live run is
 * refused: closing the panel resumed it, and its loop reads this same screen on
 * its own at every pre-round arrival (`identifyMyTsum`).
 *
 * The page's Eval opens the host's pause gate, so the settle sleep is a real
 * one rather than a park.
 *
 * Returns JSON: the `MyTsumSelection` on a read, `{reason}` otherwise. The page
 * words both, and the host writes the answer to the log either way.
 */
// noinspection JSUnusedGlobalSymbols
function detectMyTsum(settings?: Settings): string {
  if (gRunActive || ts !== undefined) {
    if (ts !== undefined) {
      ts.banner('Stop the run to test MyTsum detection here', 4000);
    }
    return JSON.stringify({ reason: DetectMyTsumRefusal.Run });
  }
  const probe = new Tsum(logStringsFor(settings !== undefined ? settings.locale : undefined));
  sleep(DetectMyTsumSettleMs);
  const selected = probe.selectedTsum();
  if (selected === null) {
    // selectedTsum has already logged the unreadable icon; the missing library
    // was logged when it was first looked for.
    const noLibrary = myTsumLibrary().length === 0;
    probe.banner(noLibrary ? 'MyTsum not read: no tsum library'
      : 'MyTsum icon unreadable: is the game on the pre-round screen?', 4000);
    return JSON.stringify({
      reason: noLibrary ? DetectMyTsumRefusal.Library : DetectMyTsumRefusal.Unreadable
    });
  }
  // Its own event rather than `Identified`, so a reader of the log cannot take
  // a press of the button for a round's own read.
  logInfo(Log.Tsums.Detected, {
    tsum: selected.short,
    name: selected.full,
    build: selected.build,
    score: +selected.score.toFixed(3),
    margin: +selected.margin.toFixed(3),
    rival: selected.rival,
    rivalGap: +selected.rivalGap.toFixed(3),
    confident: selected.confident,
  });
  probe.banner((selected.confident ? 'Tsum: ' : 'Tsum? ') + selected.full
    + ' (' + selected.score.toFixed(2) + ' / +' + selected.margin.toFixed(2) + ')', 6000);
  return JSON.stringify(selected);
}

/**
 * The settings a round is played under, frozen at the moment it starts.
 *
 * Shallow, because every field is a string, number or boolean. It exists
 * because `ts.settings` is live: the Quick Bar writes changes onto it mid-run,
 * so a row that read it when the row was written would describe the settings in
 * force *after* the round rather than during it -- a bonus item switched off
 * between the tally and the next round would be recorded as never having been
 * on. Taking the copy at the whistle puts a change on the first row of the
 * round that was actually played that way.
 */
function statsSettingsSnapshot(settings: Settings | undefined): Settings | undefined {
  if (!settings) {
    return undefined;
  }
  const from = settings as unknown as {[key: string]: unknown};
  const copy: {[key: string]: unknown} = {};
  const keys = Object.keys(from);
  for (let i = 0; i < keys.length; i++) {
    copy[keys[i]] = from[keys[i]];
  }
  return copy as unknown as Settings;
}

Tsum.prototype.beginRoundStats = function() {
  this.roundStartedAt = Date.now();
  this.roundEndedAt = 0;
  // The round's own id, minted at the whistle rather than at the CSV write:
  // every `round.*` event carries it, and a consumer that several emulators dial
  // into has nothing else to join one round's events on -- the round number is
  // per device and repeats across them. The row inherits it, so an event and the
  // row it turns into are the same round. See "Row identity" below.
  //
  // Unconditional, like the events it is for: `trackRoundStats` decides whether
  // a row is written, never whether a round can be followed. The one cost is
  // `statsDeviceTag`'s probes on the first round of a run, and they are cached.
  this.roundUid = statsRowId(new Date(this.roundStartedAt), statsDeviceTag(this.devicePath));
  this.roundSettings = statsSettingsSnapshot(this.settings);
  this.roundBaseCoins = -1;
  this.tallySkipTaps = 0;
  this.baseCoinReads = 0;
  this.baseCoinHits = 0;
};

/**
 * Reads the in-game coin counter off the level-up screen, where `record.baseCoins`
 * is the only thing that calls it.
 *
 * That screen is the whole point. Coins carry on being paid out after the round
 * timer stops -- the end-of-round clear awards whatever is still on the board,
 * and that is a large part of the total -- so the counter only holds the round's
 * figure once the payout is over, and the level-up panel is the first screen
 * that is certainly after it. Sampling during play recorded whatever the counter
 * happened to hold mid-round, which is much too low; sampling across the
 * unrecognised frames between the board and the score page, which is what this
 * did before, straddled the payout and so caught the counter wherever it had got
 * to when a frame happened to be readable.
 *
 * The frame is taken here rather than handed down from the detection: the
 * matcher works off a third-size JPEG, which no digit survives. This is a fresh
 * full-quality crop of the counter row alone, and the screen it is cropped from
 * is the one the detection just named -- the level-up panel stands for seconds.
 *
 * The counter only climbs within a round, so the highest confident read wins.
 * There is deliberately no ceiling on how far it may jump between reads: a
 * fever payout routinely more than doubles a small total in one step, and an
 * earlier version that rejected such jumps as implausible would latch onto the
 * value held when the first big chain landed and refuse everything after it.
 */
Tsum.prototype.sampleBaseCoins = function() {
  if (!this.trackRoundStats || !this.roundStartedAt || coinTargetSkipsStats(this)) {
    return;
  }
  this.baseCoinReads++;
  // The whole counter row, because a game carrying medals draws a medal count
  // to the left of the coins. Coins are the last field either way; the medal
  // count is read only to know where they end up, since the tally the round
  // finishes on is where `medals` is measured.
  const fields = this.readStatsNumbers(StatsRegions.baseCounters);
  const value = fields === null ? null : fields[fields.length - 1];
  if (value === null || value < 0) {
    // The frame worth keeping for a coin figure that will not read is this one,
    // not the score page the round ends on -- so it is saved here rather than
    // with the other two fields in finishRoundStats. Reads only ever climb, so
    // testing for equality is also what makes this once per round.
    if (this.baseCoinHits === 0 && this.baseCoinReads === StatsBaseCoinShotAfter) {
      this.saveStatsDebugShot('base');
    }
    return;
  }
  this.baseCoinHits++;
  if (value > this.roundBaseCoins) {
    this.roundBaseCoins = value;
  }
};

/** `{unknown: 12, TsumLevelUp: 4}` as `unknown x12, TsumLevelUp x4`, commonest first. */
function statsPageTally(seen: {[page: string]: number}): string {
  const names: string[] = [];
  for (const page in seen) {
    names.push(page);
  }
  names.sort(function(a, b) { return seen[b] - seen[a]; });
  const parts: string[] = [];
  for (let i = 0; i < names.length; i++) {
    parts.push(names[i] + ' x' + seen[names[i]]);
  }
  return parts.length === 0 ? 'nothing' : parts.join(', ');
}

/**
 * Poll until the score page is up *and* done animating, or the budget runs out.
 *
 * Both conditions, because the page arrives counting its numbers up from zero
 * and only puts its buttons out when that finishes -- so "the score page is on
 * screen" is not yet "the score page is showing the round's score".
 *
 * The count-up is not sat through: a tap on the tally skips it, and the game
 * draws the final figures with the button row at once. The tap is not this
 * loop's -- `dismiss.tallyCountUp` (pageHandlers.ts) fires inside `detect` on
 * every look that names the tally, whoever is looking and whether or not stats
 * are on -- so what is left here is to read `tallyRow` after each look and
 * count the taps for the record. Only a look that named the tally is tapped,
 * never the panels that stand over it: those are cleared by their own dismiss
 * handlers, and a tally uncovered still counting is tapped on the look after.
 *
 * One window at a time rather than one budget for the lot. Arriving and counting
 * up are two waits for two different things, and a round whose post-round panels
 * ran long used to hand the count-up whatever the arrival had left -- often
 * nothing. `StatsScorePageMaxWaitMs` is what bounds the renewals.
 *
 * This is a *wait*, not a navigation: its looks carry no goal, so the
 * navigate band is silent and the only handlers that can clear the screen are
 * the guard and dismiss bands. That is deliberate -- `nav.move.unknown` taps
 * blind, and on this screen a blind tap can land on Play and start another
 * round -- but it does mean anything standing in front of the tally has to have
 * a dismiss handler of its own, or this loop just watches it until the budget
 * runs out. The failure log below is what says which screen that was.
 *
 * The other thing tapped blind is an unreadable screen *after* the tally has
 * been seen -- something standing in front of a tally that already arrived.
 * That is an event's result overlay, drawn in the event's own colours, so there
 * is no fingerprint to keep current from one event to the next; what holds is
 * that every one so far advances on any tap. The same spot is inert on the
 * tally and on the panels that share its moment, and the window is renewed
 * while the tapping goes on, since the loop is then acting rather than
 * watching; `StatsScorePageMaxWaitMs` bounds it as before. Once the taps change
 * nothing (`StatsStuckTaps`) the user is asked to direct the device instead
 * (`directUnknownPage`), the clock held while they do; with no one to ask, the
 * wait gives up there. The count-up tap renews nothing: the window it runs in
 * is the count-up's own.
 *
 * The polling also drives `record.baseCoins`, which reads the coin counter off
 * the level-up panel this loop passes through on the way.
 */
Tsum.prototype.waitForScorePage = function() {
  const startedAt = Date.now();
  // Moved on by the time a direction request takes (below).
  let hardDeadline = startedAt + StatsScorePageMaxWaitMs;
  let deadline = startedAt + StatsScorePageWaitMs;
  // What the wait actually looked at. An empty score column is otherwise
  // indistinguishable between "the tally never came", "something was parked in
  // front of it" and "it came but never finished counting up", and those want
  // three different fixes.
  let sawTally = false;
  // When the tally was first seen, for the record of how long its count-up ran.
  let tallyAt = 0;
  // The overlay taps: when the last went out, and how many. The count-up taps
  // are `dismiss.tallyCountUp`'s, counted per round in `tallySkipTaps` -- the
  // play loop's own looks at the tally usually send the first, before this.
  let lastTapAt = 0;
  let taps = 0;
  // The grid read before the last overlay tap, how many taps in a row have left
  // it unchanged, and whether that reached `StatsStuckTaps`.
  let tapFrame: Color[] | null = null;
  let stillTaps = 0;
  let stuck = false;
  // The last page read, so a bingo card mid-animation is tapped off its cells.
  let lastKnown = PageName.Unknown;
  let sawBingo = false;
  const seen: {[page: string]: number} = {};
  while (this.isRunning && Date.now() < deadline && Date.now() < hardDeadline) {
    const lookAt = Date.now();
    const page = gPages.detect(1, 600);
    seen[page] = (seen[page] || 0) + 1;
    if (page !== PageName.Unknown) {
      tapFrame = null;
      stillTaps = 0;
      stuck = false;
      lastKnown = page;
    }
    if (page === PageName.BingoCard && !sawBingo) {
      sawBingo = true;
      hardDeadline += StatsBingoMaxWaitMs - StatsScorePageMaxWaitMs;
    }
    if (page === PageName.ScorePage) {
      if (!sawTally) {
        sawTally = true;
        tallyAt = Date.now();
        // Arrived, so whatever the arrival cost is spent and the count-up starts
        // its own window here. Set once, not on every look: renewing it while
        // the tally is up would turn "the buttons never came" into the full
        // `StatsScorePageMaxWaitMs`, and that failure is worth reporting early.
        deadline = Date.now() + StatsScorePageWaitMs;
      }
      // `record.tallyRow` read the row off this look's frame, and if the count
      // was still running `dismiss.tallyCountUp` has tapped it on already.
      if (this.tallyRow.buttons) {
        if (this.tallySkipTaps > 0) {
          // How long the row took from the tally's arrival says whether the
          // taps cut the count-up short or it ran its course regardless.
          logInfo(Log.Stats.TallySkipped, 'Tapped the tally through its count-up', {
            taps: this.tallySkipTaps,
            sinceTallyMs: Date.now() - tallyAt,
          });
        }
        return true;
      }
    } else if (preTallyPages().indexOf(page) !== -1) {
      // The game is still working through the end of the round, so the tally is
      // not late -- it is not due yet. The dismiss band cleared whichever of
      // these takes a tap inside the detection above; what is left here is the
      // window, which starts again from that. Spending it on these is what left
      // rows with no score or coins in them.
      deadline = Date.now() + StatsScorePageWaitMs;
    } else if (page === PageName.Unknown && sawTally) {
      // Something the table does not know is in front of a tally that has
      // already arrived. With an event card active that is the event's result
      // overlay, and after it is tapped away the ~15s walk of the event's token
      // along its area path. Neither is fingerprinted: both are drawn in each
      // event's own art, and a fingerprint would be stale by the next event.
      // What holds across events is that the overlay advances on any tap, so a
      // spot that is inert on the tally is tapped at an interval until a page
      // this loop knows is back. Renewing on `Unknown` is refused everywhere
      // else in this loop; here the loop is acting rather than watching, and
      // `StatsScorePageMaxWaitMs` still bounds it. Once taps change nothing
      // (`StatsStuckTaps`) the user is asked instead.
      if (this.touchedAt >= lookAt) {
        // A handler in the look acted on it (an add-on's event screen): no
        // blind tap on top, and the stuck count starts over.
        tapFrame = null;
        stillTaps = 0;
        stuck = false;
        lastTapAt = Date.now();
      } else if (stuck) {
        // Ask the user to direct the device off it, with this wait's clock held
        // meanwhile: after Continue the tally is still there to read. False --
        // no director, no answer, a screen still moving -- gives up.
        const askedAt = Date.now();
        if (!this.directUnknownPage()) {
          break;
        }
        hardDeadline += Date.now() - askedAt;
        // Another screen now: tap that one as usual. The same one is asked again.
        const frame = screenSettleSample(this);
        if (tapFrame !== null && screenSettleMoved(tapFrame, frame) > ScreenSettle.maxMoved) {
          stuck = false;
          stillTaps = 0;
          tapFrame = frame;
        }
      } else if (Date.now() - lastTapAt >= StatsUnknownTapMs) {
        if (taps === 0) {
          logInfo(Log.Stats.TallyCovered,
            'A screen the table does not know is over the tally; tapping it away');
        }
        // The same grid as before the last tap: it did nothing, and nothing
        // has moved since.
        const frame = screenSettleSample(this);
        stillTaps = tapFrame !== null && screenSettleMoved(tapFrame, frame) <= ScreenSettle.maxMoved
          ? stillTaps + 1 : 0;
        tapFrame = frame;
        if (stillTaps >= StatsStuckTaps) {
          stuck = true;
        } else {
          this.tap(lastKnown === PageName.BingoCard ? Page.BingoCard.back! : StatsBlindTapSpot);
          lastTapAt = Date.now();
          taps++;
        }
      }
      deadline = Date.now() + StatsScorePageWaitMs;
    }
    this.sleep(250);
  }
  if (this.isRunning) {
    // One record instead of three lines that only meant anything read together.
    logWarn(Log.Stats.ScorePageGaveUp, stuck
      ? 'Gave up on the score page: taps do not move the screen over the tally, '
        + 'and no one directed it'
      : sawTally
      ? 'Gave up on the score page: the tally showed but never put its buttons out'
      : 'Gave up on the score page: the tally never showed -- a screen above with no '
        + 'dismiss handler will sit there for the whole budget', {
      waitedSec: +((Date.now() - startedAt) / 1000).toFixed(1),
      sawTally: sawTally,
      // Which deadline ran out: the window on one wait, or the cap on all of
      // them. The second means the post-round screens kept renewing it, so the
      // fix is there rather than in the window's length.
      cappedOut: Date.now() >= hardDeadline,
      // Neither: `StatsStuckTaps` taps in a row changed nothing, and the user
      // could not be asked or did not answer.
      stuck: stuck,
      skipTaps: this.tallySkipTaps,
      blindTaps: taps,
      pagesSeen: statsPageTally(seen),
      trail: gPages.trail(8),
    });
  }
  return false;
};

/**
 * Called once the play loop has left the game. Writes a row only for a round
 * that actually ended -- the loop also exits when the script is stopped, and
 * that is not a round anyone played.
 *
 * The round stays open until the row is written, which is what `sampleBaseCoins`
 * tests for: the level-up panel it reads the coin counter off is shown *after*
 * the play loop has broken out, so this function's own wait for the score page
 * is what the counter is read during. Zeroing the round here rather than at the
 * end used to discard every one of those reads, and with them the whole
 * base_coins column.
 */
Tsum.prototype.finishRoundStats = function() {
  const startedAt = this.roundStartedAt;
  const endedAt = this.roundEndedAt;
  // Cleared on every way in: `lastRound` describes the round that just ended,
  // and the caller's `round.end` reads null as "nothing was read".
  this.lastRound = null;
  // A Coin Target round is a mission's figure, not normal play: no row.
  const coinTarget = coinTargetSkipsStats(this);
  if (coinTarget && this.trackRoundStats && startedAt && endedAt) {
    logInfo(Log.Stats.SkippedCoinTarget, { target: this.coinTarget });
  }
  if (!this.trackRoundStats || coinTarget || !startedAt || !endedAt) {
    this.roundStartedAt = 0;
    this.roundEndedAt = 0;
    this.roundCoastedAt = 0;
    return;
  }
  try {
    let score: number | null = null;
    let finalCoins: number | null = null;
    let medals: number | null = null;
    const sawScorePage = this.waitForScorePage();
    // Measured before the score page is read, so it describes the window the
    // coin counter was sampled in rather than the whole of this function.
    const windowMs = Date.now() - endedAt;
    if (sawScorePage) {
      // `tallyRow` is the look `waitForScorePage` ended on: the finished tally.
      if (this.tallyRow.medals) {
        [score, medals, finalCoins] = this.readSettledStatsNumbers(
          [StatsRegions.score, StatsRegions.finalMedals, StatsRegions.finalCoinsMedals]);
      } else {
        // No medals row is the game saying none were earned, which is a zero
        // rather than a gap -- unlike the fields below it, this one is not
        // missing, it is absent.
        medals = 0;
        [score, finalCoins] = this.readSettledStatsNumbers(
          [StatsRegions.score, StatsRegions.finalCoins]);
      }
    }
    // No `else` log: waitForScorePage has already said what it saw and why it
    // gave up, which is more than "it did not work" could be.
    const baseCoins = this.roundBaseCoins >= 0 ? this.roundBaseCoins : null;
    // How often the counter was legible, and whether the screen it is read off
    // showed up at all, is the thing to look at when the coin figure comes out
    // wrong -- so say it every round rather than only on failure. No reads at
    // all means the level-up panel never fingerprinted, which is a different
    // problem from a panel that was there and would not read.
    logInfo(Log.Stats.CoinCounter, 'Coin counter reads off the level-up screen', {
      hits: this.baseCoinHits,
      reads: this.baseCoinReads,
      windowSec: +(windowMs / 1000).toFixed(1),
    });
    const missing: string[] = [];
    if (score === null) {
      missing.push('score');
    }
    if (finalCoins === null) {
      missing.push('coins');
    }
    if (medals === null) {
      missing.push('medals');
    }
    // Only the two score-page fields: the score page is what is on screen now,
    // so it is the right frame for those and the wrong one for the counter,
    // whose own shot was taken back on the level-up panel by `sampleBaseCoins`.
    if (missing.length > 0) {
      this.saveStatsDebugShot(missing.join('+'));
    }
    const seconds = Math.round((this.roundPlayedUntil() - startedAt) / 1000);
    // What the caller's `round.end` carries. Set before the write, so a write
    // that throws still leaves the figures that were read.
    this.lastRound = {
      seconds: seconds,
      score: score,
      baseCoins: baseCoins,
      finalCoins: finalCoins,
      medals: medals,
    };
    this.writeRoundStats(new Date(), seconds, score, baseCoins, finalCoins, medals);
    // Add-ons that read the score page do it now, before anything taps it away.
    if (sawScorePage) {
      gapAddonsRoundStats(this, this.lastRound);
    }
    // The Quick Bar's running average, off the same two figures the row carries.
    // A missing one is left out of its own total rather than counted as zero --
    // see `RunCoinTally`.
    this.runCoins.rounds++;
    if (baseCoins !== null) {
      this.runCoins.baseRounds++;
      this.runCoins.baseTotal += baseCoins;
      // -1 is "nothing yet", so the first round sets both ends rather than
      // being compared against a sentinel that would win every minimum.
      if (this.runCoins.baseMin < 0 || baseCoins < this.runCoins.baseMin) {
        this.runCoins.baseMin = baseCoins;
      }
      if (baseCoins > this.runCoins.baseMax) {
        this.runCoins.baseMax = baseCoins;
      }
    }
    if (finalCoins !== null) {
      this.runCoins.finalRounds++;
      this.runCoins.finalTotal += finalCoins;
    }
    if (medals !== null) {
      this.runCoins.medalRounds++;
      this.runCoins.medalTotal += medals;
      if (this.runCoins.medalMin < 0 || medals < this.runCoins.medalMin) {
        this.runCoins.medalMin = medals;
      }
      if (medals > this.runCoins.medalMax) {
        this.runCoins.medalMax = medals;
      }
    }
    // Last, after the add-ons have read the score page: once a UTC day, the
    // shots of days already over go into their zip.
    statsZipOldShots(this.devicePath + '/' + Config.statsDir, new Date());
  } finally {
    // Closes the round for `sampleBaseCoins`, so nothing on the way back out to
    // the friend page can add to a figure that has already been written.
    this.roundStartedAt = 0;
    this.roundEndedAt = 0;
    this.roundCoastedAt = 0;
  }
};

// 'YYYYMMDD-HHMMSS' in UTC, for debug shot filenames.
function statsFileStamp(date: Date): string {
  function pad(n: number): string {
    return (n < 10 ? '0' : '') + n;
  }
  return date.getUTCFullYear() + pad(date.getUTCMonth() + 1) + pad(date.getUTCDate())
    + '-' + pad(date.getUTCHours()) + pad(date.getUTCMinutes()) + pad(date.getUTCSeconds());
}

/**
 * Drops the whole screen into stats/ whenever a round's numbers could not
 * be read, named for the fields that failed, so an empty cell can be looked at
 * instead of guessed about. Full resolution and PNG rather than JPEG: the point
 * is to be able to re-measure a region or re-cut a digit template from it.
 */
Tsum.prototype.saveStatsDebugShot = function(tag) {
  if (this._statsDebugShots >= StatsMaxDebugShots) {
    return;
  }
  this._statsDebugShots++;
  const path = this.devicePath + '/' + Config.statsDir
    + '/unread-' + tag + '-' + statsFileStamp(new Date()) + '.png';
  let img: NativeImage | null = null;
  try {
    img = this.dialogScreenshot(this.originScreenWidth, this.originScreenHeight);
    saveImage(img, path);
    logWarn(Log.Stats.UnreadShotSaved, 'Could not read a stats number; saved a screenshot', {
      unread: tag.split('+'),
      path: path,
      shot: this._statsDebugShots,
      maxShots: StatsMaxDebugShots,
      lastShot: this._statsDebugShots === StatsMaxDebugShots,
    });
  } catch (e) {
    logWarn(Log.Stats.ShotSaveFailed, 'Could not save the stats screenshot',
      { path: path, errorText: '' + e });
  } finally {
    if (img != null) {
      releaseImage(img);
    }
  }
};

/** The shots this file leaves in stats/, and the UTC day in their stamp. */
const StatsShotName = /^(?:unread|mytsum)-.*-(\d{8})-\d{6}\.png$/;

/** The UTC day swept clean (`statsZipOldShots`), and failed tries at the current one. */
var gStatsZipDay = '';
var gStatsZipTries = 0;
/** Failed sweeps a day before it waits for the next one. */
const StatsZipMaxTries = 3;

/**
 * Moves the shots of every finished UTC day into stats/screenshots-<YYYYMMDD>.zip
 * and removes the PNGs; today's stay loose so they can be looked at as they come.
 * A day already zipped (another run, or another emulator on a shared folder)
 * gets `-2`, `-3`. A failed sweep is tried again after the next round, up to
 * `StatsZipMaxTries` a day. Needs the host's `zipFiles`; without it the PNGs stay.
 * Level 1: PNGs barely deflate, and 1 was both smaller and faster than 6 on them.
 */
function statsZipOldShots(dir: string, now: Date): void {
  const today = statsFileStamp(now).substring(0, 8);
  if (today === gStatsZipDay || typeof zipFiles !== 'function') {
    return;
  }
  let failed = false;
  try {
    const names = listDir(dir);
    const byDay = new Map<string, string[]>();
    for (const name of names) {
      const m = StatsShotName.exec(name);
      if (m !== null && m[1] < today) {
        const files = byDay.get(m[1]) || [];
        files.push(dir + '/' + name);
        byDay.set(m[1], files);
      }
    }
    for (const [day, files] of byDay) {
      let zip = 'screenshots-' + day + '.zip';
      for (let n = 2; names.indexOf(zip) >= 0; n++) {
        zip = 'screenshots-' + day + '-' + n + '.zip';
      }
      // All or nothing, so a PNG is only removed once it is in a zip.
      const written = zipFiles(dir + '/' + zip, files, 1);
      if (written !== files.length) {
        failed = true;
        logWarn(Log.Stats.ShotsNotZipped, 'Could not zip a day of stats screenshots; left as they are',
          { day: day, files: files.length, zip: zip, written: written });
        continue;
      }
      for (const file of files) {
        removeFile(file, false);
      }
      logInfo(Log.Stats.ShotsZipped, 'Zipped a day of stats screenshots',
        { day: day, files: files.length, zip: zip });
    }
  } catch (e) {
    failed = true;
    logWarn(Log.Stats.ShotsNotZipped, 'Could not zip the stats screenshots',
      { errorText: '' + e });
  }
  gStatsZipTries = failed ? gStatsZipTries + 1 : 0;
  if (!failed || gStatsZipTries >= StatsZipMaxTries) {
    gStatsZipDay = today;
    gStatsZipTries = 0;
  }
}

function statsSkillName(skillType: SkillType | undefined | null): string {
  const name = String(skillType === undefined || skillType === null ? '' : skillType)
    .replace(/[^A-Za-z0-9_.-]/g, '_');
  return name === '' ? 'unknown_skill' : name;
}

// ---------------------------------------------------------------------------
// Row identity
//
// Every row carries an `id` that no other row can repeat -- not across runs of
// the script, not across devices, not across players. It is the only thing a
// reader needs to drop duplicates: the same file handed to a spreadsheet twice,
// a row re-sent after a failed upload, or two players' files merged into one
// table. It is also what the remote stats API this file is headed for will key
// on, so a repeated id anywhere would silently lose somebody's round.
//
// It is minted at the whistle, by `beginRoundStats`, not when the row is
// written: it is the *round's* id, and every `round.*` event carries it so an
// events consumer fed by several emulators can tell one round's events apart
// from another's. The row is the same round, so it takes the same id.
//
// The shape is a UUIDv7: 48 bits of millisecond timestamp, then the tail.
// Time-first means ids sort by when the round was played, which is what a
// time-series store wants from a primary key, and the format is one every
// database and HTTP API already understands.
//
// The tail is deliberately NOT left to Math.random alone. QuickJS seeds its
// PRNG from the clock, so two phones that start the script in the same moment
// walk the same random sequence -- exactly the collision an id shared between
// players must not have. So the last group is a per-device tag (`statsDeviceTag`),
// and only the 24 bits in front of it are random. Two rows can then collide only
// if they came from the same device in the same millisecond, and one device
// plays rounds minutes apart.
// ---------------------------------------------------------------------------

// Beside the CSV, so a device keeps one identity even if the tag ever has to be
// invented rather than derived. Only the fallback derivation reads it -- see
// `statsDeviceTag`.
const StatsDeviceIdFile = 'device.id';

/** Worked out once per script run; the derivation costs a handful of shell calls. */
var gStatsDeviceTag = '';

/** `n` random hex characters. */
function statsRandomHex(digits: number): string {
  let out = '';
  for (let i = 0; i < digits; i++) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out;
}

/** `value` as exactly `digits` hex characters, zero-padded, trimmed from the left. */
function statsHexPad(value: number, digits: number): string {
  let hex = Math.floor(value).toString(16);
  while (hex.length < digits) {
    hex = '0' + hex;
  }
  return hex.substring(hex.length - digits);
}

/**
 * FNV-1a, 32 bits, as 8 hex characters. The multiply is written as shifted adds
 * because the 32-bit product overflows what a double holds exactly.
 */
function statsHash32(text: string, basis: number): string {
  let h = basis >>> 0;
  for (let i = 0; i < text.length; i++) {
    h = (h ^ text.charCodeAt(i)) >>> 0;
    h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
  }
  return statsHexPad(h, 8);
}

/**
 * 48 bits of hash over `text`, as 12 hex characters.
 *
 * Two passes over differently salted input rather than one 32-bit hash widened:
 * the halves have to be independent, or the tag is really only 32 bits wide and
 * a few thousand devices would start colliding by the birthday bound.
 */
function statsHash48(text: string): string {
  return statsHash32(text, 0x811c9dc5).substring(2)
    + statsHash32('gap.tsum.stats/' + text, 0x9e3779b1).substring(2);
}

/**
 * A stable 12-hex tag for this device.
 *
 * The host's `getDeviceId()`: it is the id that names the host's log file
 * (`logs/script-<id>.log`) and the device in the event stream, so a row, the
 * log it came from and the events it fired agree on which device that was. It
 * is also the only derivation that tells two emulator instances apart when
 * they share one host folder as their script root -- which MuMu does by
 * default.
 *
 * The cached file is the fallback for a host that somehow answers nothing, and
 * the random tag for the first run of one: invented once, then kept, so the
 * rows a device has already sent keep agreeing with the ones it sends next.
 */
function statsDeviceTag(devicePath: string): string {
  if (gStatsDeviceTag !== '') {
    return gStatsDeviceTag;
  }
  const hostId = (getDeviceId() || '').replace(/[^0-9a-f]/g, '');
  if (hostId.length === 12) {
    gStatsDeviceTag = hostId;
    return gStatsDeviceTag;
  }
  const path = devicePath + '/' + Config.statsDir + '/' + StatsDeviceIdFile;
  let saved = '';
  try {
    saved = (readFile(path) || '').replace(/[^0-9a-f]/g, '');
  } catch (e) {
    saved = '';
  }
  if (saved.length === 12) {
    gStatsDeviceTag = saved;
    return gStatsDeviceTag;
  }
  gStatsDeviceTag = statsRandomHex(12);
  try {
    writeFile(path, gStatsDeviceTag + '\n');
  } catch (e) {
    logWarn(Log.Stats.DeviceIdUnsaved, 'Could not save the stats device id',
      { path: path, errorText: '' + e });
  }
  return gStatsDeviceTag;
}

/**
 * A UUIDv7 from its three parts: 48 bits of timestamp, 7 hex characters of
 * `tail`, and the 48-bit device tag. The version nibble (7) and the variant
 * nibble (8-b) are fixed by the format, so the tail fills the six free hex
 * characters around them and its last character picks the variant.
 */
function statsUuidV7(ms: number, tail: string, deviceTag: string): string {
  const time = statsHexPad(ms, 12);
  const variant = '89ab'.charAt(parseInt(tail.charAt(6), 16) & 3);
  return time.substring(0, 8) + '-' + time.substring(8, 12)
    + '-7' + tail.substring(0, 3)
    + '-' + variant + tail.substring(3, 6)
    + '-' + deviceTag;
}

/** The id for a round started at `date` on this device. */
function statsRowId(date: Date, deviceTag: string): string {
  return statsUuidV7(date.getTime(), statsRandomHex(7), deviceTag);
}

/** Milliseconds for a `statsTimestamp` string, read as UTC; 0 when it cannot be read. */
function statsParseTimestamp(text: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(text || '');
  if (m === null) {
    return 0;
  }
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

/**
 * An id for a row written before the column existed, filled in the one time the
 * file is rewritten to add it.
 *
 * The tail is a digest of the row's own text rather than randomness, so the same
 * historical round always resolves to the same id no matter what rebuilds it --
 * which is what a dedupe key has to promise. Two rows identical in every field
 * therefore share an id, and that is correct: identical fields include the
 * timestamp, and one device cannot play two rounds in the same second.
 */
function statsBackfillId(fields: string[], datetime: string, deviceTag: string): string {
  return statsUuidV7(statsParseTimestamp(datetime),
    statsHash32(fields.join(','), 0x811c9dc5).substring(1), deviceTag);
}

// 'YYYY-MM-DD HH:MM:SS' in UTC, so rows written on different devices sort and
// group against each other without anyone having to know where they were played.
function statsTimestamp(date: Date): string {
  function pad(n: number): string {
    return (n < 10 ? '0' : '') + n;
  }
  return date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate())
    + ' ' + pad(date.getUTCHours()) + ':' + pad(date.getUTCMinutes()) + ':' + pad(date.getUTCSeconds());
}

function statsCell(value: number | null): string {
  return value === null ? '' : String(value);
}

/** Quotes a value only when CSV requires it. */
function statsCsvField(value: string | number | undefined): string {
  const text = value === undefined || value === null ? '' : String(value);
  if (text.indexOf(',') < 0 && text.indexOf('"') < 0 && text.indexOf('\n') < 0 && text.indexOf('\r') < 0) {
    return text;
  }
  return '"' + text.split('"').join('""') + '"';
}

/** Splits one CSV line, honouring quotes and doubled quotes inside them. */
function statsParseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line.charAt(i);
    if (quoted) {
      if (c !== '"') {
        field += c;
      } else if (line.charAt(i + 1) === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      fields.push(field);
      field = '';
    } else {
      field += c;
    }
  }
  fields.push(field);
  return fields;
}

// Splitting the file on newlines is only safe because nothing written here ever
// contains one: timestamps, numbers, true/false and a skill name that has been
// through statsSkillName. Keep it that way and quoted multi-line fields never
// have to be dealt with.
function statsSplitLines(text: string): string[] {
  const lines: string[] = [];
  if (!text) {
    return lines;
  }
  const raw = text.split('\n');
  for (let i = 0; i < raw.length; i++) {
    let line = raw[i];
    if (line.charAt(line.length - 1) === '\r') {
      line = line.substring(0, line.length - 1);
    }
    if (line !== '') {
      lines.push(line);
    }
  }
  return lines;
}

function statsCsvRow(columns: string[], values: StatsRow): string {
  const fields: string[] = [];
  for (let i = 0; i < columns.length; i++) {
    fields.push(statsCsvField(values[columns[i]]));
  }
  return fields.join(',');
}

/**
 * The file's new contents: whatever rows it already held, plus this one, under
 * a header that is the union of the columns it was written with and the ones
 * this build writes.
 *
 * Columns are only ever appended, never reordered or dropped, so rows written
 * by an older build keep their values and a column since removed from the code
 * just goes empty from here on. Without this, adding a setting would shift
 * every column in the file along by one and quietly invalidate every round
 * collected before the change -- which is the whole point of the file.
 *
 * The rewrite is also where rows from before the `id` column get one, so a file
 * that has been collecting rounds for months can still be uploaded whole rather
 * than from the day of this build onwards.
 */
function statsCsvDocument(existing: string, columns: string[], values: StatsRow,
                          deviceTag: string): string {
  const lines = statsSplitLines(existing);
  const header = lines.length > 0 ? statsParseCsvLine(lines[0]) : columns.slice();
  const merged = header.slice();
  for (let i = 0; i < columns.length; i++) {
    let known = false;
    for (let j = 0; j < merged.length; j++) {
      if (merged[j] === columns[i]) {
        known = true;
        break;
      }
    }
    if (!known) {
      merged.push(columns[i]);
    }
  }
  // merged starts as a copy of header and only grows, so equal lengths mean
  // the file already has every column -- the usual case, and one that does not
  // need the rows on disk touched at all.
  if (lines.length > 0 && merged.length === header.length) {
    return lines.join('\n') + '\n' + statsCsvRow(merged, values) + '\n';
  }
  const out = [statsCsvRow(merged, statsIdentityRow(merged))];
  for (let r = 1; r < lines.length; r++) {
    const old = statsParseCsvLine(lines[r]);
    const mapped: StatsRow = {};
    for (let c = 0; c < header.length && c < old.length; c++) {
      mapped[header[c]] = old[c];
    }
    if (!mapped[StatsIdColumn]) {
      mapped[StatsIdColumn] = statsBackfillId(old, String(mapped.datetime || ''), deviceTag);
    }
    out.push(statsCsvRow(merged, mapped));
  }
  out.push(statsCsvRow(merged, values));
  return out.join('\n') + '\n';
}

/** Maps each column name to itself, so the header goes out the same way rows do. */
function statsIdentityRow(columns: string[]): StatsRow {
  const row: StatsRow = {};
  for (let i = 0; i < columns.length; i++) {
    row[columns[i]] = columns[i];
  }
  return row;
}

/** A setting as the CSV should carry it: switches as true/false, blank if unset. */
function statsSettingValue(settings: Settings | undefined, key: keyof Settings): string {
  if (!settings) {
    return '';
  }
  const value = settings[key];
  if (value === undefined || value === null) {
    return '';
  }
  if (value === true) {
    return 'T';
  }
  if (value === false) {
    return 'F';
  }
  return String(value);
}

Tsum.prototype.writeRoundStats = function(date, seconds, score, baseCoins, finalCoins, medals) {
  // The snapshot, not the live object: every settings column on this row --
  // `skill_type` included -- says what the round was played under, however many
  // times the Quick Bar has been touched since. The fallback covers a row
  // written without a round having been opened, which nothing does today.
  const settings = this.roundSettings || this.settings;
  const skill = statsSkillName(settings ? settings.skillType : this.skillType);
  // Split by day, never by skill: the comparisons the file exists for cut
  // across skills, and `skill_type` is a column to group by.
  const path = this.devicePath + '/' + Config.statsDir + '/' + statsFileName(date);
  const columns: string[] = (StatsBaseColumns as string[]).concat(StatsSettingColumns);
  const deviceTag = statsDeviceTag(this.devicePath);
  const values: StatsRow = {
    // The id the round opened with, so this row and the `round.*` events that
    // announced it carry one identity. Minted here only for a call made outside
    // a round, which nothing does today.
    id: this.roundUid || statsRowId(date, deviceTag),
    datetime: statsTimestamp(date),
    // Substituted into the bundle at build time; see ScriptVersion in data.ts.
    script_version: ScriptVersion,
    skill_type: skill,
    // Read on the pre-round screen, well before this row exists; see
    // identifyMyTsum(). Empty rather than guessed when nothing matched.
    tsum: this.myTsum,
    build: this.gameBuild(),
    duration_seconds: seconds,
    score: statsCell(score),
    base_coins: statsCell(baseCoins),
    final_coins: statsCell(finalCoins),
    medals: statsCell(medals)
  };
  for (let i = 0; i < StatsSettingColumns.length; i++) {
    values[StatsSettingColumns[i]] = statsSettingValue(settings, StatsSettingColumns[i]);
  }
  try {
    // The engine has no append, so the file is read back and rewritten. A
    // row is a couple of hundred bytes and a day holds a few hundred rows, so
    // the rewrite stays small however long the script has been collecting.
    const existing = readFile(path);
    writeFile(path, statsCsvDocument(existing, columns, values, deviceTag));
    logInfo(Log.Stats.RoundWritten, 'Wrote a round to the stats CSV', {
      id: values.id,
      datetime: values.datetime,
      durationSec: seconds,
      score: score,
      baseCoins: baseCoins,
      finalCoins: finalCoins,
      medals: medals,
      skill: skill,
      tsum: this.myTsum,
      path: path,
    });
    this.banner('Round stats saved!', 2000);
    // Share round stats, if on and due. Never throws.
    roundShareAfterRow(this);
  } catch (e) {
    logError(Log.Stats.WriteFailed, 'Could not write the stats CSV',
      { path: path, errorText: '' + e });
  }
};
