// ===========================================================================
// Box Buying -- buying boxes in the Tsum Tsum Store.
//
// Navigate to the store, open the box the settings name, press its 1-Time or
// 10-Time purchase, confirm, tap through the reveals, and go round again. It
// ends on the game's own signals -- the purchase buttons turning blue ("Sold
// Out"), "Not enough Coins!", or the 10-Time button refused because the box is
// almost sold out -- and on its own purchase limit, which is there because none
// of those is something a chore that spends the player's coins may rely on
// arriving (DRIVING_SCREENS.md § 8).
//
// The Pick-Up Capsule goes through the same flow as a box. It shares the
// store's limited-time tab with the Select Box -- the tab's icon says which is
// on sale (`BoxStore.capsuleIcon`) -- draws a 1-Time button only, and its own
// confirmation (`Page.ConfirmPurchaseCapsulePage`, under the box dialog's
// name). What the reveal loop taps through differs: "TAP! OPEN!", the machine
// turning for up to ~9s, and then either the reveal card a box ends on or,
// for a prize that is an item, the game's GET! dialog (`EventGift`) -- also
// what a capsule whose tsums are all maxed pays out, as a Premium Ticket. The last
// capsule adds one more: "Last Prize!" over the store, the same dialog under
// another title (`EventGift`'s `lastPrize` configuration), closed the same
// way. The store then draws the capsule sold out -- ribbon on the tab, blue
// button -- and the next pass ends the sweep on it as it would on a box.
//
// The refusal is a toast, not a blue button: the store keeps the 10-Time button
// gold once the box holds fewer than ten and answers a press with "You can't
// use 10-Time Purchases" (`Page.BoxTenTimeRefused`). What the sweep does then is
// the size setting's call (`BoxPurchaseSize`): `Ten` ends it there, and
// `TenThenOne` drops to the 1-Time button for the rest of the box.
//
// **Rubies are never spent.** The "Not enough Coins!" dialog offers to trade
// them, and this sweep presses Cancel and stops. So does `dismiss.notEnoughCoins`
// (pageHandlers.ts) wherever else the dialog turns up, and the `Page` entry
// points both its anchors at Cancel so no generic mover can press the other
// button either.
//
// The screen geometry -- the tab row, the buttons, where a reveal is tapped --
// is `BoxStore` in data.ts, with what was measured and why.
//
// `awaitPage` is borrowed from levelCap.ts, which is what its `event` parameter
// is for: a timeout here is filed as `Log.Box.PageMissed` rather than under the
// sweep the wait was written for.
// ===========================================================================

/** Purchases in one sweep when the setting is missing or nonsense. */
const BuyBoxDefaultMax = 10;
/** Hard ceiling on one sweep, whatever the setting says. Each purchase costs coins. */
const BuyBoxMaxPurchases = 50;
/** Failed purchases in a row before the sweep gives up rather than retrying. */
const BuyBoxMaxMisses = 3;
/** How long each purchase's counter holds the banner, as the other chores' notices do. */
const BuyBoxBannerMs = 4000;
/** How long the purchase confirmation gets to open after the button that asks for it. */
const BuyBoxDialogWaitMs = 6000;
/** How long the store gets to come back after a purchase, reveals and all. */
const BuyBoxRevealWaitMs = 90 * 1000;
/** How long the store gets to redraw when the sweep has to re-ground itself. */
const BuyBoxReturnWaitMs = 10 * 1000;
/**
 * How long the store's contents get to arrive after its frame is up.
 *
 * Not a `settleScreen` budget: the store is *still* while it loads, so there is
 * nothing for a settle to watch. This is the ceiling on reading for the content
 * itself instead (`awaitBoxTabs`), measured at ~1.5s on the reference device.
 */
const BuyBoxLoadWaitMs = 8000;
/** Between two looks while waiting on the store: its contents loading, or a dialog opening. */
const BuyBoxLoadPollMs = 250;
/** Captures per look inside the reveal loop, and their budget. One is enough to name a screen. */
const BuyBoxPeekMs = 500;
/**
 * Taps at `BoxStore.revealAdvance` between two looks.
 *
 * The reveals are the one part of this flow with nothing to read: ten cards that
 * each want a tap, and a capture between every one would cost more than the
 * taps do. Bursting is § 7's rule -- the capture is the expensive half -- and it
 * is safe here for § 4's reason: every screen the loop can be on without having
 * recognised it has dead space at that point.
 */
