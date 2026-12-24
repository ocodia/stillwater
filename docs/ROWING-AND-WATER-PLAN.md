# Rowing and water

Stages 1–4 are implemented for playtesting against v0.7.5. The new ripples and wash use local geometry and surface shading. They leave the water height used by the boat and fishing rigs unchanged. Preserve the existing controls, quiet loch, jetty start and fishing loop. Keep the local Three.js setup. No new player meters or timing challenges.

The current stroke allows 0.32 s for the reach and catch, 0.8 s for the drive, 0.2 s to lift and 0.88 s to recover. The flat-water trial averages 2.03 m/s over five cycles and coasts 4.06 m when released near the end of recovery. Release timing changes the stopping distance.

## First playtest

From a low side view in clear weather, tap forward once. The fisherman reaches from the hips, squares the blades and sets them just below the surface. His shoulders start the pull and his elbows finish it. The dinghy gathers speed under load, tips slightly as his weight shifts, then runs on while the blades lift, turn flat and skim forward. Two small swirls mark where the blades came out. The boat should travel visibly beyond them before the next catch.

Hold forward for three strokes and release. Each pull adds a small surge to a smooth cruise. The fisherman settles, the bow keeps moving and the wake gradually narrows behind him. Judge this sequence from the normal play camera as well as close up.

## Before stages 1 and 2

In `src/dinghy.js`, speed previously approached 5.8 m/s forward or 3.3 m/s astern. Steering changed heading immediately. Releasing forward left about 0.67 seconds before speed falls to 37% of its previous value. The oars ran on a separate oscillation and the row cue used a sweep threshold. The hull already samples four points on the waves. Keep those samples and the existing grip tracking in `src/angler.js`.

## 1. Make one stroke move the boat

- Use one stroke clock for the fisherman, both oars and propulsion. Start with a 2.2 second cycle, roughly 0.15 s to set the blades, 0.8 s to pull, 0.2 s to lift and 1.05 s to recover. Tune by watching the hands and the glide. Keep cadence independent of boat speed.
- Hold to repeat. A tap gives a short docking pull. On release, unload and lift smoothly, then return to rest. Opposite input brakes with the blades before backing up. Steering changes the next available blade pressure immediately, without waiting for a full cycle.
- Rotate around the rowlocks. Measure the working edge and centre of each blade in world space against `water.renderedHeight`. Square the blades for the drive and feather them for recovery. Limit reach and immersion so the shafts stay clear and the blades never pull through the jetty or bed. Retain the near-deck stow and check that one free oar can still get the boat away.
- Apply force only during a submerged drive. Ramp it up as the blade takes hold and taper it before extraction. Use blade motion relative to the water to reduce thrust as the hull catches up. Sum the forces for travel and use their difference for turning. Trigger the existing row sound and fish disturbance once per loaded blade entry, with hysteresis to suppress repeated crossings in chop.
- Keep the pelvis on the fixed bench and boots braced. Hinge the upper body, bring the elbows through late, then send hands forward before the torso. Check grip reach throughout the arc and adjust the pivot or sweep if sleeves stretch. Restore neutral poses on stow, fishing and exit. Check the procedural fallback too.

**Checkpoint** — Watch one stroke frame by frame in Cutaway. The hull accelerates during the pull, each hand stays on its grip, and there is no new thrust or entry cue during recovery.

## 2. Tune glide, steering and hull weight

- Integrate horizontal velocity and turn rate in bounded time steps. Resist sideways motion strongly, apply gentle drag along the keel and increase drag with speed. Let a turn carry a little momentum. Use opposing pulls for tight turns from rest. Retain the rotated hull clearance checks and remove blocked motion so the hull cannot store a launch impulse against the bank.
- Start trials around 2–2.5 m/s sustained cruise and 4–6 m of travel after releasing at cruise in calm water. Record distance to the existing 0.9 m/s anchor and step-off threshold as well as total glide. Compare a trip to Reedbank and a jetty approach before settling on values. These are tuning hypotheses.
- Give vertical lift, pitch and roll separate damped responses to bow, stern and side samples. Add small moments from the rower's shifting weight, acceleration and unequal pulls. Let them settle after the stroke. Check wave direction against hull axes. Keep the seat and cleat attached to the hull and the camera horizon steady.
- At anchor or moored, lock horizontal travel and heading while allowing wave motion. Clear residual forces on transfers and reset. Keep the line, rod tip and depth display stable during anchored fishing.

**Checkpoint** — Compare head-on and beam waves in Clear and Overcast. The bow lifts over a passing crest, the hull settles after it passes, and a turn produces a small lean that dies away. Approach the jetty slowly, stop, back off and come alongside again without snapping or sliding through it.

## 3. Leave a trail in the water

- Extend the existing world-space history in `src/dinghy-wake.js`. Add small bow shoulders that spread down the sides, a softer disturbed strip behind the stern and short ripples from the hull. Drive strength from actual travel through water, including coasting. Preserve curved trails and break them cleanly on reversal.
- At each blade, make a small entry dimple, a short disturbed path while loaded, then a curling eddy and a few drops on extraction. Leave the eddy in the water as the boat moves away. A pivot should show separate blade marks with very little travelling wake.
- Use light and dark changes in reflected light for ridges and troughs, with sparse highlights at the strongest edges. Start with local surface shading and pooled geometry. Profile before adding fine mesh displacement. Fit effects to the drawn surface, fade them against land and avoid feeding the boat's own wake back into buoyancy.

**Checkpoint** — Row an S bend, stop, reverse and anchor. Old ripples spread and die independently. No bright connecting strip, persistent foam, floating rings or marks on dry ground.

## 4. Let waves reach the shore

- Extend the shallow wash in `src/water.js` with a narrow band of travelling wavelets. Use a cached shore-distance field and local depth to guide crests toward the bank, including the island. Vary spacing and break up the fronts along the shore. Let the leading edge brighten briefly, thin and recede.
- Scale by wind exposure, shelter and slope. Look for a long gentle wash over Reedbank gravel, short broken glints against rock and barely visible laps among sheltered reeds. Keep the bed visible through the shallows.
- Let nearby wake crests reach the shallows after travelling from the boat. Use their age and distance to add a brief local wash, then return to ambient motion. Limit this to nearby shore and reuse the wake history.

**Checkpoint** — Row parallel to a bank and stop. The nearest stretch receives the wash first. Check from the jetty, island, sheltered bay and Cutaway for stationary white outlines, seams and effects crossing land.

## Verification and release

Before editing scene code run `node tests/scene.mjs`. Capture the current route times, frame times and side-view stroke for comparison. After each stage repeat the same inputs, weather and camera positions.

- Add repeatable checks at 30, 60 and 120 updates per second for stroke impulses, entry counts, glide distance, turns, reversal, collision, anchoring and reset. Target less than 5% variation in open-water distance and turn angle. Test wake expiry and bounded effect counts.
- Run `npm test` and the full [README browser checklist](../README.md#checks-before-and-after-a-change). Include keyboard and touch controls, boarding, Overview, Cutaway, Jetty reset, bank and anchored fishing with both boat rigs, audio off and on, and fish response.
- Compare desktop and tablet frame times in calm weather and rain, near shore and in open water. Reduce distant detail first if needed. Record simulator and physical device results separately.
- Review the first two stages in play before polishing effects. Update the roadmap and handoff together when the baseline or milestone changes.
