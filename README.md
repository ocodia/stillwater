# Stillwater · v0.7.3 Beneath the Surface

A no-build 3D Scottish loch prototype. Row the dinghy out from the jetty, anchor and fish for brown trout anywhere suitable on the loch, or walk to the bothy bank. Overview shows the loch from above.

## Run on the Mac mini

Open Terminal and run:

```sh
cd ~/Documents/Stillwater
python3 -m http.server 8011 --bind 127.0.0.1
```

Open [Stillwater on Mini](http://127.0.0.1:8011/) in a browser with WebGL 2. No npm install, build step, account or Blender is needed. Three.js r170 is bundled under its [MIT licence](assets/vendor/THREE-LICENSE.txt). Don't open `index.html` as a file; the browser loads ES modules over HTTP. Stop the server with Ctrl+C. If port 8011 is already serving Stillwater, reuse it; if it serves another project, choose a free port and change the URL to match. The optional `npm start` script uses port 8000 and binds to all interfaces for testing on a trusted LAN.

## Controls

Walk with WASD, the arrow keys or the on-screen arrows. Drag to orbit around the fisherman and scroll or pinch to zoom. Select Overview for the full loch and use the movement controls to pan. Select Overview again to return to the fisherman where you left him. Jetty resets the fisherman to the start. Auto cycles rendering quality.

The loch starts at 08:00. Expand **Loch time** to set the time directly or choose **Normal** (48 minutes per day), **Slow** (96 minutes per day), or **Paused**. You can set the time while paused. Weather and play continue at their usual pace. Jetty and Overview preserve the time, clock speed and weather.

The **Weather** menu starts in **Auto** and shows the current conditions. The forecast gradually changes cloud cover, wind, visibility and lighting. Select **Clear**, **Cloudy**, **Overcast**, **Mist**, **Drizzle** or **Rain** to hold those conditions. Switching presets or returning to **Auto** takes eight seconds.

Clouds drift with the wind. Choose **Drizzle** or **Rain** and look across the loch for wind-slanted streaks and expanding rings on the water. **Eco** reduces rain detail, and **High** draws more streaks.

Watch for flocks over the loch, small insects fluttering over the bank and an occasional fish back and pair of rings at the surface. The rises come from resident trout feeding near the surface and can happen while you are walking or rowing. A larger splash at your float still signals a bite.

Select **Sound off** to enable the loch soundscape and gameplay cues. Expand **Ambient** to set the level of wind, water, rain and birds. At 0% the gameplay cues are still audible. Listen for different footfalls on the jetty and bank, oars dipping into the loch, the cast, and splashes as the float and trout hit the water. Water ambience is clearest near the shore or on the loch, and birds are most active in mild daylight. Select **Sound on** to mute all sounds. Audio pauses when the tab is hidden. A reload starts silent with the ambient level at 100%.

From the jetty start, walk a few steps toward shore until **Board dinghy** appears. Select it or press **E** to get in. Hold **W** to row forward or **S** to row backward, and use **A / D** to turn. The arrows and on-screen controls work the same way. Release the controls to coast.

The dinghy rises, pitches and rolls with the loch waves. It leaves a faint wake while moving that follows its turns and fades after it stops. Cycle to **Overcast** to see the hull in rougher water.

Away from the jetty, release the rowing controls and let the dinghy slow. Select **Drop anchor** or press **Q** when the button becomes available. The hull stays in place but still rocks in the waves. Select **Fish** or press **E** to fish while seated. Drag or use the left and right arrows to aim in any direction; aim towards open water if a cast is rejected. Cast, hook, reel and release as on the bank. Boat catches record the hook location in loch coordinates (metres from the world centre).

Select **Leave**, **E** or **Esc** to stow the rod and return to the anchored boat. Select **Raise anchor** or press **Q** to resume rowing. Overview preserves the anchor but stows the rod.

On the return trip, slow down alongside the jetty until **Step onto jetty** appears, then select it or press **E**. The dinghy waits where you leave it. Overview keeps your seat, and **Jetty** resets both the fisherman and the boat to their starting positions.

Walk off the jetty, then turn right and follow the bank past the bothy door. The pale ring marks the fishing spot. When **Fish** appears, select it or press **E**. Drag or use **← / →** to aim. Hold **Space** or **Hold to cast** to charge, then release to cast. Once the float lands, hold **Space** or **Hold to reel** to retrieve it. Release to pause.

Brown trout move, feed and rest across the whole loch. A fish has to find and reach the bait before it can take it. Nearby fish may pass too far away, stay in cover, feed elsewhere or turn away during an approach. A quiet cast can sit indefinitely. Try a different depth or spot if the water is quiet. When the float dips and the bite prompt appears, press **Space** or **Set hook** within two seconds. Release when the trout pulls and hold to reel when it rests. Keep reeling once it tires to lift it out of the water. You can cast again after either outcome.

Select **Cutaway** or press **U** while walking, rowing, or anchored. The side-on view keeps the fisherman and lakebed in frame. The depth trace marks the spot below the hull or the nearby shelf being measured from shore. Watch the trout and bed as you row, then slow down and drop anchor at the spot you choose. Drag sideways to change the viewing angle. Scroll or pinch to zoom.

When the float lands, the cutaway follows the bait or hooked trout. The scale starts at **0 m** at the wave surface. Retrieving the line, landing or losing a fish, and stowing the rod all return to the local survey. Toggle **Cutaway** again to restore the surface camera.

**Reedbank** is on the shelf beside the bothy. Make a short cast from the bank marker to land near the cattails and lily pads. From the jetty, row out past the end of the deck, turn left to follow the bank toward the bothy, then anchor outside the reeds and cast back toward them.

The float rig starts each cast with the bait **0.34 m** below the surface. Once the float lands, select **− / +** or press **[ / ]** to raise or lower the bait by 0.25 m. The readout shows the bait's current depth. The rig stops above the lakebed in shallow water. A depth change interrupts an approaching trout, so give the bait time to settle again. The controls appear in both fishing views and hide while reeling, during bites and during fights.

The landing summary shows the trout's length, weight, location and catch time. Select **Release trout** or press **R** to return it to the loch. The catch stays in the log, and you can cast again once the trout swims away. Select **Catch log** to review your catches, newest first. Catches are saved in your browser and available after a reload at the same address.

Select **Leave** or press **E** or **Esc** to return to walking or the anchored dinghy. Jetty and Overview also pack away the rod.

## Developer fish view

Open [Stillwater with Fish debug](http://127.0.0.1:8011/?fishDebug=1) and expand **Fish debug**. **Positions** marks the resident trout, and **Movement and goals** shows headings and current destinations. Use Overview to see activity across the loch. **Behaviour and bait** shows the current state, depth, feeding drive, alertness and recent bait decisions. Enter a **Trout ID** to follow one individual or leave the field blank to inspect the trout at the bait or nearest the player. Use `&fishSeed=95` to start a reproducible alternate population. Reloading restarts the seeded population, and restarting at the jetty preserves the current fish.

## Checks before and after a change

See the [v0.6.6 verification report](docs/V0.6.6-VERIFICATION.md) for the combined regression and the desktop and tablet simulator measurements.

1. Run `node tests/scene.mjs` (or `npm test`) from the project root. This checks the loch clock and lighting, scene generation, the walking route, dinghy boarding and disembarking, and bank and boat catch-and-release.
2. Open the local URL. Confirm the loading message clears, the loch and water render, the boat rocks at the jetty, and the FPS/draw counter updates.
3. From the starting view, walk forward along the centre of the jetty until both feet are on the bank. Turn right toward the bothy, approach its door, then walk back onto the jetty. Check the deck edge, the wall and the follow camera on the turn. Toggle Overview at the bothy and check it returns to the same position. Try Jetty, orbit, zoom, lighting and quality. Check the browser console for errors. After changing touch input, also try the touch arrows and pinch on a touch device.
4. Enter fishing at the bank ring. Aim, charge a cast, and confirm the float arcs out, splashes down and waits. Reel partway, pause briefly, then retrieve until the cast control returns. Try a second cast with a shorter charge.
5. Wait for the trout to approach the bait. Reel briefly and confirm the approach stops, then pause and wait for the trout to find the bait again. Confirm the hook prompt and timer appear when the float dips. Let the timer expire on one cast. On the next cast, set the hook and confirm the trout breaks the surface as it pulls. Reel between runs. Start another fight and use Leave or Overview to clear it. Repeat with the on-screen fishing buttons when checking touch input.
6. Land a trout and check that it hangs from the line while the summary appears. Select **Release trout** and watch it splash down and swim away. Confirm the cast control returns and the summary reports the release. Open **Catch log** and confirm the catch appears once with matching details. Reload, open the log again, and confirm the catch is still there.
7. Board the dinghy, row out to the loch, steer both ways and release the controls to coast. Watch the hull pitch and roll as waves pass and check that the wake curves behind the boat and fades after it stops. Check **Overcast** and reverse rowing as well. Toggle Overview and confirm you stay aboard. Row back, slow alongside the jetty and step ashore. Reboard where you left the boat and confirm the hull cannot pass through the jetty or climb the bank. Repeat with the on-screen controls, then use Jetty while aboard to confirm both the fisherman and the boat return to the start and the old wake clears.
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

## Continue in Codex

Start with [AGENTS.md](AGENTS.md) and the [handoff](CODEX-HANDOFF.md). The [current roadmap](ROADMAP.md), [original game design](docs/GAME-DESIGN.md), [art direction](docs/CONCEPT-NOTES.md) and [loch map, gameplay concepts and asset sheets](reference/README.md) are all in this folder. The original conversation is optional background.

- `index.html` and `style.css`: page, HUD and touch controls.
- `src/main.js`: renderer, controls and frame loop.
- `src/environment.js` and `src/atmosphere.js`: loch clock, weather-dependent lighting, fog and sky.
- `src/weather.js`: seeded weather schedule, transitions and manual override.
- `src/wildlife.js` and `src/wildlife-flight.js`: local wildlife activity, flight meshes and life at the water surface.
- `src/fish-habitat.js` and `src/trout-population.js`: connected wet habitat and resident trout movement, feeding and bait decisions.
- `src/trout-view.js` and `src/fish-debug.js`: cutaway fish rendering and developer inspection.
- `src/rain.js`: batched near-camera rain streaks.
- `src/audio.js`: opt-in Web Audio soundscape for wind, water, rain and birds.
- `src/gameplay-audio.js`: reusable footfall, oar, cast and splash sounds routed through the same mixer.
- `src/camera.js` and `src/walking.js`: follow and overview cameras, ground movement and the procedural walking pose.
- `src/underwater.js` and `src/depth-scale.js`: side-on fishing camera, waterline section and projected depth scale.
- `src/reedbank.js`: the cattails, lily pads, submerged plants and rocks beside the bothy.
- `src/dinghy.js`: rowing, steering, buoyancy, hull clearance, anchoring, boarding and disembarking.
- `src/dinghy-wake.js`: fading wake strips that follow the drawn water surface.
- `src/fishing.js` and `src/fishing-controls.js`: bank and boat casting, the float and line, the trout encounter, and fishing input and HUD.
- `src/trout.js`: procedural brown trout model and tail animation.
- `src/catch-log.js` and `src/catch-storage.js`: catch summary, catch log and IndexedDB storage.
- `src/terrain.js`: deterministic terrain, lakebed and sampling of the rendered ground.
- `src/water.js`: stylised water shader, wave sampling and rain impact rings.
- `src/props.js`: instanced vegetation and procedural props, boat and character.
- `tests/scene.mjs`: scene-generation, walking-route and fishing smoke test.