const BuyBoxRevealBurst = 4;
/** Rest between two taps of a burst, so the game registers them as separate taps. */
const BuyBoxRevealTapMs = 220;
// The four gates below are budgets for `settleScreen`, not durations: each ends
// as soon as the screen it names holds still. Sized generously, because a budget
// costs nothing on a device that does not need it (DRIVING_SCREENS.md § 5).
/** The store redrawing after a tab tap. */
const BuyBoxTabSettleMs = 2000;
/** The purchase confirmation arriving, or leaving after OK. */
const BuyBoxDialogSettleMs = 2000;
/** A reveal card finishing whatever the last burst started. */
const BuyBoxRevealSettleMs = 2500;
/** A panel closing back onto the store. */
const BuyBoxPanelSettleMs = 2500;

/** What ended the run of reveals a purchase started. */
const enum BoxReveals {
  /** The store is back: everything the purchase opened has been dismissed. */
  Done = 'done',
  /** "Not enough Coins!" -- cancelled, and the sweep is over. */
  NoCoins = 'noCoins',
  /** The budget ran out with something else on screen, or the run is stopping. */
  Stuck = 'stuck',
}

/**
 * The box tab row in one reading: how wide it is drawn, and which tab is open.
 *
 * Width comes off the two ends of the row, which the panel behind it shows
 * through only in the three-box layout. Both ends have to agree -- one on its
 * own would make a glyph or a badge drawn near an edge into a different layout,
 * and picking the wrong layout means tapping the wrong box.
 *
 * Null is "the row is not drawn yet", which is not the same answer as three
 * boxes and is why the selected tab is read here rather than separately: a
 * loading store reads the panel at both ends exactly as a three-box row does,
 * and only the gold tells them apart (`BoxStore`, src/data.ts). One capture
 * either way.
 *
 * A four-tab row also says which limited box its third slot holds: the
 * Pick-Up Capsule when its icon's red base reads at both `capsuleIcon` points,
 * the Select Box otherwise. A three-tab row's third slot is Happiness unless
 * its icon reads as one of those two: JP scrolls five boxes three at a time.
 * The icon is drawn the same whether the tab is open or not, so this reads off
 * the same capture as the rest.
 */
Tsum.prototype.readBoxTabs = function() {
  const img = this.screenshot();
  let panelEnds = 0;
  let gold = 0;
  let selected = -1;
  let tabs: number;
  let limited: BoxType | null = null;
  try {
    const ends = this.getColors(img, BoxStore.rowEnds);
    for (let i = 0; i < ends.length; i++) {
      if (isSameColor(BoxStore.panelColor, ends[i], BoxStore.tabDiff)) {
        panelEnds++;
      }
    }
    const centres = panelEnds === BoxStore.rowEnds.length ? BoxStore.tabX3 : BoxStore.tabX4;
    tabs = centres.length;
    const points: Coord[] = [];
    for (let i = 0; i < centres.length; i++) {
      points.push({x: centres[i], y: BoxStore.tabY});
    }
    const read = this.getColors(img, points);
    for (let i = 0; i < read.length; i++) {
      if (isSameColor(BoxStore.tabSelectedColor, read[i], BoxStore.tabDiff)) {
        gold++;
        selected = i;
      }
    }
    const four = tabs === BoxStore.order4.length;
    const icon = this.getColors(img, four ? BoxStore.capsuleIcon : BoxStore.icon3);
    let red = 0;
    let select = 0;
    for (let i = 0; i < icon.length; i++) {
      if (isSameColor(BoxStore.capsuleIconColor, icon[i], BoxStore.capsuleIconDiff)) {
        red++;
      }
      if (isSameColor(BoxStore.selectIconColors[i], icon[i], BoxStore.capsuleIconDiff)) {
        select++;
      }
    }
    if (red === icon.length) {
      limited = BoxType.Capsule;
    } else if (four || select === icon.length) {
      limited = BoxType.Select;
    }
  } finally {
    releaseImage(img);
  }
  logDebug(Log.Box.TabRead,
    {tabs: tabs, panelEnds: panelEnds, selected: selected, gold: gold, limited: limited});
  // Two gold tabs is a frame caught mid-repaint, and is no more a reading than
  // none is.
  return gold === 1 ? {tabs: tabs, selected: selected, limited: limited} : null;
}

