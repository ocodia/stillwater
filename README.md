# Stillwater · v0.7.5 Beneath the Surface

A no-build 3D Scottish loch prototype. Float fish for brown trout and European perch, or lower a bottom rig for Arctic char from the anchored dinghy. Overview shows the loch from above.

## Run on the Mac mini

Open Terminal and run:

```sh
cd ~/Documents/Stillwater
python3 -m http.server 8011 --bind 127.0.0.1
```

Open [Stillwater on Mini](http://127.0.0.1:8011/) in a browser with WebGL 2. No npm install, build step, account or Blender is needed. Three.js r170 is bundled under its [MIT licence](assets/vendor/THREE-LICENSE.txt). Don't open `index.html` as a file; the browser loads ES modules over HTTP. Stop the server with Ctrl+C. If port 8011 is already serving Stillwater, reuse it; if it serves another project, choose a free port and change the URL to match. The optional `npm start` script uses port 8000 and binds to all interfaces for testing on a trusted LAN.

Auto and High show real-time reflections and nearby soft sunlight shadows. Eco, Overview and underwater views skip both extra passes. Look for the bothy lantern at dusk and mixed pine and birch woods on the rocky shores.

## Controls

Walk with WASD, the arrow keys or the on-screen arrows. Drag to orbit around the fisherman and scroll or pinch to zoom. Select Overview for the full loch and use the movement controls to pan. Select Overview again to return to the fisherman where you left him. Jetty resets the fisherman to the start. Auto cycles rendering quality.

The loch starts at 08:00. Expand **Loch time** to set the time directly or choose **Normal** (48 minutes per day), **Slow** (96 minutes per day), or **Paused**. You can set the time while paused. Weather and play continue at their usual pace. Jetty and Overview preserve the time, clock speed and weather.

The **Weather** menu starts in **Auto** and shows the current conditions. The forecast gradually changes cloud cover, wind, visibility and lighting. Select **Clear**, **Cloudy**, **Overcast**, **Mist**, **Drizzle** or **Rain** to hold those conditions. Switching presets or returning to **Auto** takes eight seconds.

Clouds drift with the wind. Choose **Drizzle** or **Rain** and look across the loch for wind-slanted streaks and expanding rings on the water. **Eco** reduces rain detail, and **High** draws more streaks.

Watch for flocks over the loch, small insects fluttering over the bank and an occasional fish back and pair of rings at the surface. The rises come from resident trout feeding near the surface and can happen while you are walking or rowing. A larger splash at your float still signals a bite.

Select **Sound off** to enable the loch soundscape and gameplay cues. Expand **Ambient** to set the level of wind, water, rain and birds. At 0% the gameplay cues are still audible. Listen for different footfalls on the jetty and bank, oars dipping into the loch, the cast, and splashes as the float and trout hit the water. Water ambience is clearest near the shore or on the loch, and birds are most active in mild daylight. Select **Sound on** to mute all sounds. Audio pauses when the tab is hidden. A reload starts silent with the ambient level at 100%.

From the jetty start, walk a few steps toward shore until **Board dinghy** appears. Select it or press **E** to get in. Hold **W** to row forward or **S** to row backward, and use **A / D** to turn. The arrows and on-screen controls work the same way. Tap for a short docking stroke or hold for repeated pulls. Release to coast and use the opposite direction to brake. Allow several metres to slow from cruising speed. The oar beside the jetty stays tucked in until it clears the deck.

The fisherman leans into each stroke, pulls against the water and feathers the blades on recovery. The dinghy pitches with his weight and rolls with turns and waves. Watch the blades throw drops and leave small swirling rings as the bow pushes water aside. The stern wake follows turns and fades as you coast. Row parallel to a nearby bank and look for the delayed wash. Compare **Clear** and **Overcast** to see how the wavelets change over the gravel.

Away from the jetty, release the rowing controls and let the dinghy slow. Select **Drop anchor** or press **Q** when the button becomes available. The hull stays in place but still rocks in the waves. Select **Fish** or press **E** to fish while seated. Drag or use the left and right arrows to aim in any direction; aim towards open water if a cast is rejected. Cast, hook, reel and release as on the bank. Boat catches record the hook location in loch coordinates (metres from the world centre).

Select **Leave**, **E** or **Esc** to stow the rod and return to the anchored boat. Select **Raise anchor** or press **Q** to resume rowing. Overview preserves the anchor but stows the rod.

On the return trip, slow down alongside the jetty until **Step onto jetty** appears, then select it or press **E**. The dinghy waits where you leave it. Overview keeps your seat, and **Jetty** resets both the fisherman and the boat to their starting positions.

Walk off the jetty, then turn right and follow the bank past the bothy door. The pale ring marks the fishing spot. When **Fish** appears, select it or press **E**. Drag or use **← / →** to aim. Hold **Space** or **Hold to cast** to charge, then release to cast. Once the float lands, hold **Space** or **Hold to reel** to retrieve it. Release to pause.

Brown trout move, feed and rest across the whole loch. A fish has to find and reach the bait before it can take it. Nearby fish may pass too far away, stay in cover, feed elsewhere or turn away during an approach. A quiet cast can sit indefinitely. Try a different depth or spot if the water is quiet. When the float dips and the bite prompt appears, press **Space** or **Set hook** within two seconds. Release when the fish pulls and hold to reel when it rests. Keep reeling once it tires to lift it out of the water.

Select **Cutaway** or press **U** while walking, rowing, or anchored. The side-on view keeps the fisherman and lakebed in frame. The depth trace marks the spot below the hull or the nearby shelf being measured from shore. Watch the trout and bed as you row, then slow down and drop anchor at the spot you choose. Drag sideways to change the viewing angle. Scroll or pinch to zoom.

Once a rig enters the water, the cutaway follows the bait or hooked fish. The scale starts at **0 m** at the wave surface. Retrieving the line, landing or losing a fish, and stowing the rod all return to the local survey. Toggle **Cutaway** again to restore the surface camera.

To fish for **Arctic char**, row straight out from the jetty and open **Cutaway** as the depth reaches roughly **25–30 m**. Look for dark-backed fish with warm-coloured fins travelling below the trout. Drop anchor, select **Fish**, and choose **Bottom** under **Rig**. Aim into open water and select **Lower bait** or press **Space**. The weight lowers the bait to roughly **3 m above the bed**. Use **− / +** or **[ / ]** to raise or lower it by 1 m, then leave it still for a nearby char to investigate. When the rod tip dips, press **Space** or **Set hook**, then reel between runs to bring the fish up from the depth where it bit.

**Reedbank** is on the shelf beside the bothy. Make a short cast from the bank marker to land near the cattails and lily pads. From the jetty, row out past the end of the deck, turn left to follow the bank toward the bothy, then anchor outside the reeds and cast back toward them.

To watch perch before casting, open **Cutaway** at the bank marker and walk a little farther along the bank toward the cattails, or stop in the dinghy beside the shelf. Two shoals of smaller perch circle the reeds and rocks. Three larger perch travel alone between feeding patches along the shelf. Nearby oars, the anchor, footsteps close to the water and the splash of a cast can scatter the shoals. For perch, make a short cast near cover, lower the bait to around **0.84–1.09 m**, and let it sit still while the fish regroup. A perch may inspect the worm and swim away.

Reed beds continue along the shore past Reedbank, and two more stretches wrap around the far end of the loch. Find them in **Overview**, then take the dinghy and open **Cutaway** to look for shoals just beyond the reeds. Anchor far enough offshore for a short cast back toward the cover.

The float rig starts each cast with the bait **0.34 m** below the surface. Once the float lands, select **− / +** or press **[ / ]** to raise or lower the bait by 0.25 m. The readout shows the bait's current depth. The rig stops above the lakebed in shallow water. A depth change interrupts an approach, so give the bait time to settle again. The controls appear in both fishing views and hide while reeling, during bites and during fights.

The landing summary shows the fish's species, length, weight, location and catch time. Select the release button or press **R** to return the fish to the loch. You can fish again once it swims away. Select **Catch log** to review your catches, newest first. Catches are saved in your browser and available after a reload at the same address.

Select **Leave** or press **E** or **Esc** to return to walking or the anchored dinghy. Jetty and Overview also pack away the rod.

## Developer fish view

Open [Stillwater with Fish debug](http://127.0.0.1:8011/?fishDebug=1) and expand **Fish debug**. Use **Population** to view trout, Arctic char, all perch, solitary perch, a reeded stretch, or a particular shoal. **Positions** marks the fish. **Movement and goals** shows headings, shoal links and resident routes.

Enter a valid **Fish ID** in the chosen population and the camera follows that fish underwater. Drag to orbit and scroll or pinch to zoom. Clear the ID, select **Stop following**, or press **U** to return to your previous view. Turn on **Behaviour and bait** to see the fish's current state, recent decisions and, for char, the simulated water profile. Leave the ID blank for automatic inspection of a fish at the line or near the player. Use `&fishSeed=95` for a reproducible alternate population. Reloading restarts the seeded population, and restarting at the jetty preserves the current fish.

## Bothy and jetty review

[Watch the arrival and compare eleven views](docs/landing/weather/index.html) or [revisit the first study](docs/landing/index.html). Walk to the teal door at dusk, switch to Rain and look along the boards. Check the waterline from the dinghy and in Cutaway. Use `?simpleLanding` for the procedural fallback.

## Woodland review

[Watch the two rowing clips and compare ten woodland views](docs/woodland/loch/index.html). Approach the bothy from the water, look beneath the southern birches and row along the northwest reeds. Compare Clear with Rain, check silhouettes against their reflections and verify that Overview returns to the same boat position.

## Landscape review

[Compare ten views around the loch](docs/landscape/index.html) using the divider. In the game, walk up the jetty to the worn path, follow its branch to the bank fishing spot, then return to the dinghy and look back at the bothy. Check the transition from loose shoreline stones to the submerged shelf in Cutaway.

## Checks before and after a change

See the [v0.6.6 verification report](docs/V0.6.6-VERIFICATION.md) for the combined regression and the desktop and tablet simulator measurements.

1. Run `node tests/loch-bed.mjs`, `node tests/sheltered-bay.mjs`, `node tests/rocky-shelf.mjs`, `node tests/fish.mjs`, `node tests/angler.mjs`, `node tests/headlands.mjs`, `node tests/landing.mjs`, `node tests/landscape.mjs`, `node tests/loch.mjs`, `node tests/rowing.mjs`, `node tests/water-effects.mjs` and `node tests/scene.mjs` from the project root. This checks the loch clock and lighting, scene generation, the walking route, dinghy boarding and disembarking, and bank and boat catch-and-release.
2. Open the local URL. Confirm the loading message clears, the loch and water render, the boat rocks at the jetty, and the FPS/draw counter updates.
3. From the starting view, walk forward along the centre of the jetty until both feet are on the bank. Turn right toward the bothy, approach its door, then walk back onto the jetty. Check the deck edge, the wall and the follow camera on the turn. Toggle Overview at the bothy and check it returns to the same position. Try Jetty, orbit, zoom, lighting and quality. Check the browser console for errors. After changing touch input, also try the touch arrows and pinch on a touch device.
4. Enter fishing at the bank ring. Aim, charge a cast, and confirm the float arcs out, splashes down and waits. Reel partway, pause briefly, then retrieve until the cast control returns. Try a second cast with a shorter charge.
5. Wait for the trout to approach the bait. Reel briefly and confirm the approach stops, then pause and wait for the trout to find the bait again. Confirm the hook prompt and timer appear when the float dips. Let the timer expire on one cast. On the next cast, set the hook and confirm the trout breaks the surface as it pulls. Reel between runs. Start another fight and use Leave or Overview to clear it. Repeat with the on-screen fishing buttons when checking touch input.
6. Land a trout and check that it hangs from the line while the summary appears. Select **Release trout** and watch it splash down and swim away. Confirm the cast control returns and the summary reports the release. Open **Catch log** and confirm the catch appears once with matching details. Reload, open the log again, and confirm the catch is still there.
7. Board the dinghy, row out to the loch, steer both ways and release the controls to coast. Watch the hull pitch and roll as waves pass and check that the wake curves behind the boat and fades after it stops. Check blade entry, spray and fading eddies during a pivot. Reverse and check the trails stay separate. Compare shoreline wash at the gravel bank and in the sheltered bay in **Clear** and **Overcast**. Toggle Overview and confirm you stay aboard. Row back, slow alongside the jetty and step ashore. Reboard where you left the boat and confirm the hull cannot pass through the jetty or climb the bank. Repeat with the on-screen controls, then use Jetty while aboard to confirm both the fisherman and the boat return to the start and the old wake clears.
8. Row into open water and slow down. Drop anchor with Q or the button; confirm rowing and steering do not move the hull, waves still rock it and the wake disappears. Enter Fish and aim in multiple directions. Cast towards open water and verify the bait, bite and fight. Try casting towards shore when close enough; confirm the guidance to aim towards open water appears if the cast is obstructed. Land and release a trout, check that it enters the water beside the boat, and confirm its catch log entry shows loch coordinates and survives reload. Leave fishing and use Overview, then return and check the boat stays anchored. Raise anchor and row again. Try Jetty while anchored. Repeat anchor and fishing controls on a touchscreen.
9. Move the **Loch time** slider through dawn, noon, dusk and night. Check that the sun, sky, fog and water change together and that the fisherman and float remain visible at night. Set 23:59 and watch the clock pass through midnight. Try Overview and Jetty and confirm the clock keeps advancing. Cast from the bank at dusk and land and release a trout from the boat at night.
10. Leave **Weather** in Auto for about a minute and watch the sky and water change. Choose Mist and check that the hills fade gradually. Switch to Rain before the mist transition finishes, and check that the waves rise smoothly. Try a cast during a weather transition from the bank and while anchored. Check that the float follows the water, the anchor holds position, and the catch can be released and saved. Return to **Auto** and check that the forecast resumes from the conditions already on screen.
11. Look across the loch in Cloudy and watch the two cloud layers drift. Compare Drizzle and Rain at the jetty and in the dinghy. Check that streaks lean with the wind and that the small rain rings leave the float and bite splash readable. Try each quality preset, then switch to Clear and watch both effects fade out.
12. Confirm the game starts silent. Select **Sound off** and listen near the jetty in Clear morning weather. Choose Rain and wait for the rain sound to build. Set the clock to midnight and listen for the bird calls to fade. Toggle Overview and check that the water and rain soften. Hide and restore the tab, then mute and re-enable sound. Reload and confirm the game starts with sound off.
13. With sound enabled, walk from the jetty onto the bank. Listen for the change in footfalls and check that they stop at a barrier. Row out, coast and anchor, listening for the oars to fall quiet. Cast from the bank and boat, checking that the cast and float impact sound separately and that canceling the charge or casting into shore stays quiet. Land and release a trout to hear the splash on contact. Mute sound and repeat a few steps and a cast to confirm the toggle covers gameplay cues.
14. Choose Clear in morning light and watch from the jetty. Look for the near-shore flock and insects along the bank. If a resident trout feeds near the surface, check for a brief fish back and soft rings. Switch to Rain and let the weather settle, then try Clear at midnight. Return to morning and check that bird and insect activity picks up again. Check Eco and High and cast from both the bank and the dinghy. The float and bite splash should still be easy to follow.
15. Open **Loch time** and compare Normal and Slow. Pause at 23:59, use the time slider, then resume and check midnight rollover. Change the weather and try fishing with the clock paused. Set **Ambient** to 0% with sound enabled and check that footsteps or casts still sound. Raise the level and listen for the ambience to fade in. Set the volume again with sound off, then opt in and check that it starts at the chosen level.
16. Open **Cutaway** from the jetty. Walk towards the bank and check that the view tracks the fisherman and marks the local or nearby bed. Board the dinghy and toggle the view while rowing. Check that steering stays active, the depth trace follows the hull, and nearby trout are visible with the rod stowed. Slow to anchor, cast and verify the scale moves to the bait. Retrieve or land a fish and verify the local survey returns. Try drag, scroll and pinch at both shallow and deep sites, and check Overview and Jetty.
17. Make a short cast from the bothy marker. In Cutaway, check that the reeds and lily pads meet the waterline and the submerged plants and rocks sit on the shelf. Raise and lower the bait with the buttons and bracket keys and compare the moving leader and readout. Lower it to the bed limit in rain, then retrieve it over the rising shelf. Interrupt an approaching trout by changing depth, wait for it to return, and complete the catch. Repeat the depth change from the anchored dinghy with touch controls.
18. Enable Fish debug and compare positions and movement in Overview with the rod stowed. Track an ID through a camera change and a Jetty reset. Watch a cast held away from fish, then find an investigating trout and follow its decision, hook and release by ID. See whether a short retrieve changes the fish's decision.
19. Open Cutaway with the rod stowed at Reedbank. Watch both perch shoals circle their cover and dip towards the bed. Row near them or drop anchor and look for fish darting away in different directions. Wait at anchor and check that the same shoals swim back. Make a short cast beside the cover and check for a local reaction when the float lands. Retrieve or stow the rod to return to the survey.
20. Leave a short Reedbank cast at the default depth, then lower the bait to about 1 m and let it settle. Hook a perch, check that its striped body follows the line in the cutaway, and release it after landing. Confirm one European perch catch with matching measurements in the log after reloading. Repeat from the dinghy and check the logged coordinates.
21. In Fish debug, switch from trout to all perch and enable **Movement and goals** and **Behaviour and bait**. Drop anchor near Reedbank and watch the counts change as the shoals scatter and regroup. Select **Solitary perch** and follow an ID through multiple feeding waypoints. Compare the overlays in Overview and Cutaway.
22. In Overview, check the reeds and perch marks along the Reedbank shore and both northern shores. Select each shore in Fish debug. In Cutaway from an anchored dinghy, check that the reeds root on the shelf and a nearby shoal reacts to the anchor and can reach settled bait.
23. In Cutaway, row out from the jetty and scout the shelf at 25–30 m. Open Fish debug, select Arctic char, enter a Fish ID and watch it swim or rise to feed. Try trout and perch IDs, then clear the ID, visit Overview and return to the jetty. Check that the local survey and normal input return when tracking ends.
24. At anchor over the deep shelf, select **Bottom** and watch the weight descend in Cutaway. Trim the bait depth by a metre and wait for a char to reach it. Check the rod tip and two-second hook prompt. Reel during rests, watch the fish rise, then release it and check for one char record with matching measurements and loch coordinates. Check catch-log persistence after reload and repeat the rig selection and depth controls with touch.
25. In Cutaway, visit the [sheltered bay](docs/LOCH-BED-PLAN.md) off the northwest reeds at X −165.8 m, Z −376 m, heading 1.30 radians. Compare noon with 17:16 in Clear. Orbit and zoom to check the roots and distant leaves. Anchor, make a short float cast and adjust the bait. Retrieve, leave fishing and check the survey returns.
26. Row straight out from the jetty in Cutaway. Look for a gradual change from [sandy shallows](docs/loch-bed/shallows.png) to [granite and gravel](docs/loch-bed/ledge.png) and then blue water. Return along the same route and check that the stones and plants stay in place. Compare the [southwest weed beds](docs/loch-bed/weeds.png) with the [southern basin](docs/loch-bed/silt.png). Check a bottom rig over a block with Eco and High selected in turn.

## Continue in Codex

Start with [AGENTS.md](AGENTS.md) and the [handoff](CODEX-HANDOFF.md). The [current roadmap](ROADMAP.md), [original game design](docs/GAME-DESIGN.md), [art direction](docs/CONCEPT-NOTES.md) and [loch map, gameplay concepts and asset sheets](reference/README.md) are all in this folder. The original conversation is optional background.

- `index.html` and `style.css`: page, HUD and touch controls.
- `src/main.js`: renderer, controls and frame loop.
- `src/environment.js` and `src/atmosphere.js`: loch clock, weather-dependent lighting, fog and sky.
- `src/weather.js`: seeded weather schedule, transitions and manual override.
- `src/wildlife.js` and `src/wildlife-flight.js`: local wildlife activity, flight meshes and life at the water surface.
- `src/fish-habitat.js` and `src/trout-population.js`: connected wet habitat and resident trout movement, feeding and bait decisions.
- `src/perch-population.js` and `src/fishing-population.js`: local perch shoals and bait decisions, with one bait shared between perch and trout.
- `src/perch-shores.js`: the three Overview shoreline traces, with reeds and resident perch placed from the terrain samples.
- `src/char-population.js`: deep-water char circuits, the simulated water profile and feeding movements.
- `src/fish-follow-view.js`: the underwater camera used when Fish debug follows an individual.
- `src/resident-fish-view.js` and `src/fish-debug.js`: cutaway fish rendering and developer inspection of resident fish and shoals.
- `src/rain.js`: batched near-camera rain streaks.
- `src/audio.js`: opt-in Web Audio soundscape for wind, water, rain and birds.
- `src/gameplay-audio.js`: reusable footfall, oar, cast and splash sounds routed through the same mixer.
- `src/camera.js` and `src/walking.js`: follow and overview cameras, ground movement and the procedural walking pose.
- `src/underwater.js` and `src/depth-scale.js`: side-on fishing camera, waterline section and projected depth scale.
- `src/reedbank.js`: the cattails, lily pads, submerged plants and rocks beside the bothy.
- `src/rowing.js`: stroke timing, seated pose, blade immersion and oar forces.
- `src/dinghy.js`: momentum, steering, buoyancy, hull clearance, anchoring, boarding and disembarking.
- `src/dinghy-wake.js`: bow waves, stern trail and near-shore wake history.
- `src/blade-water.js`: blade contact ripples, eddies and spray.
- `src/fishing.js` and `src/fishing-controls.js`: bank and boat casting, the float and line, the trout encounter, and fishing input and HUD.
- [Blender fish](art/blender/README.md#fish) share the same meshes in Cutaway, Fish debug and catch-and-release. `src/fish-assets.js` loads the library. `src/trout.js` supplies the procedural trout fallback.
- `src/catch-log.js` and `src/catch-storage.js`: catch summary, catch log and IndexedDB storage.
- `src/terrain.js`: deterministic terrain, lakebed and sampling of the rendered ground.
- `src/water.js`: stylised water shader, wave sampling and rain impact rings.
- [Blender landing and headland assets](art/blender/README.md) include Blender source, GLB export instructions and the `node tests/landing.mjs` check. Use `?simpleLanding` to compare the original landing.
- [Fisherman and dinghy](art/blender/README.md#fisherman-and-dinghy) use `assets/models/angler.glb` with the pose code in `src/angler.js`.
- `src/props.js` supplies the gameplay pivots, vegetation and fallback character and boat.
- `tests/scene.mjs`: scene-generation, walking-route and fishing smoke test.
