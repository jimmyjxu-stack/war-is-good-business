# Arms & Charms · 2.0.0-alpha.8

Two worlds at war. One shop. Sell to both. A 3D game for the browser, formerly War Is Good Business. Humans pay in credits, Mystics pay in gold, and if either headquarters falls you pay to put it back up.

[Play in your browser](https://jimmyjxu-stack.github.io/war-is-good-business/) · [Watch the 41-second preview](https://jimmyjxu-stack.github.io/war-is-good-business/preview.mp4?v=1.6.0) · [Get the playable HTML](docs/index.html) · [Controls](#controls) · [Build and test](#build-and-test) · [Game audit](Game-Audit.md)

![The shop between two worlds: the Mystics' stall on the left, the Humans' stall on the right and the battle above](media/arms-and-charms.jpg)

The links above open the published game, which is still 1.6. This branch holds 2.0.

## Changes in 2.0.0-alpha.8

**A shorter name.** The game is now Arms & Charms. The name, tagline and description live in `modern/brand.js`, and the wordmark is `modern/logo.svg`.

**A story for two customers.** A crack opened between two worlds, both sides want the same meadow, and you own the only shop. Till, a cash box that is half treasure chest and half card machine, runs the counter. Archmage Mumble buys for the Mystics at Wonky Tower. General Bluster buys for the Humans at Fort Overkill. They tell the story in speech bubbles on the title screen, so nothing holds up the first tap. During the war the same three announce orders, thank you for deliveries, sulk when an order goes stale and comment when a headquarters falls. An order is spelled out in plain words twice before the jokes take over. All 32 things you can sell have a new name and description, from Rookies and Big Kevin to Wandlings and Grumpy Trees.

**A toy-box look.** Every screen has thick cream and plum panels, chunky buttons, gold coins for the Mystics, blue credit chips for the Humans and two new typefaces. The title is a rendered picture with the wordmark over it. The war is fought on a bright meadow between a crooked tower and an overbuilt fort, and each buyer has a stall with an awning.

**One button for a new player.** The title says Open the shop and starts the two-world war. Classic campaign sits below it with C on the keyboard. After the first campaign the title becomes a counter with Classic campaign, Head office, Daily operation and Field manual.

**The field manual opens with the story.** It introduces the three characters and the two-world war, then covers the classic campaign.

**Steadier sheets.** The exchange redraws ten times a second to follow the rate. It now changes in place, so a button no longer disappears under a finger.

## Changes in 2.0.0-alpha.6

**A first contract instead of a tutorial.** A new player lands in a running battle with one button, Start selling. The two generals ask for a truck each, and three short tasks pay $50M, $100M and $150M. The clock waits for the first truck. Deepfake orders and hardware shutdowns stay hidden until they matter. On days 1 to 3 the priority orders point at the army that is losing, and the alarm says when the next truck is free and where to send it.

**The company outlives the campaign.** Every campaign earns favors: one per completed day and one more after the first, up to 40. They are paid at once, so closing the page never loses any. Head office spends them on seven lasting upgrades, and lifetime favors unlock truck paint and battlefields. Fourteen medals with three grades each pay more favors. The first campaign always pays for a first upgrade. Everything stays on the device. Scenario unlocks moved to 4, 12, 30 and 60 total days.

**Boardroom offers.** From day 2, or day 3 for a new player, one optional deal waits between days: a loan, a sponsor, rented trucks, a bet with Col. Banks and nine more. Each shows its full price next to two equal buttons.

**Three battlefields.** River Valley is the original. Night Shift opens at company level 1: moonlight, road lamps and headlights, trucks 10% slower, deepfakes that hold half again as long and bids 8% higher. Winter Line opens at level 2: snow, pines and ploughed roads, 12% fewer recruits, trucks 8% slower and bids 15% higher. The daily operation rotates through all three.

**An easier start.** In the first four campaigns an HQ takes twice as long to breach through day 4, and the one reprieve brings an airlift that drives the attackers back. The help ends for good once a player reaches day 6.

**New equipment around the bases.** The three production towers, the stores at both bases and the winter trees come from a new public model pack, which includes eight models from the studio's own library. Ten rendered pictures cover the towers, reactive armor, active protection, the battlefields and the two generals.

**Smaller download.** The sound effects ship as MP3 copies, and the title appears before the game code has loaded.

**Daily operation.** Company upgrades stay out of it, so everyone plays the same war.

**Checked.** All 245 unit tests pass, and plain campaigns on six seeds replay exactly as in alpha.5. Scripted beginners played 60 first campaigns each: players who click at random reach day 5 in 77% of them, up from 20%, and nobody loses on days 1 or 2. Strong scripted play was similar on all three battlefields. A real phone and a real graphics card were not available for these checks.

## Changes in 2.0.0-alpha.5

**Shared models.** `modern/borrow-build.mjs` bakes code-built models from the studio's Rookford model library into `modern/borrowed.bin`, and `modern/borrowed.js` reads that pack. When the pack is present, the three towers use Rookford's bunker, drone station and vehicle bay, each on a team-coloured pad with a pennant, and the model library also shows two hovercraft kept for the coastal map. Rookford is a private project, so the pack is ignored by git. Without it the game builds and plays with the code-built towers.

## Changes in 2.0.0-alpha.4

**Towers.** Three between-wave contracts that keep the battle moving without a truck. The recruiting tower (after day 1) sends a squad every 8 seconds, ten per stock. The drone tower (after day 5) launches a drone from its roof every 5 seconds, eighteen per stock, and needs power. The mech bay (after day 10) builds a mech every 26 seconds up to the side's limit, three per stock, and needs power. Towers stand on the buyer's flank. Enemy fire support aims 22% of its non-drone rounds at them, and a front line that passes a tower tears it down in about nine seconds. A destroyed tower ends the contract, so the buyer pays full price for the next one. In two seeded replays the scripted buyer's towers made 149 and 317 units and 5 and 10 towers were destroyed. In 32 scripted campaigns, 22 completed day 16.

**Deepfake order.** The Fake Recall is now a deepfake order: the leading army sees its own general call a retreat. Rules are unchanged. `base-shop.cjs` still expects the old name.

## Changes in 2.0.0-alpha.3

**Tank kits.** Two new between-wave contracts. Reactive armor: six tiles per side, each cuts one rocket, missile or drone hit to 40% and one tank round to 85%. Trophy APS: four interceptors per side, each destroys one incoming rocket, missile or drone while the side has power. A side orders reactive armor once its tank has taken anti-tank fire, and Trophy once it has taken a rocket or missile. Both are refilled like any other defense. Their card art is rendered from the in-game tank models and is a placeholder next to the painted cards.

**Machines over men.** The Tracked Escort still shoots down drones first, and now fires three-round bursts at mechs, tanks and troops within 15 m when the sky is clear. Mechs pick enemy mechs before infantry. Each side may field three mechs from day 13 and four from day 15. From day 11 the natural infantry flow and the infantry ceiling shrink by 7.5% a day, down to 55% on day 16 and after.

**Balance.** In 32 scripted campaigns, 25 completed day 16 (20 on alpha.2). `base-shop.cjs` and `visual-check.cjs` still expect four defense systems and were not updated or run.

## Changes in 2.0.0-alpha.2

**Sound.** On iPhone and iPad the game now asks for the media audio channel, so the silent switch no longer mutes it. Where a page may not set that itself (an embedded frame, such as itch.io), a silent media element holds the channel open while the game is audible. The trade-off is that the game's sound now interrupts music from another app on those devices; the in-game mute button releases the channel. Any tap or key press resumes sound after a call or an app switch. The output stage is about 7 dB louder: a day-1 battle measured about -34 dBFS RMS on 1.6.5 and about -27 dBFS here, with peaks still under the peak guard.

**Model library.** `npm run build:library` writes `dist/models/index.html`, a page that shows all 60 meshes the game draws on a turntable. It runs the game's own vertex shader, so joints and walker legs sit as they do in play. The lighting is a plain studio light.

## Changes in 2.0.0-alpha.1

This branch is a work in progress and is not the published game. The playable page in `docs/` is still 1.6.5.

**First days.** On a player's first campaign the battle waits up to 20 seconds for the first truck. During days 1 to 3, the first HQ to collapse holds at 15% for 8 seconds, once per campaign, and gains one squad of reserves. From day 4 an HQ falls at once, as before.

**Reasons to return.** The daily operation uses one scenario and one battlefield per UTC day, the same for everyone. The report screen places each campaign among your ten best and shows your longest war. Total days survived unlock four scenarios: Skeleton Crew at 12 days, War Chest at 30, Mass Levy at 60 and Fog of War at 100. Records stay on the device.

**Variety.** Four more forecasts join the rotation: Arms Fair, Hazard Pay, Mobilization and Sanctions. After day 16 there is a forecast every night. Prices still stop rising after day 16.

**Stats.** The start event adds `run_n` and `play_days`, two counters kept on the device, plus `scenario` and `daily`. No visitor ID is stored or sent.

**Checked.** 179 automated tests pass. In 32 matched scripted campaigns, 18 completed day 16 on 1.6.5 and 20 on this branch. A browser walkthrough at 390 and 1366 pixels covered the title, first truck, reprieve, manual, report and daily operation. `visual-check.cjs` timed out under software rendering in the build container on both 1.6.5 and this branch, so rerun it on a machine with a GPU.

**Not in this release yet.** New units and models from the shared asset library, a global leaderboard and the itch.io page.

## Changes in 1.6.5

The start screen now explains automatic campaign stats in one line. Each new run gets a fresh ID. The field manual has the details.

## Changes in 1.6.4

Cargo Racks now increase capacity on your next dispatch. Trucks already on the road keep the load and price you agreed to, even if you buy racks between waves. A struggling army still gets its reinforcement bonus when the truck arrives.

## Changes in 1.6.3

Between waves, press Escape, tap outside Inventory or tab out of it to see the shop again. With Inventory open, a purchase shortcut reveals the choice first. Press the shortcut again or press Enter on the highlighted button to confirm. Enter inside the scrolling inventory list closes it and keeps you in the shop.

## Changes in 1.6.2

Returning and repaired trucks no longer count as campaign exits. Play stats follow the same campaign through the shop and into the next day. Active battle time excludes pauses, hidden tabs, the field manual and time in the shop.

## Changes in 1.6.0

The trailing army can still recruit and deploy squads under heavy pressure. Infantry have limited space to attack an HQ at once. A tank at the gate can still land direct hits. Dispatch weapons to the defenders, use a fake recall to force a retreat or disable the leading army’s linked hardware. During a recruiting outage, send logistics to restore recruitment immediately on arrival.

The day-end shop accepts multiple defense orders from either HQ. Each system shows how many installs or refills the buyers need. Choose individual orders or use **Refill all** for ammunition. Installations stay under your control. See the [gameplay audit](Game-Audit.md) for results from matched campaigns.

## Play offline

Open [docs/index.html](docs/index.html) on GitHub and select **Download raw file**. If you already cloned or downloaded the repository, the playable file is in the **docs** folder.

Open the downloaded HTML in a browser with WebGL 2 and hardware acceleration enabled. The HTML contains the graphics, sounds and fonts. No server or network access is needed. The title screen starts audio on the first interaction. A browser with persistent local storage saves the best profit, tips and preferences. Leaving a running battle pauses it. Closing the page ends the current run.

## Support and sharing

War Is Good Business is free. The **Support** button on the title screen opens a panel with one optional link to the studio's Ko-fi page, a button to share the game and a link to the studio's other games. Nothing appears during a battle, and the results screen never asks for money. Tips change nothing in the game.

**Share result** on the results screen copies a short summary, or opens the share sheet on a phone. It lists the scenario or the daily operation, days survived, profit and one square per day for the army that led at dusk: red for East, blue for West, white for level. Nothing is sent unless the player shares it.

The panel lives in `modern/studio.js`. The Ko-fi block between the `xu-support` markers is managed by the studio support kit in the private asset library, and `npm run build:itch` removes it. Link previews use `docs/card.jpg`.

## Campaign stats

The [hosted game](https://jimmyjxu-stack.github.io/war-is-good-business/) automatically sends play stats to PostHog Cloud in the US. Starting with 1.6.5, the game has no analytics switches and no return-visit tracking. Each campaign and visible page load uses a separate random ID. The new build clears the old return-visit ID when analytics initializes. It honors earlier denials and browser Do Not Track and Global Privacy Control signals. Offline copies, previews and ordinary automated tests send no stats.

Reports include event times, game version, input type and game day. They exclude names, scores, page URLs and referrers. Requests omit cookies, disable GeoIP enrichment, set the IP property to null and disable person profiles. The service receives connection metadata, including an IP address, when handling requests. The game has no session recording or automatic click capture.

### Reading the reports

| Event | What it counts |
| --- | --- |
| `wgb_pageview` | One visible page load with stats enabled. Returning to the title or restarting in that tab adds no view. |
| `wgb_start` | A campaign started. Count distinct `run_id` values for plays. From 2.0 it adds `run_n` (campaigns started on this device), `play_days` (calendar days played on this device), `scenario` and `daily`. A `run_n` above 1 or `play_days` above 1 marks a returning player. |
| `wgb_dispatch`, `wgb_delivery`, `wgb_upgrade` | First truck sent, first delivery and first upgrade in a campaign. |
| `wgb_purchase` | Each completed in-game upgrade, defense installation, ammunition refill or executed operation. Group by `category` and `item`. The first upgrade also triggers the milestone above. |
| `wgb_progress` | One checkpoint at 15, 30 and 45 seconds of each battle day. Use `day` and `checkpoint_seconds` together. |
| `wgb_dawn`, `wgb_day` | The shop opened after surviving a day, then the next day started. Count `wgb_day` with `day = 2` for Day 2 starts. |
| `wgb_pause`, `wgb_resume` | A battle paused or resumed. A pause records its reason, including backgrounding the tab or opening the field manual. |
| `wgb_hidden`, `wgb_pagehide` | The page was hidden while already paused or shopping, or the browser signaled a page departure. A departure can be a close, reload or navigation. A cached page (`persisted = true`) may return. Neither event means a confirmed retirement. |
| `wgb_recall`, `wgb_shutdown`, `wgb_reduced` | First recall, hardware shutdown and automatic graphics reduction in a campaign. |
| `wgb_hq`, `wgb_broke`, `wgb_retire` | An HQ fell, the player ran out of credit or the player ended the campaign from Pause. End events include `end_reason` and `days_survived`. A closed tab may have no end event. |

Starting with 1.6.2, `active_seconds` is cumulative real time in a visible, unpaused battle, including time when the player is watching. `game_seconds` is cumulative simulation time and may advance more slowly on a busy device. Use the maximum per `run_id`, never the sum of event values. For campaigns without an ending, the last recorded duration is a lower bound. Browsers can close without sending a final event. Earlier builds can report false retirements on truck returns and miss later events. Exclude those builds when measuring time to quit or Day 2 progression.

From 1.6.5 on, count distinct campaigns. Unique browsers and repeat starts cannot be determined from these IDs. Keep older linked campaigns separate when comparing releases. Exclude test build `0.0.0` and any event with `is_test = true`.

Only the public project token and region belong in `modern/stats-config.json`. Set this file to `null` and rebuild to disable reporting. Access to private reports requires a separate signed-in connection. For silent checks on GitHub Pages, append `?noanalytics`, `?seed=1` or `?war=trial` to the URL. To verify ingestion intentionally, load the game in a fresh tab with the exact fragment `#stats-test`. This allows automated verification on the published host and tags every event with `is_test = true`. It never links test campaigns to returning players. Opt-outs and browser privacy signals still apply.

## Classic campaign: your first convoy

Choose **Classic campaign** on the title. You start with $1.3B and 45 seconds per day. Your score is cumulative profit, and the campaign ends when a headquarters falls or you run out of cash and credit. Send rations to both armies, then equip whichever side is struggling. Tap or click a buyer’s profit under an item to send a truck. The dispatch spends your cargo cost immediately and locks in that bid through delivery. Gold borders mark time-limited premium orders. Rapid repeat sales lower demand. A truck can take another order after it parks.

Check each HQ and the front line before taking the highest bid. Answer incoming calls before their countdown expires. On a phone, tap cargo art for details. Keyboard shortcuts appear on desktop.

## Between waves

**Sell a defense or refill.** Each HQ orders a system only after its opponent uses the corresponding weapon. Delivering a crate by itself never triggers an order. Neither HQ starts with a free CIWS. Select any system and fill either or both buyers’ orders. You can sell all eligible installations and refills in one closing. Perks and field orders each have their own single choice.

| System | What the enemy must use | Starting cost | Full stock |
| --- | --- | --- | --- |
| CIWS | Artillery, including mortars | $1.8B | 48 rounds |
| Iron Dome | Rockets | $3.2B | 24 missiles |
| Laser battery | Drones | $4.8B | 48 cells |
| Patriot | Combat aircraft | $6.4B | 18 missiles |

Prices scale with the market. You need enough available cash to pay the quoted cost up front. The buyer pays its bid immediately and you keep the difference. A complete refill costs half the installation price at the current market rate. Partial refills are priced by the amount used.

**Refill all** sells missing ammunition to both HQs in one action. It starts with the cheapest order and uses each payment to cover the next. The button shows the minimum cash needed and the total profit. If you are short, you can still choose individual orders. Funds reserved for a field operation are protected.

Open **Inventory** to check each HQ’s remaining ammunition, including reserves. Equipment stays installed. Weapons reload from their own stock and stop at zero. New days and field orders leave spent ammunition spent. CIWS magazine size increases from three to six rounds as technology improves. Only Patriot can bring down an AC-130.

**Buy a perk.** Choose up to one from three offers covering trucks, earnings and survival. Check Inventory to see active perks and both bases’ equipment. Armored Cabs add 30 HP to each departing truck. Field Engineers repair 10 HQ health per logistics delivery. Service Contracts raise future defense profits by 35% per level. A lock means cash is tight, including any reserved order and the cost of the next truck.

**Choose a field order.** After day 3, you can reserve an EMP or a nuclear reset when available. Select again to cancel. Starting the next wave confirms the order. You can skip the defense sale, perk purchase and field order independently.

![Defense bids, three perks and field orders between waves](media/depot.jpg)

## Controls

| Key | Action |
| --- | --- |
| 1, 2, 3, 4 | Eastern Coalition, red on the left |
| 7, 8, 9, 0 | Western Alliance, blue on the right |
| 5, 6 | Choose the first or second radio response |
| Left, right between days | Change the defense offer |
| Q, W between days | Fill the selected defense order for East or West |
| A between days | Refill all eligible installed defenses |
| N, E between days | Select or cancel a nuclear reset or EMP after day 3 |
| F | Use a fake recall against the leading army |
| Z, X | Brick Eastern or Western hardware |
| H, Space | Overview or focus on the front |
| V | Hide or show the supply depot |
| W A S D, arrow keys | Pan |
| Q, E | Rotate |
| P, Esc | Pause or resume |
| M, G | Mute or cycle graphics quality |
| ? | Field manual and sixteen-day supply table |
| 1, 2, 3 between days | Buy the corresponding upgrade |
| Y, X between days | Accept or decline the boardroom offer |
| S between days | Swap the three perks, with Second opinion |
| D, O | Daily operation or head office, from the title and the report |
| Enter | Open the shop from the title, or advance a day |
| C | Start a classic campaign from the title |
| R | Restart from the results screen |

Drag to pan, scroll or pinch to zoom, and right-drag or twist with two fingers to rotate. Hover over cargo for the current tier’s benefits. Tap the cargo art on touch screens. Pause to open the manual at any time during a battle.

Graphics start on High, the maximum preset, on desktop and touch devices. Press **G** or tap the graphics button to cycle through High, Medium and Low. The browser remembers your choice. If frame rates stay low, the game can temporarily reduce quality for that session.

## Equipment and shutdowns

The four depot shortcuts cover logistics, weapons, protection and firepower. There are 51 cargo types across 16 days. The campaign continues after the last unlock. The market slows down as you approach trillions. Hover over a price to check its precise value.

The same four slots upgrade automatically. **Firepower** sends the current day’s support with **4** for East or **0** for West. Mortars give way to howitzers, rockets, drone waves and aircraft. Send multiple trucks while they’re available. Each truck on the road keeps its cargo and quote at dawn, so yesterday’s swarm can fly alongside today’s gunship.

* Basic swarms launch pairs and advanced swarms launch trios. Hunters pursue armor. Saturation swarms launch in groups of five and rolling swarms send six waves of three. A tiltrotor carrier drops drones from the air.
* The cloaked quad gunship attacks infantry and becomes targetable on the turn. The AC-130 is beyond CIWS range. A Patriot battery can shoot it down. Flares can draw missiles away, and the only cue is the decoy release in the air.
* Protection loads progress to sentry rovers, gun dogs, robot gunners, rotary-cannon siege exosuits and a tracked drone escort. The escort has to reload after three interceptions. Late infantry weapons include lasers and railguns.
* Between rounds, reserve an optional EMP to disable deployed machinery on both sides, or reset the battlefield with a nuclear strike. Fallout damages fresh infantry for 15 seconds. Both orders leave HQs, trucks and their shipments in place.

### On the battlefield

* Tanks engage infantry while advancing, stop and trade fire with enemy armor and attack the HQ at the gate. Moving tanks can overrun enemies caught by their tracks or front blade. Friendlies steer clear. Destroyed tanks leave smoking cover for nine seconds.
* Starting with day 4 equipment, each weapons delivery includes two single-use anti-tank launchers. The carriers unsling them when an enemy tank is in view. Wrecks block low direct fire. A rocket has to hit the moving hull. Side and rear hits do more damage than hits on the front. Survivors return to their rifles.
* Fixed-wing aircraft continue to fly during a shutdown. Weapons remain disabled. Helicopters can hover.
* Each drone is a single-use aircraft. If a target disappears before the dive, the drone can circle to find another. It has roughly eight seconds of endurance. A committed drone dives once. An interception or empty fuel tank ends the flight without an impact.
* CIWS shares a magazine between intercepting rounds and attacking aircraft. From level 3 it can shoot down aircraft and rockets. From level 4 it can intercept drones and guided missiles too. Soldiers with machine guns or better help defend nearby airspace.
* A helicopter or jet destroyed before the end of its sortie loses its remaining missiles. Missiles already launched can still hit or be intercepted. A guided missile has a narrower impact area than a rocket.
* A short health bar marks damaged vehicles, aircraft and emplacements. Destroyed launchers and CIWS batteries take 9 and 12 seconds to replace. A damaged military vehicle can come under further fire. Losing a medical or logistics vehicle can end its deployment bonus early.
* A truck lost to crossfire on the road is replaced after 5 seconds. Undelivered goods are written off. A completed sale is yours to keep. Trucks at the depot stay safe.

### Shutdowns

Each completed delivery marked Linked adds 25 percentage points to that buyer’s dependence on electronics. You can trigger one shutdown per day. The buyer cuts new bids by 25% until the day ends and loses up to 50 points of dependency. Existing shipments retain their quotes. Successive tiers include the effects below them.

| Dependency | Duration | Effect |
| --- | --- | --- |
| 25% | 5 seconds | Disable electronics and base defenses |
| 50% | 8 seconds | Stop ground vehicles and heavy fire too |
| 75% | 10 seconds | Halt infantry movement |
| 100% | 15 seconds | Stop combat and recruitment as well |

## Build and test

The source ships with a packed model bank. A regular build needs only Node.js. These commands were verified with Node 24. Run them from this folder.

```sh
node modern/build.cjs
node --test modern/test/*.cjs
node roster-test.cjs
node wreck-test.cjs
node validate-campaign.cjs
node defense-audit.cjs
node campaign-audit.cjs --count 32
node campaign-profiles.cjs --profile mixed --count 16
```

Open the resulting **War-Is-Good-Business.html** at the root of this folder. The file in modern/index.html is a build template. The command accepts an optional output path. The tests exercise sales, upgrade purchases, shutdowns, CIWS, weapons, survival through day 16 and seven-truck traffic. The suite includes drone search, aircraft losses and missile accounting, truck replacement, counter-battery fire and simultaneous attacks. The roster test checks 41 meshes including infantry detail levels, shoulder tubes and the moving tank muzzle. The wreck test checks clearance along traffic routes.

To update the playable copy in **docs**, run `node modern/build.cjs docs/index.html`. The **docs** folder is self-contained and ready for static hosting.

### Optional asset rebuild

The game meshes are under **forge/lod**. The art catalog and joint names drive packing and animation. If you change a GLB, preserve part names and pivots. The following commands install the optional development tools locally, rebuild the mesh bank, and regenerate the game.

```sh
npm install
node modern/roster-build.cjs
node modern/build.cjs
node roster-test.cjs
```

Run `node visual-check.cjs docs/index.html` to check all 51 cargo illustrations, four base defenses and 11 perk pictures across five desktop and touch layouts. For a browser integration test with Chrome installed, run `node test-campaign.cjs War-Is-Good-Business.html` after installing the development tools. Run `node field-orders.cjs docs/index.html` and `node support-depot.cjs docs/index.html` for field orders, four-slot dispatch and automatic upgrades. Run `node day-shop.cjs docs/index.html` for perk purchases and `node base-shop.cjs docs/index.html` for defense sales and phone layouts. Compare a prior build with `node frame-audit.cjs previous.html docs/index.html 0 180`. Set `HQ_MODE=geometry` to show all attachments in the new build while preserving the same combat sequence. Each test uses a fresh browser profile and stages situations including calls, shutdowns and defeat. It saves screenshots in verify. The scenario setup lives outside the game.

### Model pack

**modern/pack.bin** holds the towers, the stores around the bases, and the snowy pines and rocks. It is in the repository, so a normal build needs no extra step. **modern/pack-build.mjs** draws the towers, the light mast and the fuel truck, and reads the rest from **modern/pack-src**: eight models from the studio's own library and four CC0 parts by KayKit and Kenney. [PACK-CREDITS.md](modern/PACK-CREDITS.md) lists them all. To build the pack again, run `npm run pack`.

### Beginner test

`node beginners.cjs --count 16 --jobs 4` plays first campaigns with scripted beginners and prints how many reach each day. Add `--rookie` for the help in a player's first campaigns, or `--field night` for another battlefield.

### Source guide

* **modern/sim.js** and **modern/tech.js** handle combat, economics, events, the supply schedule, shutdowns, field orders and base defenses.
* **modern/freight.js** animates factory freight and **modern/satellite.js** handles the overhead relay. **modern/traffic.js** handles lane geometry, following distances, checkpoint stops, turn reservations and reverse parking. It uses the bounds of the truck bodies and mirrors.
* **modern/engine.js**, **models.js**, **roster.js**, **roster.glsl**, **shaders.js** and **renderer.js** draw the landscape, equipment, effects and camera.
* **modern/intro.js** holds the title battle and the first contract. **modern/company.js** and **modern/medals.js** keep favors, upgrades, paint and medals on the device. **modern/deals.js** holds the boardroom offers. **modern/campaign.js** applies all of them to one campaign. A plain `new WG.Sim(seed, cause)` has none of it and replays exactly as before.
* **modern/theaters.js** holds the light, ground, scenery and rules of each battlefield. **modern/borrowed.js** reads the model pack.
* **modern/audio.js** mixes 27 sound cues in **modern/sfx** with positional effects, ambient weather and interface sounds. The WAV files are the source. `node modern/sound-build.cjs` writes the MP3 copies that the build embeds, and needs ffmpeg.
* **modern/brand.js**, **logo.svg** and **mark.svg** hold the name, tagline, wordmark and mascot, so a name change touches two files. `modern/brand-src/logo.py` draws the wordmark. **modern/skin.css** holds the toy-box look and loads after **style.css**. **modern/story.js** lets the characters talk on the title screen with lines from **modern/rift-text.js**.
* **modern/ui.js**, **chart.js**, **controller.js**, **icons.js**, **mark.svg**, **style.css** and **index.html** contain input, layout, the field manual, upgrade shop, results and logo.

## Credits

This unofficial adaptation builds on [War Is Good Business by ltogniolli](https://github.com/ltogniolli/prototypes/tree/eba32096df3eefcf1737c71cccb35414dbf29796/war-good-business), including the Octant engine, map layout and gameplay systems. This edition adds modern unit models, a new sound bank, a depot emblem, illustrations and a custom interface. The built-in ImageGen tool produced most of the illustrations. The [prompt set](modern/assets/Artwork-Prompts.txt) covers equipment, defense and perk art. Ten newer cards, for the towers, reactive armor, active protection, the battlefields and the two generals, are 3D renders of the game's own models and of scenes built in code. The [convoy cover prompt](modern/assets/Cover-Prompt.txt) describes the factory scene in [convoy.webp](modern/assets/convoy.webp). The game embeds the WebP images locally and uses original SVG flags and icons. No music is included.

The title picture and the three portraits are 3D renders made for this game from CC0 models by Kay Lousberg (KayKit) and Kenney, recolored and combined with original shapes. The interface uses Fredoka and Shopfront, a reduced copy of Titan One renamed as its license asks. Both carry their SIL Open Font License notices in modern/fonts and the standalone HTML. The model gallery still uses Anton, Barlow Condensed and IBM Plex Mono, with their notices. Optional mesh tools use Three.js and meshoptimizer. The browser test uses Playwright.