/**
 * The tab row, once it is there.
 *
 * `settleScreen` cannot stand in for this: the store holds perfectly still while
 * its contents load, so the gate every other step uses passes at once on a
 * screen with no row on it (DRIVING_SCREENS.md § 5). Reading for the row itself
 * is the only wait that sees it.
 */
Tsum.prototype.awaitBoxTabs = function(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const row = this.readBoxTabs();
    if (row !== null) {
      return row;
    }
    if (!this.isRunning || Date.now() >= deadline) {
      return null;
    }
    this.sleep(BuyBoxLoadPollMs);
  }
}

/**
 * Put the store on `box`, and say whether it is there.
 *
 * Null means the store is not selling that box today, which is not a fault --
 * the limited-time slot is empty most of the time, and when it is filled it
 * holds the Select Box or the Pick-Up Capsule, not both -- and ends the sweep
 * quietly.
 *
 * The tab is confirmed by reading it back rather than by waiting: a tap that
 * lands while the panel above is still redrawing is swallowed by the animation
 * (DRIVING_SCREENS.md § 4), and on a screen being stayed on there is no
 * destination page to wait for instead. Tapping an already-selected tab is
 * skipped, which is the usual case between two purchases.
 */
Tsum.prototype.openBoxTab = function(box) {
  const row = this.awaitBoxTabs(BuyBoxLoadWaitMs);
  if (row === null) {
    logWarn(Log.Box.StoreLoading, 'The store did not finish loading', {box: box});
    return null;
  }
  const tabs = row.tabs;
  // The limited slot is `Select` (four tabs) or `Happiness` (three); the row
  // read off the icon which box is really there.
  const order = (tabs === 3 ? BoxStore.order3 : BoxStore.order4).slice();
  if (row.limited !== null) {
    order[BoxStore.limitedSlot] = row.limited;
  }
  let index = -1;
  for (let i = 0; i < order.length; i++) {
    if (order[i] === box) {
      index = i;
    }
  }
  if (index < 0) {
    logInfo(Log.Box.NotOffered, {box: box, tabs: tabs, limited: row.limited});
    return null;
  }
  if (row.selected === index) {
    return tabs;
  }

  const centres = tabs === 3 ? BoxStore.tabX3 : BoxStore.tabX4;
  for (let attempt = 0; attempt < BuyBoxMaxMisses && this.isRunning; attempt++) {
    this.tap({x: centres[index], y: BoxStore.tabTapY});
    this.settleScreen(BuyBoxTabSettleMs);
    const after = this.readBoxTabs();
    if (after !== null && after.selected === index) {
      logDebug(Log.Box.TabPicked, {box: box, tab: index, tabs: tabs});
      return tabs;
    }
  }
  logWarn(Log.Box.TabNotTaken, 'The store would not select that box',
    {box: box, tab: index, tabs: tabs});
  return null;
}

/**
 * Classify one purchase-button position: is a button drawn there, and can it be
 * pressed?
 *
 * Four samples across the flat band at the top of the button, and a majority
 * decides -- one point would be a coin flip on a frame caught mid-fade. Three
 * answers rather than two, because "no button here" is what tells the centred
 * single-button layout from the pair.
 */
Tsum.prototype.readBoxButtonAt = function(img, x) {
  const points: Coord[] = [];
  for (let i = 0; i < BoxStore.probeDx.length; i++) {
    points.push({x: x + BoxStore.probeDx[i], y: BoxStore.probeY});
  }
  const read = this.getColors(img, points);
  let available = 0;
  let soldOut = 0;
  for (let i = 0; i < read.length; i++) {
    if (isSameColor(BoxStore.availableColor, read[i], BoxStore.buttonDiff)) {
      available++;
    } else if (isSameColor(BoxStore.soldOutColor, read[i], BoxStore.buttonDiff)) {
      soldOut++;
    }
  }
  if (available >= BoxStore.buttonVotes) {
    return 'available';
  }
  return soldOut >= BoxStore.buttonVotes ? 'soldOut' : 'none';
}

