# TsumTsum script

Working on the code? See [DEVELOPMENT.md](DEVELOPMENT.md) for how the source is
laid out, how the files fit together, and how to build.

## Script description

This script automates the following tasks:
- Receiving items from the mailbox
- Sending hearts to your friends
- Playing the game
- Unlocking Tsum levels
- Buying pickup capsules and select / premium boxes


## Settings

The settings page is split into seven tabs — **Skills**, **Round**,
**Hearts**, **Gameplay**, **Chores**, **General** and **Debug** — and it opens
on whichever one you used last. The first three are the ones you will reach for
most: **Round** has the chain limits and bonus items. **Gameplay** is the finer
linking and bubble tuning; **Chores** is the jobs the script does between
rounds: raising level caps, buying boxes, and exporting your Tsum list. **General** holds the device settings and how the run goes — auto launch, auto play, the
delay between rounds, the round time limit. The **Run order** card on General is
worth a look before pressing Play: it lists what your settings add up to — every job the run
will do, in the order it will do them, and what one board scan looks like. The button in the top right switches between light and dark; until you
press it, the page follows whatever your device is set to.

**Changing a setting while the script is running:** open the settings panel and
the script pauses — it has to, the panel sits over the screen it taps — and if a
round is running it presses the game's own Pause on the way, so the timer stops
too. Change what you want and press ▶ Play: with the panel open that always
means "start with these settings", from whatever is on screen at the time,
including a round already in progress. There is no need to close and reload the
script.

Close the panel instead — the ⚙ button again, or the ✕ in its header — and the
run simply carries on where it left off, with the settings it was started on.
Looking at the settings costs you nothing.

Here is a brief description of every setting.

