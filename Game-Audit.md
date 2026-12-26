# War Is Good Business · Gameplay audit 1.6.0

## What changed for players

You can refill both HQs, sell several new defenses and still buy one perk in the same shop. Each HQ must first face the corresponding weapon. The four in-wave supply choices, deployment costs, 45-second days and day-16 technology schedule remain intact.

The largest obstacle to later technology was a runaway infantry advantage. In the old build, an army could lose all passive recruiting on day 11. Its troop cap could eventually fall to 13 against 247. At the same time, late infantry could apply six times normal siege damage before their weapon bonus. The resulting collapses left little room to act.

## Matched campaigns

These are deterministic scripts using ordinary actions. The first 32 starting seeds use Border Dispute with the same alternating field orders in both builds. Runs end on defeat or completion of day 16. A day counts as reached when it begins.

| Milestone | 1.5.0 | 1.6.0 |
| --- | ---: | ---: |
| Day 4 · anti-tank launchers | 31 / 32 | 32 / 32 |
| Day 7 · drone swarms | 29 / 32 | 32 / 32 |
| Day 10 · advanced air support | 17 / 32 | 30 / 32 |
| Day 11 · lasers and sentry rovers | 13 / 32 | 30 / 32 |
| Day 14 · rail rifles and cloaked quad | 2 / 32 | 23 / 32 |
| Day 16 · AC-130 and heavy railguns | 1 / 32 | 19 / 32 |
| Completed day 16 and delivered all 51 cargo types | 1 / 32 | 19 / 32 |

**Active supply.** The script attempts a delivery every 1.75 seconds, favors the trailing buyer, rotates supplies and can dispatch an extra truck after earning late perks. It uses recalls, shutdowns and an EMP or nuclear reset when available. Both versions sell as many defenses as the rules permit. Median completed days rose from 9 to the observation limit of 16. Thirteen updated runs still lost an HQ. Six lost West and seven lost East. The outcome is sensitive to choices. In the new build, seed 20 completed all 16 days with EMP and completed 11 with nuclear resets.

**Slower mixed play.** This strategy takes at most one action every three seconds. It alternates buyers, reacts to visible HQ health and territory, uses occasional recalls and chooses a perk. It skips field orders, radio deals and shutdowns. In 16 matched starts, day 11 rose from 3 to 14 runs. Day 14 rose from zero to four. Four delivered AC-130s and completed day 16, up from zero. Median day reached rose from 8 to 12. Days 11–13 remain challenging with this approach.

**Highest bid.** All eight profit-only runs in each build lost before day four. Seven of the new runs ended on day two and one on day three. Giving the leader every high-value weapon still costs both customers.

**Other opening conditions.** One active run per starting scenario, seeds 41–48 in game order, reached day 11 in all eight cases. Six finished day 16. Bridge Out completed 11 days and Proxy War completed 14. One run per modifier is only a smoke test.

These results are comparisons of scripted strategies. They do not predict a human player's chances. The [per-seed results](campaign-results.csv) cover 112 matched campaign runs across both releases. Profit uses each script's end point and existing display format. The active script shops at the final closing, while the mixed and highest-bid scripts stop before it.

## Findings and fixes