/**
 * What the open box offers: where to tap for each purchase size, and whether
 * anything is sold out.
 *
 * All three positions are read because the layout is not fixed -- a box with
 * both sizes draws them side by side, one with only a 1-Time purchase draws it
 * centred over the gap between them. Which positions hold a button is what says
 * which layout was drawn, so nothing has to know in advance which box this is.
 */
Tsum.prototype.readBoxPurchase = function() {
  const img = this.screenshot();
  let pair, single;
  let one, ten;
  try {
    one = this.readBoxButtonAt(img, BoxStore.oneTimeX);
    ten = this.readBoxButtonAt(img, BoxStore.tenTimeX);
    single = this.readBoxButtonAt(img, BoxStore.onlyOneX);
  } finally {
    releaseImage(img);
  }
  pair = one !== 'none' || ten !== 'none';

  const offer: BoxPurchaseOffer = {
    oneTime: null,
    tenTime: null,
    soldOut: one === 'soldOut' || ten === 'soldOut' || single === 'soldOut'
  };
  if (single === 'available' && !pair) {
    offer.oneTime = {x: BoxStore.onlyOneX, y: BoxStore.tapY};
  } else {
    if (one === 'available') {
      offer.oneTime = {x: BoxStore.oneTimeX, y: BoxStore.tapY};
    }
    if (ten === 'available') {
      offer.tenTime = {x: BoxStore.tenTimeX, y: BoxStore.tapY};
    }
  }
  logDebug(Log.Box.ButtonsRead,
    {oneTime: one, tenTime: ten, single: single, soldOut: offer.soldOut});
  return offer;
}

/**
 * The purchase buttons, once they are there.
 *
 * Nothing at any of the three positions is the panel still loading rather than a
 * box with nothing to sell -- a box whose stock has gone keeps its buttons and
 * turns them blue -- so it is waited out for the reason the tab row is, instead
 * of being counted as a failed purchase. Returns the last reading either way, so
 * a store that never finishes is still described by what was on it.
 */
Tsum.prototype.awaitBoxPurchase = function(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const offer = this.readBoxPurchase();
    const drawn = offer.oneTime !== null || offer.tenTime !== null || offer.soldOut;
    if (drawn || !this.isRunning || Date.now() >= deadline) {
      return offer;
    }
    this.sleep(BuyBoxLoadPollMs);
  }
}

/**
 * Tap through everything one purchase put on screen, and stop when the store is
 * back.
 *
 * A 1-Time purchase opens the box, reveals one tsum and ends on that card's
 * Close; a 10-Time one shows ten reveals and then the tally, which has its own
 * Close. A purchase carrying a patch puts a "You got a Patch!" popup between
 * the reveals and the rest, with a Close of its own (`Page.BoxPatchPurchasedPage`,
 * under the reveal card's name). A capsule shows "TAP! OPEN!", turns for up to
 * ~9s, and ends on the same reveal card for a tsum or on the game's GET!
 * dialog (`EventGift`) for an item, whose Close is the way back to the store;
 * the last capsule follows that with "Last Prize!" over the store, the same
 * dialog again with its own Close. All are dismissed here, and so is "Not
 * enough Coins!" -- which is what OK raises when the price could not be paid,
 * and which ends the whole sweep.
 *
 * One `peek` a pass rather than a `matches` per page: it is one capture against
 * five, it must not broadcast (a `dismiss` handler acting here would be tapping
 * the same screen from two places), and the screens worth telling apart are
 * all in the table. The destination is checked before anything is tapped, so no
 * tap is ever spent on the store (DRIVING_SCREENS.md § 4).
 */
