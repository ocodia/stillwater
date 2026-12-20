# Stillwater: Codex handoff

The v0.6.2 prototype runs a continuous day/night cycle and changing weather over the bank and dinghy catch-and-release loops. Start with [README.md](README.md), [the current roadmap](ROADMAP.md), [the original game design](docs/GAME-DESIGN.md), [the art direction](docs/CONCEPT-NOTES.md) and [the local references](reference/README.md).

## Run on Mini

From this project directory:

```sh
python3 -m http.server 8011 --bind 127.0.0.1
```

Open http://127.0.0.1:8011/. This serves only on Mini. No npm install, build step or Blender is needed: Three.js is bundled. Stop with Ctrl+C.

Use WASD, the arrow keys or the on-screen arrows to walk. Drag to orbit and scroll or pinch to zoom. Overview toggles between the full loch and the current player position. Jetty resets the player to the start. At the ring by the bothy, select Fish or press E. Aboard the dinghy, row away from the jetty, slow down, and press Q or Drop anchor. Select Fish (E) to cast from the boat. Leave fishing before raising the anchor (Q). Hold and release Space or the cast button to cast, then hold it to retrieve the float. Follow the README smoke checks for the route and the first cast.

To hook a trout, let the bait settle and wait for the trout to approach. Press Space or Set hook during the two-second bite window. Release during runs, reel while the trout rests, and keep reeling once it tires to land it.

## Scope and design decisions

- **v0.6.2, Changing Weather** starts with a seeded forecast. Conditions hold for 20–40 seconds, then blend over 20–30 seconds. The Weather menu can hold any of the six presets or follow Auto. The manual blend takes eight seconds and starts from the current conditions, including when another blend is already in progress. The forecast keeps advancing during an override. `src/weather.js` supplies cloud cover, wind, visibility and precipitation. The environment applies those values to light and fog, and the GPU water and CPU wave sampling share one wind value.
- **v0.6.1, The Passing Day** starts the loch clock at 08:00 and advances a full day in 48 real minutes. Expand **Loch time** to set the time directly. Jetty and Overview preserve the time. The clock uses elapsed real time and the existing gameplay systems use the frame delta. `src/environment.js` computes lighting from solar elevation and `src/atmosphere.js` applies it to the sky, the lights, the scene fog and the water.
- **v0.5, On the Water** uses the movement keys or on-screen arrows to row forward, reverse and steer. The hull coasts after input is released and checks clearance against the jetty and sampled terrain. The follow camera turns with the boat, and Overview preserves the rider. Press **E** or select the contextual button to step ashore once the boat has slowed alongside. The boat stays where it was left until the player reboards or uses Jetty to reset.
- **Dinghy buoyancy and wake** use the loch's existing surface waves. The bow, stern and both sides sample the water to determine hull height, pitch and roll. The wake trails the boat's actual motion, follows the rendered water surface and dissipates after the boat stops. Jetty clears the wake on reset.
- **Anchoring and boat fishing** hold the dinghy's horizontal position and heading while preserving wave motion. Deploy in sufficiently deep water away from the jetty at low speed. The simulated rope runs from the stern to the lakebed and the oars stow; the prototype does not yet simulate anchor drag. Fish while anchored using the existing casting, fight and release loop. Boat aiming is unrestricted in yaw; casts crossing land or the jetty are rejected with an aim prompt. Leaving or opening Overview stows the rod without raising the anchor; Jetty clears both.
- **Offshore encounters** use a small set of simulated patrols around the anchorage, independent of the cast bearing, with one detailed trout at a time. This is a repeatable encounter prototype, not a persistent lake-wide fish population. Each boat catch records the hook location as world x/z coordinates alongside a rounded east/north-style location label. Existing bank records are unchanged.
- **v0.3, The First Cast:** The bank spot uses a lake-facing aim arc and a closer camera. The fisherman swings a procedural spinning rod, sends a float over the water, and can pause or finish retrieval. The float bobs on the water shader's wave phases. The line uses a drawn curve with slack. Leaving, using Jetty or opening Overview clears any cast.
- **v0.4, The First Catch (first slice)** adds one repeatable bank encounter. The float dips and splashes to signal a bite, and the fight HUD shows line tension and trout stamina. A missed hook, snapped line or slack line lets the trout escape. Landing or losing the trout lets the player cast again at the same spot. Leave, Jetty and Overview also clear a bite or fight.
- **Bait detection** uses a fixed offshore patrol. The trout detects settled, submerged bait in range, approaches it at the surface and bites after a brief inspection. Reeling interrupts the approach and the bait must settle again before the trout will investigate.
- **Brown trout model** uses a procedural spotted body, fins and tail animation. The hooked trout swims at the surface and hangs from the rod line at landing. Its silhouette is enlarged by 60% so it reads from the bank camera, and the catch log uses the fish's original measurements.
- **Release trout** in the landing summary, or **R**, lowers the trout into the water. The trout swims away, the summary stays visible and another cast becomes available. The catch is recorded once on landing and remains in the log after release.
- **Catch log** records species, length, weight, location and landing time in IndexedDB. The landing summary reports whether the write succeeded. Open Catch log to see the newest catches first, including after a reload on the same browser and URL.
- **v0.2, The Fisherman:** The existing procedural fisherman walks down the jetty onto a graded landing and around the outside of the bothy. Walking samples the same triangles the terrain renders and checks the deck, the waterline, steep terrain and the bothy wall. The follow camera supports orbit and zoom and shortens its distance when the bank or bothy obstructs it.
- **v0.1, The Loch:** The procedural loch, moving water, scenery, rocking dinghy, lighting and quality presets, and performance readout form the rendering baseline.
- **Selected fisherman:** Style A, a minimalist elongated silhouette with a mustard-yellow coat. Use the art sheets as references, not as final in-game models.
- **Verification for v0.6.2** covers the clock, seeded forecasts, override changes, and both fishing loops in the scene tests. Chrome smoke checks covered automatic weather, keyboard preset selection, returning to Auto, bank casting through a weather change, and a night catch and release from the anchored dinghy during a rain transition. The catch survived reload, and the weather control fit at 320 pixels wide. The full manual checklist and physical touchscreen playtesting remain pending.
- **Next: v0.6.3, Wind and Rain.** Add moving clouds, rain streaks and water ripples using the existing weather state. The motorised skiff is deferred. [v0.6 implementation plan](docs/V0.6-PLAN.md)
- **Technical direction:** No-build JavaScript ES modules and locally bundled Three.js/WebGL for this prototype. Blender to GLB/glTF is the planned bespoke asset pipeline, not a v0.1 runtime dependency. Preserve mobile performance from the outset.