| Area | Evidence and change |
| --- | --- |
| Rescue time | All eight initial baseline replays ended from infantry attacks. Five HQs fell within 4.25 seconds of the last alarm, the travel time of a standard first delivery. In seed 1 an HQ went from full health to destroyed in 1.7 seconds. |
| Defense under pressure | Territorial advantage now changes the passive recruitment rate by at most 38% and troop capacity by at most 24%. Cornered troops retain a damage bonus at high pressure. The leader still recruits faster and offers larger bids. |
| Gate attacks | The first infantry volley can deal up to one second of concentrated fire. Continuing attacks share the gate frontage, starting at 7 HP per second and reaching 9.5 on day 16. The limit applies to infantry. Tank shells hit separately. Siege scaling rises by 6% a day after day six, down from 50%. Uncontested repairs restore 2.4 HP per second after a three-second delay. |
| News and logistics | News no longer favors the leader. The largest recruiting event drops from 188 to 38 on day 16. A recruiting outage lasts eight seconds and ends early if a logistics truck arrives. The alert recommends an available action. |
| Armor | In matched day-16 attacks on both sides, 18 defenders with standard weapons lost the HQ to a lone tank after about 21 seconds. A truck carrying heavy railguns dispatched after the first hit saved it. Ignored tanks remain lethal. |
| Air defense | 448 controlled trials cover both factions, 14 firepower tiers, four launch conditions and four defense configurations. They check impact or interception exactly once, ammo expenditure, aircraft losses, flares, cloak and CIWS limits. The AC-130 still requires Patriot. |
| Progression | The same four supply slots upgrade automatically. In-flight cargo keeps its original price and type. Lasers, railguns and aircraft reached players through normal sales. The full catalog replay on seed 17 completed 321 deliveries with $1.1T displayed profit. |
| Shop economy | In a ten-seed comparison that changed only the crew restriction, median completed days rose from 7 to 9.5. No run reached day 16. The broader combat changes provide the recovery window. |

## The new shop

Pick a system, then sell to either or both buyers. A completed button shows the receipt and remaining stock. You can fill up to eight orders in a closing, one per system per HQ. Orders require a relevant enemy attack and enough available cash. A full rack pays nothing and duplicate presses cannot resell it.

**Refill all** covers only missing rounds, missiles or cells in existing systems. The game quotes the minimum starting cash, settles the smallest invoices first and reuses the proceeds. It prechecks the complete batch. If cash is short, the player can sell individual refills. A reserved field operation keeps its funding. A refill leaves reload timers and installations intact. New systems are always a separate choice.

![Day six with two CIWS refills and two Iron Dome requests](media/depot.jpg)

A staged day-six browser run used normal controls for an entire 45-second wave. The two batteries intercepted ten projectiles. Refill all sold five rounds to each HQ. Two Iron Dome orders then supplied 24 missiles each. Four receipts matched the profit change and day seven began with a clear order list.

![Paid receipts from the same closing](media/defense-receipts.jpg)

## Verification and limits

- The offline build passed 158 automated tests, 41 model checks, scale comparisons, wreck clearance checks, campaign validation and the 448 defense trials.
- Chrome checks included starting, selling, a full fleet, recalls, radio responses, a shutdown, EMP and nuclear orders, multiple sales, upgrades, end-of-wave settlement, defeat and restart. The day-four depot probe checked the one-decimal amount and the full value on hover.
- The shop and HUD were checked at desktop widths from 1118 through 1440, plus 390 × 844, 320 × 568 and 844 × 390 with emulated touch. Small screens can scroll vertically. Physical phones and human win rates were untested. No new unit, cover or audio assets were introduced in this update.
- A 180-frame day-14 Chrome sample at 1024 × 640 on High had a 16.7 ms median frame and 33.4 ms 95th percentile in both builds. The campaigns diverged as recruitment changed, so this check does not isolate the cost of rendering.
- Reproduce the active comparison with `node campaign-audit.cjs --count 32` and `node campaign-audit.cjs /path/to/1.5.0 --count 32`. The earlier source must be extracted locally. Use `--variants` on the current build for the eight alternate starts. Run `node campaign-profiles.cjs --profile mixed --count 16` or `node campaign-profiles.cjs --profile greedy --count 8` on each revision. These comparisons use the current scripts with an optional previous-source path.

---

## Historical results for 1.5.0 and earlier

The following sections preserve the prior audit. The single-contract rule and earlier siege behavior have been replaced.


## Logistics and air defense

The four supply choices, combat roster and separate perk purchase are unchanged. A pair of freight trucks can pass on the reduced-width canyon road. Trucks reverse into three bays in rotation and depart empty. Their movement, doors and both exhaust plumes follow the campaign clock. They use the existing vehicle and particle batches. Factory freight leaves the player's fleet, deliveries, funds and reserves alone.