Tsum.prototype.clearBoxReveals = function(deadline) {
  let taps = 0;
  let closes = 0;
  while (this.isRunning && Date.now() < deadline) {
    const seen = gPages.peek(1, BuyBoxPeekMs);
    const name = seen === null ? PageName.Unknown : seen.name;

    if (name === PageName.NotEnoughCoins) {
      // Cancel, always. The other button spends rubies.
      this.tap(Page.NotEnoughCoins.back);
      this.settleScreen(BuyBoxPanelSettleMs);
      return BoxReveals.NoCoins;
    }
    if (name === PageName.TsumTsumStorePage) {
      return BoxReveals.Done;
    }
    // `ClosePage` too: with the Quick Bar up, the strip hides the reveal card's
    // foot probe and the card reads only as the generic Close catch-all.
    if (name === PageName.BoxPurchaseResult || name === PageName.BoxPurchasedPage
        || name === PageName.EventGift || name === PageName.ClosePage) {
      this.tap(seen!.back);
      this.settleScreen(BuyBoxPanelSettleMs);
      closes++;
      continue;
    }

    for (let i = 0; i < BuyBoxRevealBurst && this.isRunning; i++) {
      this.tap(BoxStore.revealAdvance);
      this.sleep(BuyBoxRevealTapMs);
      taps++;
    }
    this.settleScreen(BuyBoxRevealSettleMs);
  }

  if (!this.isRunning) {
    return BoxReveals.Stuck;
  }
  // Say what was there instead. `peek` again rather than reusing the last
  // reading: several taps have gone out since, and the diagnostic must describe
  // the screen it is giving up on (DRIVING_SCREENS.md § 9).
  const stuck = gPages.peek(1, BuyBoxPeekMs);
  logWarn(Log.Box.RevealsStuck, 'The boxes would not finish opening',
    {saw: stuck === null ? 'nothing' : stuck.name, taps: taps, closes: closes});
  gPages.navigate(PageName.TsumTsumStorePage);
  return BoxReveals.Stuck;
}

/**
 * Wait for what a purchase button's tap puts up.
 *
 * `awaitPage` with a second page to watch for: only a 10-Time press can raise
 * the refusal toast, so it is looked for only then, and the confirmation is
 * looked for first because it is the answer the flow wants. Both are asked by
 * name -- the toast's entry is `targeted`, being the sprite `HeartSent` is drawn
 * with, and a sweep over it answers that page instead.
 *
 * The toast is tapped away here, so a `refused` reading means the store is
 * back in front -- or the loop's own re-grounding takes over, if it would not
 * go. Like `HeartSent` it takes a tap anywhere, and `back` is the toast itself
 * so the tap cannot reach the store behind it.
 */
Tsum.prototype.awaitBoxDialog = function(tenTimes, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (gPages.matches(PageName.ConfirmPurchasePage)) {
      this.settleScreen(BuyBoxDialogSettleMs);
      return 'confirm';
    }
    if (tenTimes && gPages.matches(PageName.BoxTenTimeRefused)) {
      logInfo(Log.Box.TenRefused);
      this.leaveBoxTenTimeToast();
      return 'refused';
    }
    if (!this.isRunning) {
      return 'missed';
    }
    if (Date.now() >= deadline) {
      // Say what the screen actually was -- `awaitPage`'s line, for the same
      // reason. `peek` rather than `detect`: nothing may act on it.
      const seen = gPages.peek(1, BuyBoxPeekMs);
      logWarn(Log.Box.PageMissed, 'Waited for a screen that did not come',
        {want: PageName.ConfirmPurchasePage, saw: seen === null ? 'nothing' : seen.name,
          waitedMs: timeoutMs});
      return 'missed';
    }
    this.sleep(BuyBoxLoadPollMs);
  }
}

/**
 * Tap the 10-Time refusal toast away, back onto the store.
 *
 * `leaveLevelCapToast`'s shape (src/levelCap.ts), for its reason: a tap that
 * lands while the toast is still arriving is swallowed by the animation, so
 * tap for as long as it is still there, checking for the store before each
 * one so no tap is spent on the store itself. False when it would not go; the
 * loop's own re-grounding (`awaitPage`, then `navigate`) is what gets back
 * from there, and a sweep on this toast answers `HeartSent`, whose `back` is
 * the same tap.
 */
Tsum.prototype.leaveBoxTenTimeToast = function() {
  const deadline = Date.now() + BuyBoxReturnWaitMs;
  let taps = 0;
  while (this.isRunning && Date.now() < deadline) {
    if (gPages.matches(PageName.TsumTsumStorePage)) {
      return true;
    }
    if (taps === 0 || gPages.matches(PageName.BoxTenTimeRefused)) {
      this.tap(Page.BoxTenTimeRefused.back);
      taps++;
    }
    this.settleScreen(BuyBoxPanelSettleMs);
  }
  logWarn(Log.Box.ToastStuck, 'The 10-Time refusal would not go', {taps: taps});
  return false;
}

