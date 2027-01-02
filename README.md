# War Is Good Business · Modern Warfare 1.6.7

A 3D logistics game for the browser. You supply both armies. If either headquarters falls, you lose your two biggest customers.

[Play in your browser](https://jimmyjxu-stack.github.io/war-is-good-business/) · [Watch the 41-second preview](https://jimmyjxu-stack.github.io/war-is-good-business/preview.mp4?v=1.6.0) · [Get the playable HTML](docs/index.html) · [Controls](#controls) · [Build and test](#build-and-test) · [Game audit](Game-Audit.md)

![A satellite sends a shutdown command to Eastern HQ over the factory and battlefield](media/gameplay.jpg)

Sell rockets to both armies. Once each HQ faces incoming rockets, sell them both Iron Dome. When the interceptors run out, sell them the refills. The preview shows staged gameplay from v1.6.

Start with $1.3B and 45 seconds per day. Accept a bid, send a convoy and keep enough cash for the next shipment. A sale counts when the truck arrives. Your score is cumulative profit, and the campaign ends when a headquarters falls or you run out of cash and credit.

## Changes in 1.6.7

The title screen has a **Support** button with one optional Ko-fi link, a way to share the game and a link to the studio's other games. The results screen has **Share result**. Neither changes play. See [Support and sharing](#support-and-sharing).

## Changes in 1.6.6

Campaign stats now show whether a campaign was a restart, how many campaigns a browser has played and its total battle time across all of them. The totals are counted on the device. There is still no player ID. The start screen and field manual say so.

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

**Share result** on the results screen copies a short summary, or opens the share sheet on a phone. It lists the scenario, days survived, profit and one square per day for the army that led at dusk: red for East, blue for West, white for level. Nothing is sent unless the player shares it.

The panel lives in `modern/studio.js`. The Ko-fi block between the `xu-support` markers is managed by the studio support kit in the private asset library. Building with `WGB_STORE=itch` leaves it out. Link previews use `docs/card.jpg`.

## Campaign stats

The [hosted game](https://jimmyjxu-stack.github.io/war-is-good-business/) automatically sends play stats to PostHog Cloud in the US. Starting with 1.6.5, the game has no analytics switches and no visitor ID. Each campaign and visible page load uses a separate random ID. The game clears the return-visit ID that older builds stored. Starting with 1.6.6, the browser also keeps running totals of campaigns, restarts, days played and battle time, plus the date and time it last played. It sends the totals with each campaign as whole numbers and never sends the dates. They are not an ID, but someone reading the raw events could match campaigns from one browser by their totals, especially for a frequent player or while few people play. An earlier opt-out or a browser privacy signal stops the totals and deletes any already saved. The game honors earlier denials and browser Do Not Track and Global Privacy Control signals. Offline copies, previews and ordinary automated tests send no stats.

Reports include event times, game version, input type and game day. They exclude names, scores, page URLs and referrers. Requests omit cookies, disable GeoIP enrichment, set the IP property to null and disable person profiles. The service receives connection metadata, including an IP address, when handling requests. The game has no session recording or automatic click capture.

### Reading the reports

| Event | What it counts |
| --- | --- |
| `wgb_pageview` | One visible page load with stats enabled. Returning to the title or restarting in that tab adds no view. |
| `wgb_start` | A campaign started. Count distinct `run_id` values for plays. From 1.6.6 it adds `run_n`, `session_run`, `play_days` and `new_day`, explained under [Replays and time per player](#replays-and-time-per-player). |
| `wgb_dispatch`, `wgb_delivery`, `wgb_upgrade` | First truck sent, first delivery and first upgrade in a campaign. |
| `wgb_purchase` | Each completed in-game upgrade, defense installation, ammunition refill or executed operation. Group by `category` and `item`. The first upgrade also triggers the milestone above. |
| `wgb_progress` | One checkpoint at 15, 30 and 45 seconds of each battle day. Use `day` and `checkpoint_seconds` together. |
| `wgb_dawn`, `wgb_day` | The shop opened after surviving a day, then the next day started. Count `wgb_day` with `day = 2` for Day 2 starts. |
| `wgb_pause`, `wgb_resume` | A battle paused or resumed. A pause records its reason, including backgrounding the tab or opening the field manual. |
| `wgb_hidden`, `wgb_pagehide` | The page was hidden while already paused or shopping, or the browser signaled a page departure. A departure can be a close, reload or navigation. A cached page (`persisted = true`) may return. Neither event means a confirmed retirement. |
| `wgb_recall`, `wgb_shutdown`, `wgb_reduced` | First recall, hardware shutdown and automatic graphics reduction in a campaign. |
| `wgb_studio` | An action in the studio panel, in builds that have one. `action` is `open`, `tip`, `site`, `share_result`, `share_game` or `preview`. Each has its own random ID and no `run_id`. |
| `wgb_hq`, `wgb_broke`, `wgb_retire` | An HQ fell, the player ran out of credit or the player ended the campaign from Pause. End events include `end_reason` and `days_survived`. A closed tab may have no end event. |

Starting with 1.6.2, `active_seconds` is cumulative real time in a visible, unpaused battle, including time when the player is watching. `game_seconds` is cumulative simulation time and may advance more slowly on a busy device. Use the maximum per `run_id`, never the sum of event values. For campaigns without an ending, the last recorded duration is a lower bound. Browsers can close without sending a final event. Earlier builds can report false retirements on truck returns and miss later events. Exclude those builds when measuring time to quit or Day 2 progression.

From 1.6.5 on, count distinct campaigns. Unique browsers and repeat starts cannot be determined from these IDs. From 1.6.6, use the totals below instead. Keep older linked campaigns separate when comparing releases. Exclude test build `0.0.0` and any event with `is_test = true`.

### Replays and time per player

`active_seconds` is the time in one campaign. `player_minutes` is the time one browser has spent across all of its campaigns. Both count battle time only. Every browser starts from zero on its first campaign in 1.6.6 or later, whatever it played before.

| Property | On | Meaning |
| --- | --- | --- |
| `run_n` | `wgb_start` | Which campaign this is for the browser. 1 is its first. |
| `session_run` | `wgb_start` | Which campaign this is in one sitting. Above 1 is a restart. A sitting ends after 30 minutes without a stats event and survives a page reload. Playing on in a paused campaign after such a break begins a new sitting, so the next start is 2. |
| `play_days` | `wgb_start` | Calendar days this browser has started a campaign on, in the player's time zone. |
| `new_day` | `wgb_start` | True for the first campaign of a calendar day. |
| `player_minutes` | Every campaign event | Whole minutes of battle across every campaign in this browser, this one included. On `wgb_start` it is the total before the campaign. |
| `player_minutes_from` | Every campaign event | Where the stretch of that total added by this campaign begins. It only moves during a campaign if the player also plays in another tab. |

Each browser passes every count once, even with the game open in two tabs, so totals per player need no ID. Players are starts with `run_n = 1`. Players who came back for a second campaign are starts with `run_n = 2`. Players who returned on a second day are starts with `play_days = 2` and `new_day = true`. Players who reached 30 minutes in total are campaigns with an event where `player_minutes_from` is under 30 and `player_minutes` is 30 or more.

A player here is one browser. A second device, a private window or cleared site data counts as a new player, and Safari can clear the totals after a week without a visit, so returns are more often missed than invented. Totals also move on while requests are blocked or offline, so a count can be skipped: a browser whose first campaign never arrived is missing from players. Up to 15 seconds of battle can be missing when a browser closes without warning. When storage is blocked, the campaign is sent without these properties.

Only the public project token and region belong in `modern/stats-config.json`. Set this file to `null` and rebuild to disable reporting. Access to private reports requires a separate signed-in connection. For silent checks on GitHub Pages, append `?noanalytics`, `?seed=1` or `?war=trial` to the URL. To verify ingestion intentionally, load the game in a fresh tab with the exact fragment `#stats-test`. This allows automated verification on the published host and tags every event with `is_test = true`. Test campaigns keep their own totals and never count toward a player's. Opt-outs and browser privacy signals still apply.

## Run your first convoy

Choose **Start campaign**. Send rations to both armies, then equip whichever side is struggling. Tap or click a buyer’s profit under an item to send a truck. The dispatch spends your cargo cost immediately and locks in that bid through delivery. Gold borders mark time-limited premium orders. Rapid repeat sales lower demand. A truck can take another order after it parks.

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
| Enter | Start a campaign or advance a day |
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

### Source guide

* **modern/sim.js** and **modern/tech.js** handle combat, economics, events, the supply schedule, shutdowns, field orders and base defenses.
* **modern/freight.js** animates factory freight and **modern/satellite.js** handles the overhead relay. **modern/traffic.js** handles lane geometry, following distances, checkpoint stops, turn reservations and reverse parking. It uses the bounds of the truck bodies and mirrors.
* **modern/engine.js**, **models.js**, **roster.js**, **roster.glsl**, **shaders.js** and **renderer.js** draw the landscape, equipment, effects and camera.
* **modern/audio.js** mixes 27 sound cues in **modern/sfx** with positional effects, ambient weather and interface sounds.
* **modern/ui.js**, **chart.js**, **controller.js**, **icons.js**, **mark.svg**, **style.css** and **index.html** contain input, layout, the field manual, upgrade shop, results and logo.

## Credits

This unofficial adaptation builds on [War Is Good Business by ltogniolli](https://github.com/ltogniolli/prototypes/tree/eba32096df3eefcf1737c71cccb35414dbf29796/war-good-business), including the Octant engine, map layout and gameplay systems. This edition adds modern unit models, a new sound bank, a depot emblem, illustrations and a custom interface. The built-in ImageGen tool produced the illustrations. The [prompt set](modern/assets/Artwork-Prompts.txt) covers equipment, defense and perk art. The [convoy cover prompt](modern/assets/Cover-Prompt.txt) describes the factory scene in [convoy.webp](modern/assets/convoy.webp). The game embeds the WebP images locally and uses original SVG flags and icons. No music is included.

Anton, Barlow Condensed and IBM Plex Mono are bundled with their SIL Open Font License notices in modern/fonts and the standalone HTML. Optional mesh tools use Three.js and meshoptimizer. The browser test uses Playwright.