CIWS now tracks in two axes before firing. Tests cover both muzzle origins, recoil, a moving mortar, separated tracer rounds, a single airburst, and gun audio during a shutdown. A gun spends one ammunition unit per burst. The magazine starts at three and tops out at six to keep jets effective against the highest tier. Iron Dome and Patriot fire visible interceptors. A diverted missile follows a flare and still costs a round. The 448 staged encounters in `defense-audit.cjs` check resolution and ammunition use across both sides, 14 payloads, four starting conditions and four defense configurations.

Only an actual enemy threat opens an order for the opposing HQ. Installations and priced refills compete for the same one contract per wave. The browser check in `base-shop.cjs` exhausted a Patriot rack, sold 18 replacement missiles, verified the receipt and confirmed the installation stayed at level one. It also checked a full rack and a refused second contract. Brick hardware sends three visible pulses from a communications satellite to the selected HQ.

### Campaign pacing

Removing the free CIWS makes early campaigns less forgiving. The standard strategy in `validate-campaign.cjs` completed 3 to 10 days across seeds 1 through 8. A separate nuclear-reset replay on seed 20 completed day 16 with 357 deliveries, all 51 cargo types, seven installations, seven refills, 225 interceptions and $1T displayed profit. The EMP replay on seed 2 with a 45-tick dispatch interval completed ten days. These are scripted runs. They demonstrate reachability and give no estimate of player win rates.

### Browser and performance checks

The offline build passed 152 automated tests plus 41 mesh checks and the wreck clearance test. Chrome opened the standalone HTML locally. Desktop and emulated touch checks covered 1118 × 786, 1408 × 786, 1440 × 900, 390 × 844, 320 × 568 and 844 × 390. The shop, cargo illustrations, four choices, field orders, keyboard controls and campaign transitions passed. Motion and audio were reviewed in staged gameplay. Physical phones were untested.

Two isolated 300-frame comparisons of the same day 14 battle at 1024 × 640 on High ran in opposite orders, with CIWS fitted on both sides. Each version averaged 59.41 FPS in the first position and 60 FPS in the second. Both had a median of 16.7 ms and 57 draw calls. The new scenery and effects added about 20,200 median triangles, roughly 2%. Earlier 240-frame measurements varied from 40 to 60 FPS across the two versions. The isolated tests do not guarantee a frame rate under other loads.

---

## Historical results for version 1.4.1

The following sections describe earlier builds. The defense economy, capacity and cover changed in 1.5.0.

### Visual update

The offline build passed 135 automated tests plus roster and wreck checks. New geometry tests sample the water and banks at both edges, the seven parking bays and both lanes through the southern pass. Camera checks covered both ends of the river, the truck yard at full capacity and oblique views of the factory. The road is scenery. Dispatches still run between the depot and the two HQs.

The browser checks covered all 51 cargo pictures, four defense systems and 11 perks at 1118 × 786 and 1408 × 786 on desktop and 390 × 844, 320 × 568 and 844 × 390 with emulated touch. The narrowest layout uses the short cargo label for Smart Ammunition. The full description opens on tap. The campaign, field orders, recalls, hardware shutdowns, defense sales, purchases and day transitions passed separate integration checks.

### Frame timing

Headless Chrome 159 ran a staged day 14 battle with 192 infantry, four ground machines and three shipments. Both builds used High graphics at 1024 × 640 and seed 86. The simulation outcomes matched throughout. Each 360-frame comparison ran again in reverse order.

| Capture order | Version 1.4 | Version 1.4.1 |
| --- | ---: | ---: |
| Original first | 59.51 FPS | 59.51 FPS |
| Update first | 60.00 FPS | 59.67 FPS |

All four runs had a median frame time of 16.7 ms. Each build averaged 54 draw calls. The scenery adds 10,066 triangles per frame. An earlier 120-frame comparison recorded 42.86 FPS for the update and 59.02 FPS for the original despite nearly identical 95th percentile frame times. The short reverse run reached 58.07 and 60.00 FPS respectively. The cause of the first slowdown is unknown. No physical phone was tested.