/**
 * Buy one box, and say how it went.
 *
 * The button is read rather than assumed, because reading it is also the
 * sold-out check: the game leaves the button where it is and turns it blue, so
 * "nothing to press" and "no stock left" are the same reading. A 10-Time
 * purchase falls back to the 1-Time button when the box only draws one -- never
 * the other way round, so a player who asked for single boxes can never be
 * charged for ten.
 *
 * A 10-Time button that is drawn but refused -- the box holds fewer than ten --
 * is `tenRefused`, and the loop decides what that means; nothing was bought.
 *
 * `purchase` and `limit` are this purchase's place in the sweep. They are log
 * fields and nothing else -- the loop is what counts and what stops.
 */
Tsum.prototype.buyOneBox = function(tenTimes, purchase, limit) {
  const offer = this.awaitBoxPurchase(BuyBoxLoadWaitMs);
  if (offer.oneTime === null && offer.tenTime === null) {
    if (offer.soldOut) {
      logInfo(Log.Box.SoldOut);
      return 'soldOut';
    }
    logWarn(Log.Box.NotOffered, 'The open box has no purchase button');
    return 'unavailable';
  }
  const wanted = tenTimes && offer.tenTime !== null ? offer.tenTime : offer.oneTime;
  if (wanted === null) {
    // Single boxes were asked for, the 1-Time button has sold out, and the
    // 10-Time one has not. Buying ten instead is the fallback this flow does not
    // have -- it only ever goes the other way.
    logInfo(Log.Box.SoldOut, {wanted: 1});
    return 'soldOut';
  }
  const size = wanted === offer.tenTime ? 10 : 1;

  logInfo(Log.Box.Buying, {boxes: size});
  this.tap(wanted);
  const opened = this.awaitBoxDialog(size === 10, BuyBoxDialogWaitMs);
  if (opened === 'refused') {
    return 'tenRefused';
  }
  if (opened === 'missed') {
    logWarn(Log.Box.DialogMissing, 'The purchase confirmation did not open', {boxes: size});
    return 'missed';
  }

  // The confirmation's own OK, off the entry that matched, rather than a
  // coordinate of this flow's own: the box and capsule dialogs put their buttons
  // 400px apart, and the one in front of us is the one that knows which it is.
  const dialog = gPages.peek(1, BuyBoxPeekMs);
  this.tap(dialog !== null && dialog.name === PageName.ConfirmPurchasePage
    ? dialog.next : Page.ConfirmPurchaseBoxPage.next);
  this.settleScreen(BuyBoxDialogSettleMs);

  const outcome = this.clearBoxReveals(Date.now() + BuyBoxRevealWaitMs);
  if (outcome === BoxReveals.NoCoins) {
    logInfo(Log.Box.NoCoins, {boxes: size});
    return 'noCoins';
  }
  // `purchase` / `limit` are the sweep counter in the file: the banner is what
  // shows it live, and nothing on the phone is there to read afterwards.
  logInfo(Log.Box.Bought,
    {purchase: purchase, limit: limit, boxes: size, cleared: outcome === BoxReveals.Done});
  // OK is where the coins go, so a purchase whose reveals would not finish is
  // still a purchase and still counts against the limit. It is *also* a miss:
  // the sweep has to be able to stop on a screen it cannot get off, rather than
  // spending the whole budget re-pressing OK behind it.
  return outcome === BoxReveals.Done ? 'bought' : 'stuck';
}

/**
 * Buy boxes until the store, the player's purse or the purchase limit says stop.
 *
 * `size` is read once into `tenTimes`, which is what the store's refusal moves:
 * under `TenThenOne` the sweep carries on with the 1-Time button, and nothing
 * else in the loop needs to know it changed.
 *
 * Returns the fields for `Log.Box.End` -- how many were bought and why it
 * stopped -- or null when the run ended under it, which is not an ending to
 * report.
 */