| Setting                            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
|:-----------------------------------|:-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Language                           | Changes the language in which the script settings are shown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Game Region                        | Which Tsum Tsum the script opens and plays when both the International and Japanese versions are installed. **Automatic** uses the one already open, else the one installed. Takes effect on the next start.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Device frame rate                  | The frame rate the emulator runs at (default 60). A few of the game's screens dismiss themselves after a fixed number of *frames* rather than after a fixed time, so on a faster device they are up for less time. The script uses this number to work out how long it can expect such a screen to stay, and waits it out instead of tapping into whatever replaces it. Leave it at 60 unless you have changed the emulator's frame rate; getting it wrong only affects those screens. |
| Auto Launch Tsum App               | This starts the Tsum Tsum game as soon as this script is started. Depending on the used device, this might or might not work. Successfully tested within LDPlayer 5.0.11 on different screen resolutions.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Run order                          | Not a setting: a summary of the others. It lists the jobs this run will register, in the order the task loop takes them when more than one is due at once -- a fixed order per job (a sweep asked for with a Now button, then the app restart, level caps, boxes, mailbox, receive-all, hearts, and the round last), not the order of their intervals -- and the steps of one board scan. It redraws as you change things. |
| Share settings                     | **Copy** turns your current gameplay settings into a short code and puts it on the clipboard; **Paste** reads such a code back and applies it. See [Sharing settings](#sharing-settings).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Auto Play Game                     | If enabled, the script will play games when no other tasks need to be done. Receiving and sending hearts has priority, so if these tasks are configured to be performed very often, the script might never play a single game.<br>***Warning:*** this can affect system stability if the script runs for many many hours. If the game or the used emulator crashes frequently, try disabling auto play.                                                                                                                                                                                                                                                                                  |
| Delay between rounds (min)         | How long the script rests after a round before starting the next one (0-120, default 0 — no rest). Only auto-play waits: the mailbox, heart and app-restart jobs keep their own clocks and run during it, and Click Assist is unaffected. The **Now** button beside the number ends a rest that is already running, so the next round starts within a few seconds — it does not change the setting, so the round after that rests again. |
| Max round duration (min)           | How long one round may last before the script gives up on it (0-1440, default 0 — no limit). It answers the round that never ends: a skill stuck on a board it cannot clear, or a screen the script never recognised. Timed from the board coming up, not from the walk to it, so a normal round with plenty of +Time is well under two minutes. |
| When a round runs long             | What happens to the script when the limit above is reached. Either way the script stops *playing* and the round is left to time out on its own — the game's Pause button is never pressed, because pausing the game would stop the very clock the round has to run down. `Stop playing, let the clock run out` (default) waits it out: the round ends within a minute, and the run carries on as normal with the score screen, the stats and the next round. `Stop the script` stops it where it stands, exactly as the Stop button does — the round times out with nothing watching, so it is not recorded. |
| Stop after games                   | How many rounds to play before the action below (0-999, default 0 — never). Counted as each round finishes, so the last one is always played out. Changing it mid-run starts the count again from there. |
| When the games are played          | What happens once that many rounds are played. `Turn off Auto Play` (default) stops starting rounds for the rest of the run; mailbox, hearts and other chores carry on. `Pause the script` pauses it as the overlay's Pause button does; Resume plays that many rounds again. `Stop the script` stops it as the Stop button does. |
| Record round stats                 | Appends one row per played round to `stats/stats_<YYYYMMDD>.csv` in the script's storage folder -- one file per day, next to `hearts.json`: a unique `id` for the round, when it was played (UTC), the skill type, how many seconds it ran, the final score, the in-game coin counter as the round ended, the coins and medals shown on the score page, and the gameplay settings it was played under — one column each, so a run can be grouped by what it was set to. The numbers are read off the screen, so a field that could not be read is left empty rather than guessed at (`medals` is 0 rather than empty when the score page shows no medals row at all, which is the game saying none were earned), and the screen is saved beside the CSV as `unread-….png`. When the selected tsum is not recognised, its `tsum` cell is empty and the pre-round screen is saved once per stretch of such rounds as `mytsum-unknown-….png` (`mytsum-unreadable-….png` when the icon could not be read at all; up to 30 a run), so those rows can be filled in later: each belongs to the last such shot before it. Once a day is over (UTC), its screenshots are zipped into `screenshots-<YYYYMMDD>.zip` (GAP 4.15 or later). Only rounds the script plays itself are recorded. The `id` is unique to that one round on that one device, so a file can be merged with anybody else's, or imported twice, without a round being counted twice.                                                          |
| Share round stats                  | For players who do not use the starter: sends the new rows of those CSV files to the global Tsum Tsum Stats site, at most every 15 minutes, right after a round's row is written. Off by default, needs Record round stats, and does nothing until **Use environment variables** and **Allow network requests** are on for this script in GAP (Library > this script > settings); the server is the `ROUND_STATS_URL` env var there. The first upload makes this device a contributor and the site's key is kept in `round_share_key.json` in the script's storage folder. A failed send is retried later; switching it off forgets what was sent, but keeps the key. |
| Bubble Strategy                    | What the script does with the bubbles the board leaves lying about. A bubble popped while a chain is clearing takes a bigger area with it (this is what Tiara Minnie+ is built around), so a bubble spent off a chain is a bubble wasted — every option here says how much of that to give up.<br>`One Bubble Mid Chain` (default) pops exactly one bubble as a chain lands, so the rest stay on the board for the chains after it.<br>`All Bubbles Mid Chain` pops every bubble the last board scan found, still only as a chain lands.<br>`Save One Mid Chain` pops every bubble but the one with the most tsums round it as a chain lands, so one is always left on the board.<br>Those three pop all but the two best bubbles at once when four or more pile up.<br>`Save One` pops every bubble as soon as it is seen except one, the one with the most tsums round it, which is popped as the next long chain lands.<br>`All Bubbles ASAP` pops every bubble as soon as it is seen, without waiting for a chain, and when a pile builds it also taps quickly across the bottom of the board to catch what the scan missed. This is roughly what the former "Clear Bubbles" switch did.<br>Skills that turn tsums *into* bubbles (Marie, Moana, Horn Hat Mickey, Snow White, Cinderella, Cpt. Lightyear, Burst + clear bubbles) clear up after themselves whatever this is set to: they have no chain to save anything for. |
| Hold bubbles last fever seconds    | Leaves every bubble alone while a fever has at most this many seconds left, whatever the Bubble Strategy says, and lets the strategy carry on the moment the fever ends. A bubble popped into a chain cuts that chain's clear short, and after a fever the gauge starts from empty — so bubbles saved through a fever's last seconds are what get the next one started fastest. Under the default strategy that is one bubble into each of the first chains after the fever. 0 (the default) never holds. Skills that own the bubbles themselves (Gaston, Lorcana Aurora after the card) are unaffected. |
| Coin target (Alpha)                | Plays each round to exactly this many coins, for bingo missions (0-99999, default 0 — off). The script reads the in-game coin counter as it plays and counts chains and bubble pops it has started but the counter has not shown yet. It trims chains so none pays past the target, holds the skill while the target is within 800 coins (or 1.5 times the most a skill has paid this round, if more), and once the counter is within 100 draws only chains cut to the length the coin chart says still fits (counting chains it has drawn but the counter has not shown yet at their most), pops bubbles while their payout fits, and waits on the counter only when nothing fits. Once nothing more fits it stops touching the board and lets the round time out; raising the target or setting it to 0 from the Quick Bar starts it playing again. Aims at the round's own coins, before the +Coin item's bonus, so leave +Coin off for an exact figure. Bubbles left on the board pop by themselves at the end, so a few coins either side of the target can still happen. **Coin target: always use skill** (Alpha, default off) fires the skill whenever it is ready until the counter is within 100 coins of the target; what it pays is still counted, but a big burst can pass the target. If the counter cannot be read (it needs the usual 540x960 layout) the round is played normally and a banner says so. Rounds played with a coin target record no round stats (no CSV row, nothing shared). Not carried in share codes or presets. |
| Use Fan?                           | After some Tsum removals, the fan is used to shake the remaining Tsums around. Try yourself how that affects the game results as different people have different opinions about this setting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Maximum Chain Number               | Caps how many Tsums the script links in one chain (3-15, or 0 for no limit; default 5). A low cap plays more, shorter chains instead of fewer long ones, which suits Tsums that score off chain count rather than chain length (Roxas, Maleficent) and gets more out of a high-FPS setup. It also makes each board scan cheaper, because the path search stops as soon as a chain that long is found. Does not affect Click Assist, which always draws the whole chain you point at.                                                                                                                                                                                                                  |
| +Score                             | Play the game with active +Score bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| +Coin                              | Play the game with active +Coin bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| +Exp                               | Play the game with active +Exp bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| +Time                              | Play the game with active +Time bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| +Bubble                            | Play the game with active +Bubble bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 5>4                                | Play the game with active 5>4 bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| +Combo                             | Play the game with active +Combo bonus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Skill Waiting time                 | The most time the script leaves the board alone after activating a skill. It watches the board and plays on as soon as the tsums have stopped falling, so a generous value costs nothing; only a board still moving at the deadline spends the whole of it. Set it to cover the skill effect if the chosen skill clears bubbles after itself.                                                                                                                                                                                                                                                                                                                                                             |
| Wait for Settle (s)                | The most time the script leaves the board alone once the skill gauge reads full, before it taps the skill (0.0-3.0 seconds in steps of 0.2, default 0.0 — fire at once). The script chains fast enough that the gauge usually fills while much of the board is still empty and refilling, and a skill fired then clears very little. It watches the board and fires as soon as the tsums have stopped falling, so a generous value costs nothing on a board that has already refilled; only a board still moving at the deadline spends the whole of it. A board found still moving has the bubbles from the last scan popped into it, as many as the Bubble Strategy would spend on a chain, so the refill lands as one drop; a board already still keeps them. With it set, burst skills stop being tapped blind between chains and go through the same gauge check as every other skill, so the wait can land before the tap. Changes take effect on the next activation. |
| Delay Skill ReActivation (sec)     | After the skill fires, a full gauge is held for this long before it is fired again (0-30 in steps of 0.5, default 0 — never hold). For a skill with a duration, set it to that duration so a second activation does not restart the first and waste it. Counts from the activation tap and resets each round. With it set, burst skills stop being tapped blind between chains so the delay runs from a tap known to have fired. Changes take effect on the next activation. |
| Skill Level                        | Only read by the skills whose choreography changes with it: "Cinderella" and "Cpt. Lightyear" (how many aiming taps land). Ignored by every other skill.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Auto Set Skill Level               | On by default. Uses the skill level of your selected MyTsum from the Tsum List, for every skill type, and that level is what the round stats record. The Skill Level above is the fallback for a tsum the list does not hold. Pressing Play with no list, a list from before this existed, or one over a week old opens the settings page with a warning: run Export Tsum List, or pick Ignore and start (the old list or the typed level is used). Changing tsums while the script is paused updates the level when you resume. |
| Skill Type                         | The skill type which the script will perform. The list is grouped by what the skill leaves behind: **Burst** for the ones that fire and clear, **Bubble** for the ones that turn Tsums into bubbles the script then sweeps, and **Unique** for the ones that change how the script plays the board while they are up. Each group opens with its general-purpose entry.<br>`Burst` is the general purpose skill: it fires, waits for the board to settle (up to "Skill Waiting time") and then continues.<br>`Burst + clear bubbles` is "Burst" plus a blind sweep of the whole play area once that wait is over — for a Tsum whose skill leaves the board covered in bubbles, where there is no chain left to save them for. Only the sweep after the skill is affected: the rest of the round still follows your "Bubble Strategy" setting, which is what makes this different from picking "Burst" and setting that to "All Bubbles ASAP".<br>`Pair Tsum` behaves like "Burst", but activates any skill as soon as one is ready to be activated.<br>`No Skill` never activates a skill (if you want to click it yourself).<br>`Formal Beast` fires like "Burst", and then plays the mode his skill opens: while the twin Beast/Belle gauge is on screen the script chooses chains by colour rather than by length, so that neither half of the gauge tops out while the other is under 60% — which is what turns one burst into the long one.<br>`Coronation Day Elsa` plays as "Burst": that earned about 2.6x the coins of playing her freeze window for the ice, so picking her is the same as picking "Burst".<br>`Lorcana Aurora` is two skills with one gauge between them, and needs **Lorcana Card** (below) on -- picking her switches it on for you. Before she transforms she plays as "Burst + clear bubbles". After the card is tapped, any two bubbles link however far apart they are, so the script draws one chain through every bubble on the board -- and because the burst follows the drag as well as the bubbles, it deliberately picks the *longest* way round them rather than the shortest, to sweep as much board as it can. Her skill only adds to that, so from the transformation on the script stops popping bubbles singly and chains whatever is on the board instead -- starting the moment a few bubbles have held still, re-aiming each link at where its bubble is by then, and drawing the chain again if the game did not take it.<br>The other skills named after Tsums are optimized for these Tsums.                                                                                                                                                                                                                                                              |
| No skill last fever seconds        | Setting this to a value height than 0, the script won't trigger the Tsum's skill if there is currently fever active which approximately ends within X seconds, while "X" is the value you configured here. Can be useful to max out fever times per game.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Lorcana Card                       | For the Lorcana Tsums (Aurora, Tinker Bell), which play in two halves. Their skill leaves a bubble with an ink stone in it every time it fires, and the stones pile up on the board until that bubble is popped; meanwhile the ring round the skill button fills a second time, and when it is full the game slides a card up from the bottom edge that transforms the Tsum when tapped. With this on the script does both: it pops the stone bubble after each skill, and it taps the card as soon as it appears. Whether the Tsum has transformed is read off the skill button itself -- a gold-rimmed medallion until then, the ordinary button after -- so the skill's own card animation or a burst dimming the screen cannot fool it. Works with any Skill Type, so a Lorcana Tsum set to plain "Burst" still transforms; picking "Lorcana Aurora" switches it on automatically. |
| Unlock Level every hours           | A value of for example 3 will check every 3 hours whether any Tsums have reached their level cap, sort the collection by Level Lock so those come first, and buy the raise for each until it meets one that is not capped (attention: consumes coins), then put the collection back in the order it was in. 0 disables the schedule. The **Now** button beside the number runs one sweep whatever the schedule says — including when it is 0 — and it goes ahead of everything else the script does: a heart or mailbox chore hands over at its next step, a round that has not started waits, and only a round already in progress finishes first. With the script stopped, Now starts it and sweeps before anything else.                                                                                                                  |
| Auto Unlock MyTsum Level           | When the level-up screen after a round shows **Raise level cap!** on your MyTsum (the first card), the script goes to the Tsum list straight after that round and buys that one raise (attention: consumes coins), then plays on as normal. Only the selected tsum, only when the game says it is capped, and nothing is bought unless the list opens on the MyTsum with the raise on offer. If the raise does not go through — usually not enough coins — it waits half an hour before trying again. Independent of the sweep above.                                                                                                                                                                                                                                                                      |
| Buy boxes every hours              | A value of for example 6 will go to the Tsum Tsum Store every 6 hours and buy the box you picked, over and over, until the box sells out or you no longer have the Coins for it (attention: consumes coins). 0 disables the schedule. The **Now** button works exactly like the one above, and the three box rows below it are read at each sweep — change one, press Now, and the sweep that follows uses it without a restart. **Rubies are never spent:** when the game offers to trade them for Coins the script always cancels and ends the sweep.                                                                                                                                                                                                                                                                            |
| Box to buy                         | Premium Box+, Premium Box, Select Box, Pick-Up Capsule or Happiness Box. Only ever this one — the script never falls back to a different box. Select Box and Pick-Up Capsule share the limited-time slot, so most of the time neither is on sale (and never both), and the sweep says so and buys nothing.                                                                                                                                                                                                                                                                                                                                                                                  |
| Boxes per purchase                 | **One at a time** never presses 10-Time. **Ten at a time** takes the **10-Time Purchase** button where the box offers one — a box that only sells single ones, Happiness Box always, is bought singly instead — and ends the sweep once the store refuses ten because the box is almost sold out. **Ten, then one until sold out** does the same up to that refusal, then carries on with the 1-Time button until the box sells out, which is how a whole box is emptied in one sweep. None of them ever buys ten on a box drawn with only a 1-Time button.                                                                                                                                  |
| Purchases per sweep                | The safety limit, 1 to 50, on a chore that spends your Coins. A 10-Time purchase counts as one. Normally the sweep ends before this on Sold Out or on Coins; this is what bounds it when neither of those ever comes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Buy 5▸4 Tickets                    | How many **5▸4 Ticket ×1** (600 Medals each, from the store's **Item Store** tab) the **Now** button buys, 1 to 500 (the stepper moves by 10 or by 1), 50 by default. The script finds the item by tapping each one in the list and checking it is the single 5▸4 ticket, not the monthly ×3 pack or another ticket, wherever the game has moved it. It stops at the count, or earlier when the item is sold out or the Medals run out. With the script stopped, Now starts it for this alone and stops when done. |
| Export Tsum list                   | **Now** walks your collection sorted by *Date acquired* (owned Tsums only), taps every Tsum and writes one row each to `stats/tsum_list_<stamp>.csv`: its position in that order, id, name, level and level cap, skill level and max, how far it is into the next skill level (percent, empty at MAX), the month acquired, whether it is a favourite (`1`/`0`), the game build (`global` or `jp`) and the device's name (as set in the app's Settings). It takes a few seconds a Tsum. With a run going it goes after the current round and the run carries on; pressed with the script stopped, it exports and stops. Your sort order is put back afterwards. A value that could not be read is left empty. A Tsum that could not be named has its portrait saved as `stats/tsum_list_<stamp>/unnamed_<n>.png`. |
| Receive All Hearts                 | Will Receive hearts by clicking the "Claim All" button. This is fast, but not very nice to others because "Unknown" senders won't get hearts back from you. Check the setting "Receive Hearts One By One" if you care about your Unknown friends.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Waiting time (min) before repeat   | The frequency how often the "Claim All" button will be used.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Receive Hearts One By One          | This will process every message in your mailbox one after another. While this might seem waste of time compared to the "Claim All" button, Claiming every heart one by one also sends a heart back to the sender, even if it is an Unknown person you don't have in your friends list. Fetching hearts this may might encourage Unknown players to also send you hearts (and coins) in the future as they als get a heart from you. The ad mail some regions pin at the top is always skipped.                                                                                                                                                                                                                                                      |
| Skip ruby                          | Won't open messages which contain rubies.<br>Enable if your main playing device is an Apple phone but your sender runs on an Android phone, as rubies are not shared between Apple and Android versions of the game.<br>If you only own Android devices, leave this off.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Claim All old mails                | Retrieves all heart mails containing coins one by one until heart mails contain no coins anymore. Starts then collecting again until heart mails don't contain hearts within 5 mails. Then clicks "Claim All"                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Max Times to Open Mailbox          | Maximum amount of consecutive mailbox openings until the next task (send hearts / play game) will be started. The task ends before "max times" if on one opening the mailbox is still empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Waiting time before repeat         | The mailbox won't be opened again for so many minutes after it has been emptied successfully or "Max Times" was reached.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Auto Send Hearts                   | Enabling this lets the script regularly send hearts to your friends list.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Send to 0 score                    | If enabled, the script will send hearts even to players without a score. Useful if these are auto-senders who receive every heart one by one, waste of time if these friends are really not playing anymore.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Max run time                       | Limits the amount of time where you're sending hearts to friends. Useful if you have lots of friends (400+) and don't want to miss coins on incoming heart messages. <br>Might not work as expected if "Auto Play Game" is enabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Waiting time (min) before repeat   | Same as above, just for heart sending instead of receiving.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |


### The Quick Bar

The settings worth changing between rounds, in a strip along the very bottom
edge of the screen -- below the lowest button the game draws, so it can be left
up for a whole run without covering anything you or the script needs to press.
The sliders button on the floating bar opens it. While it is up the status line
steps aside and the log moves up over it.

| Control | What it changes |
|:--|:--|
| Skill | Which skill the play loop plays |
| Lv | Skill level |
| Scan | Chains per board scan |
| Chain | Maximum chain number |
| +Coin | The +Coin bonus item |
| 5>4 | The 5>4 bonus item |
| Preset | Not one setting: which saved configuration is loaded. Tap it to switch |
| Bubble | Bubble strategy, short: **1 mid**, **All mid**, **Save 1 mid**, **Save 1**, **All now** |
| ●● (page dots) | Not a setting: switches the strip to its second page and back. The lit dot is the page on screen |
| ♥ Send, ♥ 1-by-1 | *Page two.* Auto Send Hearts and Receive Hearts One By One. These take effect mid-run: the chore is added or dropped straight away |
| 🔓 Lvl | *Page two.* Not a setting: raises level caps once the current round is over, like the Now button beside Unlock Level. Needs a run. The chip shimmers while it asks, and a banner confirms |
| Copy code | *Page two.* Not a setting: copies your settings code, as the Copy button on the settings panel does. The chip shimmers while it works, and a banner says when the code is on the clipboard |
| Games, Then | *Page two.* Stop after games and what happens then. Take effect at once |
| Time out | *Page two.* Not a setting: stops playing the round in progress and lets the game's timer end it. Its stats are still recorded, but its duration stops when you tap, so the time left to run out does not lower coins per second. The round's coins only cover what was played before the tap. Works while the script is playing. Needs a round being played: it is refused until the board is up |
| Last round | *Page two.* Not a setting: stop the script once the round in progress is over, or before the next round starts if none is being played. For this run only — never saved, and off at the next start. Tap again to cancel. Needs a run; works while it is playing, not only paused |
| ⟳▶ (under the page dots) | Auto Play Game, drawn as a play-on-repeat icon; solid blue when on. Takes effect at once: off lets the round in progress finish and plays no more; on starts playing again |

**Page two's readout** swaps the coin figures for times: **Avg** is the average
round (m:ss), **Played** the total time spent in rounds, and **Run** how long the
script has been going, pauses included (both hh:mm).

**Tapping the readout copies the run's figures** to the clipboard, and a banner
says when they are on it. More than the chip can draw: base coins and medals each
with their total, average, per-second rate and smallest and largest round, the
round durations (average, total, shortest, longest), and the round count. Base
coins rather than final, so two runs compare on the play and not on which items
were bought; the per-second rates are over time spent *in* rounds, so the rest
between them does not count against them.

**Which tsum?** covers the strip when the script cannot recognise the tsum on
the pre-round screen. It offers the closest matches by name, best first; **More**
shows the next ones and then *None of these* (while paused, every tsum at once,
nearest first). It takes a tap while the script is playing. A pick names the
round in play and every later round with that tsum for the rest of the run, in
the stats and on the banner, and applies Auto Set Skill Level; *None of these*
stops it asking about that tsum this run. Either shows for five seconds with
**Undo**. ✕ puts the question away until the next round.

**Preset** shows the name of the preset in use, or *No preset*, and tapping it
lists *No preset* and the ones you have saved. Picking one loads a whole
how-a-round-is-played configuration — see
[Presets](#presets) — so this is the one control here that changes more than the
row it sits on.

**Most changes wait for the next round, and the strip says which.** The Quick Bar
opens over a round that is *paused*, not one that has finished, and a setting
that round was **set up** under cannot be changed halfway through it — only
decided again for the next one. So the default is to wait: the change is held,
*"Applies at the next round"* appears over the game, and both the strip and the
settings panel show the new value straight away so you can see what you picked.

**While a round is being played, every control wears a coloured bar along its
bottom edge** saying when a change to it would land: **teal** for this round,
**amber** for the next one. The Preset chip's bar is half of each, because
picking a preset moves settings of both kinds at once. Between rounds there is
nothing to tell apart, so the bars go away.

| Takes effect at once | Waits for the next round | Needs a fresh Play |
|:--|:--|:--|
| Chain, Scan, Link reach, Link MyTsum first, Use fan, Bubble strategy, Hold bubbles last fever seconds, Coin target, Skill waiting time, Skill auto-tap, No-skill fever seconds, Skill level, Delay between rounds, Max round duration, Stop after games, Share round stats, Auto play game, Send hearts, Receive hearts one by one, Buy box settings, Auto unlock MyTsum level | Skill, Lorcana card, 5>4, +Score, +Coin, +Exp, +Time, +Bubble, +Combo, Track round statistics | Click assist |

The left column is everything the script re-reads *while it plays* — each of
those changes what the next board scan does. The middle column is everything the
round already committed to: which tsum is on the board, and which items were
bought on the screen before it started. Changing the tsum halfway through a
round does not swap the board over — it leaves the script reading it as
something it is not, which is what used to make a round go wrong after a
mid-round skill or preset change. And the right column decides which tasks a run
does at all, so it can only change when a run begins.

The between-rounds delay used to sit here and no longer does: **Delay between
rounds (min)** is on the General tab, and the **Now** button beside it is what
the old countdown's tap did.

On the right it shows what this run has earned: the average **base** coins and
**final** coins per round, and how many rounds those are over. Both reset every
time you press Play, because that is what "this run" means, and both only count
rounds whose figures were actually legible — a round whose tally could not be
read is left out rather than counted as zero.

**The controls only work while the script is paused.** Press ⏸ and they come
alive, teal along the strip's top edge; press ▶ and they grey out again. That is
not a rule for tidiness: a live strip would swallow the taps the script is
aiming at the game underneath it. Nothing is ever hidden, though -- the whole
strip stays readable, coin readout and current settings alike, which is what it
is up for.

**Pausing also pauses the round.** If a round is running when you press ⏸, the
script presses the game's own Pause button on its way out, so the timer stops
while you are changing things. Pressing ▶ closes the game's pause menu and picks
the round up where it was.

**Skill, +Coin and 5>4** are the three that wait: the script sets the bonus items on the
pre-round screen, so a change to any of them takes effect from the next round rather
than the one you are paused in. The other three take effect immediately.

Everything you change here is applied to the run that is already going — the
round, the coin averages and the statistics all survive it — *and* saved, so the
settings page shows the new value and the next Play starts with it. That is the
difference from opening Settings, which pauses the run and, once you press Play,
replaces it with a new one.

**The strip and the settings page stay in step, both ways.** Change one of these
settings in Settings while a run is paused and the strip shows it within a few
seconds, and the run is already playing under it — no Play needed, for these
settings. Change one in the strip and the settings page shows it the next time
you open it. Everything else in Settings still needs Play, because a run reads
it once when it starts.

### Presets

A preset is **how a round is played, under a name**, so a setup you have tuned
for one thing — farming coins with one Tsum, going for score with another — can
be put back with two taps instead of a dozen. It is exactly what a
[settings code](#sharing-settings) carries, which is why one can be exported as
one.

That is the Skills, Round and Gameplay tabs. Everything else stays as you
have it, whichever preset you load — your language, the run settings on General
(the **wait between rounds**, **Track round statistics**, **Stop after games**),
the mailbox, the hearts, the chore schedules, the box buying. Those describe your account, and you should not
have to re-set them to try a different setup.

The controls are at the top of the settings page, next to the light/dark button:

- **The dropdown** names the preset in use, or *No preset* — change one of its
  settings by hand after loading a preset and it says *No preset* at once: those
  are your own settings now. Tapping it lists *No preset* and what you have
  saved; picking a preset loads it. Picking *No preset* brings back the settings
  you had before you loaded the first one.
- **The save button** beside it opens a box with the preset's name in it and
  three things to do with that name. **Save as new** stores your current settings
  under a name nothing else is using. **Update** writes them over the preset that
  name already belongs to. **Delete** removes it. Whichever of the three the
  typed name allows is the one that is live, so the buttons say what they would
  do before you press them.

Loading a preset changes **everything it carries**, not just the part you were
last looking at: a row it carries but does not mention (one made on the phone
can leave some out) goes back to its default, exactly as pasting someone's
settings code does. That is what makes switching presets a switch rather than a
merge, from the settings page, the Quick Bar, GAP Companion or a workflow step.

The same dropdown is on the [Quick Bar](#the-quick-bar), which is the point of
the whole feature: a preset can be swapped between two rounds, from the strip,
without opening the settings or ending the run. The settings a round in progress
can take are taken immediately; the rest are saved for the next Play.

**Export presets**, in the *Settings code* card, writes one line per preset — its
name and its settings code — with **Copy** to the clipboard or **Save file** to
`presets.txt` beside the round statistics on the device (`stats/`, which
is why it needs the script to have been started at least once). Since every line
holds a whole settings code, that is also the way back in and the way to hand one
to someone else: paste a line into **Share settings ▸ Paste**, or into the box
under it, and tap **Apply**.

### Sharing settings

The **Share settings** row near the top of the settings turns your setup into
one line of text that someone else can paste into theirs.

- **Copy** builds the code, puts it on the clipboard and shows it in a box below
  the row. If the clipboard is out of reach the code is still there, selected,
  ready to be copied by hand — which is what happens on any host whose settings
  page cannot reach the clipboard.
- **Paste** takes a code off the clipboard and applies it. If the clipboard
  cannot be read, the box opens empty instead: paste the code into it and tap
  **Apply**.

Under the box the same code is drawn as a **QR**, which is the way between two
phones that needs nothing else: the other player points their camera at your
screen, and whatever their scanner hands them goes in their own box. It shows
what is in the box rather than your current settings, so a code you pasted
draws the code you pasted.

A code is short enough to read out or put in a message — a whole configuration
is usually 14 to 50 characters, because everything left at its default is not
written down at all:

```
TSUM4-c5.CBQA.C8.D7.M3.N5.OG.Pa.R5k.TA.Uc~
```

It carries **how a round is played, and nothing else** — the chain and board
settings, which items are set, and how the skill is used. Nothing about your
account or about your run travels with it, and none of it is touched by applying
one: your language, the mailbox, the hearts, the chores, the box buying and the
developer options, and **Auto Play Game** (on Round), and the run settings on General: the
**wait between rounds**, **Track round statistics**, **Max round duration** and
**Stop after games**, each with the action beside it. Someone else's code cannot
stop your script playing, keep it waiting, turn your statistics off, or make it
stop after a few minutes or a few games.

**Within that, a code is a whole configuration, not a patch.** Applying one
gives you the setup the sender had: a setting the code carries but does not
mention was at its default, so it goes back to its default here too. As with any
settings change, it takes effect the next time the script is started.

Codes from another version of the script still work: the settings both versions
have are applied, anything else is skipped, and the line under the row says how
many of each. A number that is out of range in this version is clamped to it
rather than refused. A code that arrives damaged — cut short by a chat client,
or mistyped — is refused outright rather than applied in part.

## Reporting a problem

Something went wrong and you would like it fixed. What makes that possible is
the screen it went wrong on and the log around it, and both are gone by the time
you have finished typing the message — so the script collects them for you.

**Press Report.** It is on the Debug tab of the settings panel. You can add a line saying what happened;
you do not have to. Either way the script writes a folder holding the screen,
the screens before it, your settings, and the last few hundred log lines. It also
writes one by itself whenever it gives up on a screen, a chore throws repeatedly,
a round ends without the script ever seeing the score, or it finds itself on a
screen it has no way off — so "it got stuck last night" usually already has its
evidence saved before anyone asks.

**Then send it.** Open **Run History** in the app. A run that saved a report has
two buttons on its card, and the **Reported** filter shows only those runs.
Nothing is uploaded anywhere on its own, and no report leaves the device unless
you send it.

- **Share report** packs everything into one zip and hands it to whatever you
  share with — a chat app, mail, a drive. This is the route on a phone.
- **Save to device** writes the same zip to `Download/GeneralAutomationPlatform/reports`
  and tells you where that is on your PC. This is the route on an emulator,
  where there is usually nothing to share *to*: on MuMu the folder is already
  inside its shared folder, and for the others the dialog names the folder to
  look in. The app's own README has the list, under *Sending in a problem*.

One thing to know about which screen you get. Opening the settings panel pauses
the run, and pausing presses the game's own Pause button — so a report taken
from there shows the pause menu rather than the thing you were looking at. The
screens *before* it are saved too, which is usually where the problem is. To
catch the live screen, **hold the Log button** on the floating bar while the
script is still playing — it does not pause first.

Reports live in `reports/`. The newest eight are kept and older ones
are deleted, so the folder cannot grow without limit.

### Developer options

Clicking 10 times on the "Build date" will open additional settings. These aren't useful for normal usage but might 
be helpful when troubleshooting.

| Setting    | Description                                                                                                                             |
|:-----------|:----------------------------------------------------------------------------------------------------------------------------------------|
| Report a problem | Saves what is on screen, the screens before it, your settings and this run's recent log to `reports/`. Share it from Run History in the app. See [Reporting a problem](#reporting-a-problem) above — this is the one thing on this tab meant for everybody. |
| Debug logs | Adds more details to the logging output. A report carries those lines whether or not this is on; what this changes is whether they also reach the log file. |
| Debug game | Saves screenshots while playing the game with different color transformations used by the script. Also keeps a screenshot of every screen the script visits in `history/`, and logs the last few screens with how long each was up. Really not useful for non-developers. |
| Walkthrough recorder | Records instead of playing. Nothing else runs: you drive the game by hand, and the script writes down every screen it recognises, where you tapped on it, and which screen followed, into `walkthrough/`. It is how the project maps out what the game can actually do — screens it has never seen, and the buttons that reach them. Turn it off again to play. |
| Collect unknown screens | Saves any screen the script cannot recognise to `corpus/`, so it can be sent in and turned into a fix. Rate-limited and capped per run. |
| Page history depth | How many recent screens the script remembers (default 20). With "Debug game" on, every remembered screen also keeps a picture in `history/`, which a report sends. Each is deleted as it drops off the end, so the folder never grows past this number. 0 turns the history off. |

## Getting logs, stats and screenshots off the device

Everything the script writes goes under one folder on the device's shared
storage, the app's script root:

```
/sdcard/Download/GeneralAutomationPlatform/
```

In a file manager that is **Download ▸ GeneralAutomationPlatform**. Inside it:

| Where | What |
|:--|:--|
| `logs/script-<device id>.log` | The log: one JSON record per line, rotated at 2 MB into `.1.log`, `.2.log` and `.3.log`. The id is the device's own, so one emulator writes one such file — and the same twelve hex digits end every round `id` in the stats. Reading it is [LOGGING.md](LOGGING.md) |
| `stats/stats_<YYYYMMDD>.csv` | The round statistics, one file per day — *Record round stats* above |
| `stats/tsum_list_<stamp>.csv` | The Tsum list — *Export Tsum list* above |
| `stats/unread-<field>-<stamp>.png` | The score screen a stat could not be read from, kept so an empty column can be explained |
| `stats/mytsum-unknown-<stamp>.png`, `stats/mytsum-unreadable-<stamp>.png` | The pre-round screen of a tsum the script could not recognise (or whose icon it could not read), once per stretch of rounds with it, so their empty `tsum` cells can be filled in later |
| `stats/screenshots-<YYYYMMDD>.zip` | The two kinds of screenshot above, one zip per finished UTC day (GAP 4.15 or later; older ones keep the PNGs) |
| `history/` | The last screens the script visited, numbered and named for what it recognised: `01562_GamePlaying.png`, `01563_unknown.png` |
| `reports/` | The report folders — one per **Report** press or automatic trigger, the newest eight — [Reporting a problem](#reporting-a-problem) |
| `reports/` | The zips **Save to device** in Run History writes |
| `hearts.json`, `stats/presets.txt` | The heart tally, and your exported presets |
| `game-area.json` | Phones taller than the game only: where the game sits on the screen, kept once a known screen confirmed it so the next run starts there. Safe to delete; the next run measures again |
| `corpus/`, `walkthrough/` | Unknown screens and walkthrough recordings — only with those [developer options](#developer-options) on |
| `devices/<name>_<id>/last-settings.json` | The settings the last run on that device started with, as one JSON object (the `start()` settings, without the one-shot Now flags `unlockLevelsFirst`, `buyBoxesFirst`, `tsumListOnly`, `buyOpenCapsuleOnly` and `buyOpenTenOnly`), with changes made from GAP Companion on top. A start from GAP Companion runs with it. Rewritten at every start; `lastRunSettings()` reads it back. Safe to delete, but GAP Companion then starts with the defaults |
| `devices/<name>_<id>/remote-settings.json` | Settings changed from GAP Companion that the settings page has not taken into its store yet. Safe to delete |
| `tmp/` | Scratch: the *Debug game* frames (`…-boardImg.jpg`, `…-detectedHoughCircles.jpg`, `…-hsvImg.jpg`) and what a dialog check left behind. Safe to empty |

Every file name and timestamp is UTC, so a stats file named for today may still
be yesterday's, or already tomorrow's, by your own clock.

### On MuMu Player 12

There is nothing to pull. MuMu mounts its shared folder *as* the device's
`Download`, so the whole script root is already a folder on your PC:

```
C:\Users\<you>\Documents\MuMuSharedFolder\Download\GeneralAutomationPlatform\
```

`Documents` is wherever Windows keeps yours — under OneDrive on many PCs — and
if you moved the shared folder in MuMu's settings, look under that path
instead. Open the CSVs, the log and the screenshots straight from there; the
files are live, so a stats file can be opened while the script is playing. A
screenshot taken with MuMu's own toolbar button lands next door, in
`MuMuSharedFolder\Screenshots`.

One thing follows from the mount: **every MuMu instance shares that folder.**
Two instances running at once each write their own log — that is what the
device id in its name is for — but the stats files, `hearts.json` and the
reports are one set between them.

### On another emulator, or a phone

The folder is the same; what differs is how you reach it. In order of least
effort:

1. **The emulator's shared folder.** Every desktop emulator has one — a folder
   on the PC that also appears inside the guest — and copying into it from the
   guest's file manager (the *Files* app) needs nothing installed. By default:
   Nox's is `Nox_share` in your user folder (the guest's `/mnt/shared`);
   BlueStacks 5's is `C:\ProgramData\BlueStacks_nxt\Engine\UserData\SharedFolder`
   (the guest's `/sdcard/windows/BstSharedFolder`), and its *Media Manager* does
   the copying; LDPlayer's opens from the *Shared folder* button on its toolbar.
   Those are from each emulator's own documentation, and its settings say where
   yours is. For a report, **Save to device** already does this copy where the
   app recognises the emulator ([Reporting a problem](#reporting-a-problem)).

2. **adb.** Every emulator listens for adb on a local port, and its
   documentation says which: MuMu 12 on `127.0.0.1:16384` for the first
   instance, 32 higher for each further one (it ships its own `adb.exe` beside
   `MuMuManager.exe`, under `nx_main`); Nox on `127.0.0.1:62001`; LDPlayer and
   BlueStacks 5 on `127.0.0.1:5555` (BlueStacks needs *Android Debug Bridge*
   turned on under its Advanced settings). Then:

   ```sh
   adb connect 127.0.0.1:16384
   adb pull /sdcard/Download/GeneralAutomationPlatform/devices .
   adb pull /sdcard/Download/GeneralAutomationPlatform/logs .
   ```

   Each `pull` creates the folder inside the target, so those land as
   `./devices/` and `./logs/`. From Git Bash on Windows, put
   `MSYS_NO_PATHCONV=1` in front of the command: the shell otherwise rewrites
   `/sdcard/…` into a path under `C:\Program Files\Git` before adb sees it.

3. **On a phone**, the same folder is under *Download* in the Files app, and
   over a USB cable it shows up as `Download\GeneralAutomationPlatform` in
   Explorer. For a report, **Share report** is the easier route.

**A screenshot of your own** — what is on the screen right now, floating bar
and all:

```sh
adb shell screencap -p /sdcard/Download/screen.png
adb pull /sdcard/Download/screen.png .
```

On MuMu the first line is enough: the file appears in
`MuMuSharedFolder\Download\screen.png` as it is written. The screens the
*script* saw are the `history/` and report folders above, and *Debug game*
on the Debug tab keeps one of every screen it visits there.

## Roadmap

See the [Changelog](CHANGELOG.md) for previous and upcoming changes.

## License

Apache License 2.0 — see [LICENSE](../LICENSE) and [NOTICE](../NOTICE). The
script was forked from `r2-studio/robotmon-scripts` (also Apache-2.0) and has
been rewritten since.