To repeat the longer check, run `node frame-audit.cjs previous.html docs/index.html 0 360` and then swap the two files.

## Version 1.4 gameplay audit

## Campaign and controls

**The decision after a wave is who gets protected.** The leading army can offer better terms. Reinforcing the weaker HQ may keep both customers in the war. Sell one system, buy one perk and reserve a field order in any sequence. Each is optional. The next wave starts only when you choose it.

### What changed

- **Supply stays simple.** Four categories keep their place as 51 cargo types unlock. Multiple trucks can carry firepower at once. A day 15 swarm stays a swarm in transit when day 16 unlocks the AC-130.
- **Defense sales now change combat.** Each buyer shows HQ health and net income. The first offer matches the next threat. The selected HQ gains a visible, permanent installation or upgrade. Repeat business there pays less. A sale credits cash and score once and leaves deliveries unchanged.
- **Perks now compete.** A normal hand offers fleet, revenue and survival choices. A damaged HQ or truck can influence the survival card. Armored Cabs, Service Contracts and Field Engineers join eight existing choices. Inventory shows both armies’ defenses.
- **Orders keep their closing price.** An EMP destroys deployed machines and disrupts electronics for eight seconds. A nuclear reset clears both armies and leaves 15 seconds of fallout. Both preserve trucks and installations. The shop protects funds for an order and another shipment.
- **Touch screens show buyers and profits.** Keyboard hints and routine ammo readouts are hidden. Cloaking, breakdowns, buyer anger and immobilization have distinct feedback. Decoys remain visible when released. No flare count appears.

### Pacing and failure

The same automated player ran eight seeds with alternating field orders. It prioritized profit and generally reinforced the trailing side. It completed **16, 10, 11, 6, 7, 8, 16 and 9 waves**, with 83 defense sales and 83 perk purchases in 83 completed waves. Four runs cleared ten waves. Two delivered all 51 cargo types. Seed 1 made 342 deliveries, 412 interceptions and 11 shutdowns and crossed $1T. Seed 7 reached $988.3B.

**Balance watch.** Late technology is attainable, but this strategy reached it twice in eight runs. No human completion rate was measured. Track where players lose their first HQ before raising damage or changing inflation again. The price curve stops rising after day 16. Cash math retains the full amount, with compact labels and exact values on hover.

---

## Combat and counterplay

**448 staged encounters** measured the same shipment against 120 stationary infantry for 20 seconds. Each table entry is mean infantry deaths across four seeds and both directions. The four configurations are an unavailable gun, stock CIWS, one extra CIWS round and the named specialist with stock CIWS. No other deliveries, armed defenders, weather, reinforcements or tanks intervened.

| Day | Incoming load | Gun off | Stock | Extra round | Specialist | Losses |
|---|---|---:|---:|---:|---|---:|
| 3 | Mortars | 4.88 | 4.88 | 4.88 | Iron Dome | 3.75 |
| 4 | Heavy Mortars | 5.63 | 5.00 | 5.00 | Iron Dome | 4.38 |
| 5 | Howitzers | 9.38 | 8.25 | 8.25 | Iron Dome | 3.50 |
| 6 | M142 HIMARS | 6.38 | 5.63 | 5.63 | Iron Dome | 2.50 |
| 7 | Drone Swarm | 18.25 | 8.88 | 8.88 | Laser | 3.13 |
| 8 | Advanced Drone Swarm | 21.63 | 16.25 | 16.25 | Laser | 9.75 |
| 9 | Attack Helicopters | 16.38 | 9.75 | 9.13 | Patriot | 5.13 |
| 10 | Advanced Air Support | 38.50 | 24.88 | 21.13 | Patriot | 3.75 |
| 11 | Hunter Drones | 23.00 | 6.38 | 6.38 | Laser | 3.75 |
| 12 | Drone Carrier | 13.25 | 4.50 | 2.50 | Patriot | 0.13 |
| 13 | Saturation Swarm | 46.00 | 20.13 | 17.88 | Laser | 9.50 |
| 14 | Cloaked Quad Gunship | 66.75 | 54.63 | 54.13 | Patriot | 38.88 |
| 15 | Rolling Swarm | 58.75 | 17.50 | 16.50 | Laser | 10.75 |
| 16 | AC-130 Gunship | 119.50 | 119.50 | 119.50 | Patriot | 95.50 |