Tsum.prototype.buyBoxes = function(box, size, maxPurchases) {
  const limit = Math.min(
    maxPurchases > 0 ? maxPurchases : BuyBoxDefaultMax, BuyBoxMaxPurchases);
  // Anything that is not one of the two ten-sized settings buys singly: the
  // one reading a value nothing recognises may safely take.
  let tenTimes = size === BoxPurchaseSize.Ten || size === BoxPurchaseSize.TenThenOne;
  let bought = 0;
  let misses = 0;

  while (this.mayContinue() && bought < limit) {
    // The banner rather than a log line: a rendered record leads with its event
    // and message, so a counter behind them wraps off a bar two lines tall.
    // Each number is its own message, shown once and retired (`plays` 1) -- a
    // banner with no lifetime stays for the whole run, and "Box buying 10/10"
    // parked over the game long after the sweep is what that would leave.
    // A retry repeats the number: the coins have not gone yet.
    this.banner('Box buying ' + (bought + 1) + '/' + limit, BuyBoxBannerMs, 1);
    if (!gPages.matches(PageName.TsumTsumStorePage)) {
      // Whatever a purchase left behind is gone by now -- `clearBoxReveals`
      // waits for the store -- so this is a screen nothing here put up.
      if (!this.awaitPage(PageName.TsumTsumStorePage, BuyBoxReturnWaitMs, Log.Box.PageMissed)) {
        gPages.navigate(PageName.TsumTsumStorePage);
      }
    }
    const tabs = this.openBoxTab(box);
    if (tabs === null) {
      return {bought: bought, reason: 'box unavailable'};
    }

    const outcome = this.buyOneBox(tenTimes, bought + 1, limit);
    if (outcome === 'bought') {
      misses = 0;
      bought++;
      continue;
    }
    if (outcome === 'soldOut') {
      return {bought: bought, reason: 'sold out'};
    }
    if (outcome === 'noCoins') {
      return {bought: bought, reason: 'not enough coins'};
    }
    if (outcome === 'tenRefused') {
      // The box holds fewer than ten. Nothing was bought and nothing went
      // wrong, so neither counter moves; the size setting says whether the
      // rest of the box is worth buying singly.
      if (size !== BoxPurchaseSize.TenThenOne) {
        return {bought: bought, reason: '10-time refused'};
      }
      tenTimes = false;
      continue;
    }
    if (outcome === 'stuck') {
      // Paid for, and the screens it opened would not clear. It counts against
      // the limit -- the coins went when OK was pressed -- and against the miss
      // budget, so a screen the sweep cannot get off stops it rather than
      // costing another purchase every time round.
      bought++;
    }
    // A dialog that opened a beat late, or a screen read mid-fade. Take the
    // store page again and try once more; three in a row is a real fault
    // (DRIVING_SCREENS.md § 8).
    misses++;
    if (misses >= BuyBoxMaxMisses) {
      return {bought: bought, misses: misses, reason: 'purchase failed'};
    }
    logInfo(Log.Box.Retrying, {misses: misses});
  }

  if (!this.isRunning) {
    return null;
  }
  if (bought >= limit) {
    logInfo(Log.Box.PurchaseLimit, {bought: bought, limit: limit});
    return {bought: bought, reason: 'purchase limit'};
  }
  // `mayContinue` went false without the run ending: a sweep asked for from the
  // settings page wants the loop back.
  return {bought: bought, reason: 'stood aside'};
}

