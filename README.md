# War Is Good Business · Modern Warfare

A 3D logistics game for the browser. You supply both armies. If either headquarters falls, you lose your two biggest customers.

[Play in your browser](https://jimmyjxu-stack.github.io/war-is-good-business/) · [Watch the 58-second guide](https://jimmyjxu-stack.github.io/war-is-good-business/preview.mp4?v=2) · [Get the playable HTML](docs/index.html) · [Controls](#controls) · [Build and test](#build-and-test) · [Combat changes](Realism-Audit.md)

![A convoy leaving the central depot as two armies fight across the desert](media/gameplay.jpg)

Start with $1.3B and 45 seconds per day. Accept a bid, send a convoy and keep enough cash for the next shipment. A sale counts when the truck arrives. Your score is cumulative profit, and the campaign ends when a headquarters falls or you run out of cash and credit.

## Play offline

Open [docs/index.html](docs/index.html) on GitHub and select **Download raw file**. If you already cloned or downloaded the repository, the playable file is in the **docs** folder.

Open the downloaded HTML in a browser with WebGL 2 and hardware acceleration enabled. The HTML contains the graphics, sounds and fonts. No server or network access is needed. The title screen starts audio on the first interaction. A browser with persistent local storage saves the best profit, tips and preferences. Leaving a running battle pauses it. Closing the page ends the current run.

## Optional play stats

On the hosted game, **Share play stats** is off by default. Turn it on at the title screen to help improve the first delivery, campaign difficulty and performance. Sharing starts with your next campaign. Turn it off there to stop reporting and remove the local browser ID. Offline copies, automated tests and browsers signaling Global Privacy Control or Do Not Track do not send play stats.

When enabled, the game sends PostHog Cloud a random browser ID that rotates after 30 days, a new random ID for each campaign, the release version, touch or desktop input, game day and reached milestones. These include the first dispatch and delivery, day and shop transitions, first upgrade, first recall and shutdown, automatic graphics reductions and how a run ended. Each event has a timestamp. The 30-day browser ID rotation is independent of PostHog’s event retention. Session replay, automatic page and click tracking and person profiles are disabled. The game never includes names, scores or page URLs in these events. Network providers can still process routine connection metadata.

The public game can submit milestones without access to the private report. Participating browser counts are estimates. A shared browser can represent several people and a single person can use multiple browsers. An unfinished campaign with no milestone for 30 minutes is an estimated stop and may resume.

The public build uses the PostHog Capture API. Only the public project token and region belong in `modern/stats-config.json`. Set this file to `null` to disable reporting. Access to dashboards and reports requires a separate signed-in connection.

## Run your first convoy

Start with **Enter**. Send rations to both armies with **1** and **7**, then use **2** or **8** to equip the weaker side. A dispatch spends the cost immediately and locks the bid until delivery. Each buyer button shows the net profit and the bid. Gold borders mark time-limited premium orders. Rapid repeat sales saturate demand. A truck is available again after it parks.

Check the front line and HQ readouts before chasing a high bid. Troops, reserves, supply and damage all matter. Deal with incoming calls before the countdown expires. After each day, compare the illustrated depot upgrades. Press 1, 2 or 3 or select a card to buy. A padlock means you cannot afford it with enough money left for another shipment. Hover over or focus on an inventory icon to see its name. Press Enter to continue.

![Three illustrated upgrades in the depot between days](media/depot.jpg)

## Controls

| Key | Action |
| --- | --- |
| 1, 2, 3, 4 | Eastern Coalition, red on the left |
| 7, 8, 9, 0 | Western Alliance, blue on the right |
| 5, 6 | Choose the first or second radio response |
| F | Use a fake recall against the leading army |
| Z, X | Brick Eastern or Western hardware |
| H, Space | Overview or focus on the front |
| V | Hide or show the supply depot |
| W A S D, arrow keys | Pan |
| Q, E | Rotate |
| P, Esc | Pause or resume |
| M, G | Mute or cycle graphics quality |
| ? | Field manual and ten-day supply table |
| 1, 2, 3 between days | Buy the corresponding upgrade |
| Enter | Start a campaign or advance a day |
| R | Restart from the results screen |

Drag to pan, scroll or pinch to zoom, and right-drag or twist with two fingers to rotate. Hover over cargo for the current tier’s benefits. Tap the cargo art on touch screens. Pause to open the manual at any time during a battle.

Graphics start on High, the maximum preset, on desktop and touch devices. Press **G** or tap the graphics button to cycle through High, Medium and Low. The browser remembers your choice. If frame rates stay low, the game can temporarily reduce quality for that session.

## Equipment and shutdowns

The four slots are logistics, weapons, protection and firepower. Equipment progresses automatically through 33 cargo types in ten days. Day 2 introduces passive exoskeletons. Day 3 introduces mortars. Firepower progresses from mortars through howitzers, M142 HIMARS, drone swarms and air support. CIWS batteries improve over time and need to reload. The campaign continues beyond day 10 with the top equipment available.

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
| 25% | 5 seconds | Disable electronics and CIWS |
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
```

Open the resulting **War-Is-Good-Business.html** at the root of this folder. The file in modern/index.html is a build template. The command accepts an optional output path. The tests exercise sales, upgrade purchases, shutdowns, CIWS, weapons, survival through day 10 and seven-truck traffic. The suite includes drone search, aircraft losses and missile accounting, truck replacement, counter-battery fire and simultaneous attacks. The roster test checks 41 meshes including infantry detail levels, shoulder tubes and the moving tank muzzle. The wreck test checks clearance along traffic routes.

To update the playable copy in **docs**, run `node modern/build.cjs docs/index.html`. The **docs** folder is self-contained and ready for static hosting.

### Optional asset rebuild

The game meshes are under **forge/lod**. The art catalog and joint names drive packing and animation. If you change a GLB, preserve part names and pivots. The following commands install the optional development tools locally, rebuild the mesh bank, and regenerate the game.

```sh
npm install
node modern/roster-build.cjs
node modern/build.cjs
node roster-test.cjs
```

For a browser integration test with Chrome installed, run `node test-campaign.cjs War-Is-Good-Business.html` after installing the development tools. Run `node day-shop.cjs War-Is-Good-Business.html` to inspect the upgrade shop across desktop and phone sizes. Each test uses a fresh browser profile and stages situations including calls, shutdowns and defeat. It saves screenshots in verify. The scenario setup lives outside the game.

### Source guide

* **modern/sim.js** and **modern/tech.js** handle combat, economics, events, the supply schedule, shutdowns and CIWS.
* **modern/traffic.js** handles lane geometry, following distances, checkpoint stops, turn reservations and reverse parking. It uses the bounds of the truck bodies and mirrors.
* **modern/engine.js**, **models.js**, **roster.js**, **roster.glsl**, **shaders.js** and **renderer.js** draw the landscape, equipment, effects and camera.
* **modern/audio.js** mixes the 26 unit cues in **modern/sfx** with positional effects, ambient weather and interface sounds.
* **modern/ui.js**, **chart.js**, **controller.js**, **icons.js**, **mark.svg**, **style.css** and **index.html** contain input, layout, the field manual, upgrade shop, results and logo.

## Credits

This unofficial adaptation builds on [War Is Good Business by ltogniolli](https://github.com/ltogniolli/prototypes/tree/eba32096df3eefcf1737c71cccb35414dbf29796/war-good-business), including the Octant engine, map layout and gameplay systems. This edition adds modern unit models, a new sound bank, a depot emblem, illustrations and a custom interface. The eight depot card illustrations were generated with ImageGen. Each illustration is embedded locally as a WebP asset. No music is included.

Anton, Barlow Condensed and IBM Plex Mono are bundled with their SIL Open Font License notices in modern/fonts and the standalone HTML. Optional mesh tools use Three.js and meshoptimizer. The browser test uses Playwright.