### How to read the results

- **CIWS** shares ammunition across airborne threats. One extra round helps most when the gun would otherwise reload mid-attack. Its value against isolated early salvos was negligible. Reload timing could even cost an interception against a rolling swarm.
- **Iron Dome** acquires descending rounds within 58 game units. Its two shots reload in six seconds. **Lasers** acquire drones within 54 units and reload three pulses in four seconds. Spent projectiles cannot hit or be intercepted again.
- **Patriot** locks on to exposed combat aircraft across the map, with a 1.65-second firing interval and an eight-second reload. It ignores transports and cloaked targets. Only Patriot reaches the AC-130. All eight defended gunship trials ended in a shootdown, but each gunship still fired six bursts. Specialist upgrades reduce reload times.
- **Tanks at the gate** draw defensive fire from nearby infantry on both sides, even without rockets. Tests covered obstacles, escorts, recall, shutdowns, destroyed hulls and the return to marching. An advancing tank can run troops over. A stationary one cannot.

---

## Graphics and performance

**No measured frame-rate loss in the paired scenes.** The new terrain includes baked vehicle tracks, worn shoulders, riverbanks and apron shading. Lighting, water color, glare and shadow contrast were retuned. High quality limits depth-of-field filtering to nearby objects, with four samples. Each new battery becomes part of its HQ mesh when installed, avoiding another draw call per system.

### Matched day 14 replay

Chrome 159 reported ANGLE Metal on Apple A18 Pro. The offline replay began with 192 infantry, four mechs, active air support and three convoys. Camera, seed, quality and simulation step were fixed. The viewport was 1024 × 640. Both builds rendered High at full size with 4× multisampling and Low at 717 × 448.

| Scene | Frames per build | 1.3.1 FPS | 1.4 FPS | Median ms | 95th percentile ms |
|---|---:|---:|---:|---:|---:|
| High, stock | 90 | 48.2 | 55.1 | 16.7 → 16.7 | 33.4 → 33.3 |
| High, stock, 1.4 first | 180 | 46.8 | 47.2 | 16.7 → 16.7 | 33.4 → 33.4 |
| High, equipped | 180 | 48.9 | 52.2 | 16.7 → 16.7 | 33.4 → 33.4 |
| Low, equipped | 180 | 60.0 | 60.0 | 16.7 → 16.7 | 16.7 → 16.7 |

The equipped replay adds every battery model to both 1.4 HQs while keeping their new weapons idle so combat stays identical. Median geometry increased from 1,042,156 to 1,052,780 triangles. Draw calls stayed at 57 on High and 55 on Low. Separate live battles checked firing and effects. Host load varied. These short comparisons cannot predict sustained performance on every device.

### Verification and limits

- **133 automated tests passed.** The mesh check covered 41 models. Seven-truck traffic stress finished all 2,007 issued trips, including cancellations and special traffic. Clearance checks covered all four wrecks.
- **Browser controls passed.** Desktop, pointer and emulated touch covered 320 × 568, 390 × 844 and 844 × 390 phone layouts. Checks included starting, calls, pause, camera, settings, selling, skipping, reserved funds, reboot, loss and restart. The smallest shop scrolls vertically.
- **Audio.** All 26 cues decoded. The offline stress mix stayed below clipping. Mute and pause reached silence. Stereo position and resumption passed. Listening used an offline mix because live audio capture stalled. Physical phones and thermal endurance remain untested.
- **Reproduction.** See the README for the browser, simulation and frame comparison commands. All gameplay numbers refer to this local build. Scripted battles and staged screenshots illustrate specific scenarios.