// Returns false only when it stood aside for a round in progress, for the same
// reason `taskAutoUnlockLevel` does: `roundInProgress` (pages.ts) says why.
Tsum.prototype.taskBuyBoxes = function() {
  if (roundInProgress()) {
    return false;
  }
  logInfo(Log.Box.Start, {
    box: this.buyBoxType,
    size: this.buyBoxSize,
    limit: this.buyBoxMaxPurchases
  });
  gPages.navigate(PageName.TsumTsumStorePage);

  const outcome = this.buyBoxes(
    this.buyBoxType, this.buyBoxSize, this.buyBoxMaxPurchases);
  this.lastChore = outcome;
  if (outcome !== null) {
    logInfo(Log.Box.End, outcome);
  }
  // A stop can end it with a reason too ('box unavailable'); 'stood aside': a Now sweep took the screen.
  if (this.isRunning && outcome !== null && outcome.reason !== 'stood aside') {
    gapAddonsChoreDone(this, TaskName.BuyBoxes);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Buy Open Capsule: 1-Time purchases of the capsule the store has open, until
// it reads sold out. The player opens the capsule first and nothing here taps a
// tab, which is how a capsule the tab table does not know is bought -- the JP
// build's on the store's second page. Purchases and reveals are the sweep's own
// (`buyOneBox`), so GET! and Last Prize! clear as above.
//
// Buy Open Box 10-Time is the same loop on a box with the 1-Time/10-Time pair
// (300,000 coins a press): 10-Time until the store refuses it (fewer than ten
// left), then 1-Time for the rest, until sold out.
// ---------------------------------------------------------------------------

/** Runaway guard on one run. A capsule holds 15, so this is never the real end. */
const BuyOpenCapsuleMaxPurchases = 300;
/** Runaway guard for 10-Time: a box that never sells out (Premium) stops here. */
const BuyOpenTenMaxPurchases = BuyBoxMaxPurchases;

/**
 * Buy the open capsule (or, with `tenTimes`, the open box 10 at a time) until it
 * is sold out, out of Coins, or something else stops it. Returns the fields for
 * `Log.Box.End`, or null when the run stopped.
 *
 * A capsule draws one centred 1-Time button, so the capsule mode stops on the
 * 1-Time/10-Time pair: the player opened the wrong box. The 10-Time mode stops
 * on the reverse, a box with no 10-Time button before any was bought.
 */
Tsum.prototype.buyOpenCapsule = function(tenTimes) {
  const limit = tenTimes ? BuyOpenTenMaxPurchases : BuyOpenCapsuleMaxPurchases;
  // Turned off by the store's refusal; the rest of the box goes 1-Time.
  let ten = tenTimes;
  let bought = 0;
  let misses = 0;

  while (this.mayContinue() && bought < limit) {
    this.banner((ten ? 'Buying 10 boxes ' : 'Buying capsule ') + (bought + 1), BuyBoxBannerMs, 1);
    if (!gPages.matches(PageName.TsumTsumStorePage)
        && !this.awaitPage(PageName.TsumTsumStorePage, BuyBoxReturnWaitMs, Log.Box.PageMissed)) {
      // No navigating back: the store would open on its first page, not the capsule.
      return {bought: bought, reason: 'store not open'};
    }
    const offer = this.awaitBoxPurchase(BuyBoxLoadWaitMs);
    if (!tenTimes
        && (offer.tenTime !== null || (offer.oneTime !== null && offer.oneTime.x !== BoxStore.onlyOneX))) {
      logWarn(Log.Box.OpenCapsuleWrongBox, 'The open box is not a capsule', {bought: bought});
      return {bought: bought, reason: 'not a capsule'};
    }
    if (ten && bought === 0 && offer.tenTime === null && !offer.soldOut) {
      logWarn(Log.Box.OpenTenWrongBox, 'The open box has no 10-Time purchase');
      return {bought: bought, reason: 'no 10-time purchase'};
    }

    const outcome = this.buyOneBox(ten, bought + 1, limit);
    if (outcome === 'bought') {
      misses = 0;
      bought++;
      continue;
    }
    if (outcome === 'tenRefused') {
      // Fewer than ten left: nothing bought, nothing wrong.
      ten = false;
      continue;
    }
    if (outcome === 'soldOut') {
      return {bought: bought, reason: 'sold out'};
    }
    if (outcome === 'noCoins') {
      return {bought: bought, reason: 'not enough coins'};
    }
    if (outcome === 'unavailable') {
      return {bought: bought, reason: 'box unavailable'};
    }
    if (outcome === 'stuck') {
      bought++;
    }
    misses++;
    if (misses >= BuyBoxMaxMisses) {
      return {bought: bought, misses: misses, reason: 'purchase failed'};
    }
    logInfo(Log.Box.Retrying, {misses: misses});
  }

  if (!this.isRunning) {
    return null;
  }
  if (bought >= limit) {
    logInfo(Log.Box.PurchaseLimit, {bought: bought, limit: limit});
    return {bought: bought, reason: 'purchase limit'};
  }
  return {bought: bought, reason: 'stood aside'};
}

// False only when it stood aside for a round in progress, as `taskBuyBoxes`.
Tsum.prototype.taskBuyOpenCapsule = function(tenTimes) {
  if (roundInProgress()) {
    return false;
  }
  logInfo(tenTimes ? Log.Box.OpenTenStart : Log.Box.OpenCapsuleStart);
  const outcome = this.buyOpenCapsule(tenTimes);
  this.lastChore = outcome;
  if (outcome !== null) {
    logInfo(Log.Box.End, outcome);
  }
  return true;
}
