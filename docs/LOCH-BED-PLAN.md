# Stillwater · Loch bed art plan

**Reedbank first pass in v0.7.5.** The shelf beside the bothy has a terrain-aware cutaway, warm sand, graded gravel, chipped stones, sedge and rooted lily pads. Compare the upper-left panel with the same 2.4 m survey [before](reedbank/before.png), [after](reedbank/shelf.png) and [after turning towards the perch](reedbank/perch.png). These captures use the dinghy at 258 m E, 64 m S, heading zero, in clear morning light at 1280 × 720.

**Rocky shelves in v0.7.5.** Compare the top-right study with the island’s west shelf [before](rocky-shelf/before.png) and [after](rocky-shelf/island.png). Position the dinghy at X −25 m, Z −120 m, heading zero, in clear morning light. The full survey shows the broken granite wall, forked limb and scattered blocks across the slope. The [bottom rig check](rocky-shelf/rig.png) shows the bait just above a block at X −20 m, Z −120 m. There are two island sites and five headland sites.

**Deep basin in v0.7.5.** Compare the bottom-left study with the [24 m survey](deep-basin/survey.png) and the [bottom rig](deep-basin/rig.png). Row west from the jetty to X 143 m, Z 47 m and turn the bow south (heading about 1.45 radians). Use the default zoom in clear morning light at 1280 × 720. The weight sits between the granite shoulders when the bait reaches its 0.4 m clearance limit. For the [deeper char shelf](deep-basin/char.png), continue west to X 108 m, Z 47 m at heading zero.

**Sheltered bay in v0.7.5.** Compare the lower-right study with the [original view at 17:00](sheltered-bay/before.png), [evening survey at 17:16](sheltered-bay/dusk.png) and [anchored view at noon](sheltered-bay/noon.png). Position the dinghy off the northwest reeds at X −165.8 m, Z −376 m, heading 1.30 radians, roughly south-southwest. Use Clear and default zoom at 1280 × 720. The survey looks between two stands of pondweed. A [short float cast](sheltered-bay/cast.png) reaches a second gap farther along the muddy margin. Solar elevation controls the warm tint and the tips sway while their roots remain fixed.

![Four reference views showing sandy shallows, a rocky drop-off, a deep basin and a planted bay](../reference/concepts/underwater-fishing-scenes.png)

## Whole-loch survey

The [habitat map](loch-bed/habitats.png) shows how the four studies extend across the water. Its colours come from the same samples as the game. It is a development reference. The interactive discovery map remains planned for v0.8.

| Cutaway view | X, Z in metres | What to look for |
| --- | --- | --- |
| [Jetty shallows](loch-bed/shallows.png) | 250, 45 | Pale gravel and rooted plants where sand meets mud |
| [Eastern slope](loch-bed/ledge.png) | 210, 45 | A darker bed, broken blocks and fewer leaves |
| [Southwest margin](loch-bed/weeds.png) | −152, 358 | Branching pondweed and low rosettes in green water |
| [Southern basin](loch-bed/silt.png) | −44, 250 | Low granite outcrops, open silt and blue haze |

These views use heading zero, default survey zoom and clear morning light at 1280 × 720. The first two lie on a straight row west from the jetty. The other two show the same assets in areas beyond the original studies.

[The bed field](../src/bed-field.js) uses the rendered terrain at mean water level. It measures slope across 8 m, estimates distance to both shores and samples nearby land in twelve directions on a 48 m radius. Broad irregular patches interrupt the contours. Steeper ground retains exposed granite farther into deep water. Gentle, sheltered margins favour mud and plant growth. Ground colour, light and [placement](../src/loch-bed.js) use the same interpolated proportions.

Large rocks and timber have a permanent depth index once the libraries load. Seeds for finer detail depend only on tile coordinates. Eco omits the smallest loose pebbles. The survey camera fits the underlying slope continuously while the depth scale follows the surface of each obstruction.

## What makes the reference work

In every panel you can look **across** the bottom. A few large shapes enter at the edges, small stones and plants overlap them, and a second, softer row of silhouettes disappears into the water. The line ends against relatively quiet ground or open water. Even the busiest bay leaves room to watch a fish turn.

Before the Reedbank pass the camera often looked straight into the opaque soil below the cut. At the bothy that can leave just a sliver of visible floor. Over the deep shelf the repeating light pattern used to obscure the bed. In fish follow, stones and weeds are visible close up but the repeated shapes and pale, unshadowed bases stand out.

[Terrain](../src/terrain.js) already provides the bed, depth colour, silt and caustics. [Reedbank](../src/reedbank.js) adds 26 simple stones, 69 clusters of submerged leaves, pads and cattails near the bothy. [Shore traces](../src/perch-shores.js) extend reeds to three stretches of bank. Keep those anchors and the new fish. Spend the first effort on exposing the floor, then on convincing contact with it.

## Four scenes to match

These are visual targets from the sheet. Use existing terrain for each study. Castle Island and Willow Bay describe the concept panels and do not require new named locations, buildings or fish.

| Study | Composition and material | First place to try it |
| --- | --- | --- |
| **Reedbank · 2.4 m** | Sunlit honey sand slopes away from a dense group of stems. Thin roots and one exposed stone under the pads give way to short tufts, a loose trail of grey cobbles and patches of fine gravel. Keep the middle and far side open for perch. | Anchor just outside the bothy reeds in 2–3 m. Turn until the reeds sit to one side. Check a short bank cast too. |
| **Castle Island · 8.6 m** | Build a descending wedge of fractured granite on one flank. Stagger big blocks above smaller rubble, darken crevices, add olive growth to upward faces and lay one forked branch diagonally across the foot. Let the far blocks dissolve into blue-green water. | Find a steep 6–10 m shelf beside the island or a rocky headland. Leave the opposite half clear. |
| **Deep Water · 24 m** | Cool slate silt with a broad, softly lit gravel clearing. Place a few large, low boulders at either side, then smaller, darker outlines behind. Keep a continuous floor visible beneath the sinker. Omit tall plants and bright ripple lines. | Use the char shelf around 108 m E, 47 m S as a repeatable deep check, then find the nearby 24 m contour. Test both survey and Bottom. |
| **Willow Bay · 5.2 m** | Dark olive-brown mud, sparse embedded chips, broad leaves low in front and tall, finely branched weeds behind. Frame a gap with two unequal stands. At dusk, warm the tips and let the roots disappear into shadow. | Use a sheltered 3–6 m pocket off a northern reed margin. Compare late sun with the same position at noon. |

## Design targets and build order

### 1. Expose the floor at Reedbank

- Save a baseline at the four sites. Record world position, heading, zoom, depth, clock, weather, quality and viewport. Use a clear 16:9 view matching the sheet, with debug overlays closed. Repeat with the bank rod stowed, a short cast and a hooked fish.
- In [underwater.js](../src/underwater.js), test a slight downward view and vary the distance between the cut plane and the subject. The current cut usually sits 2.7 m in front of the nearer subject. Sample the actual ridge along that plane before choosing its offset. On a rising bank, move the cut past the obstruction only if the boat, angler and tackle stay on the visible side. Otherwise try a small change of viewing angle on opening. Preserve manual orbit and ease changes while moving.
- Use the off-centre projection to keep the surface near the upper third in shallow water and upper fifth in deep water. At the default landscape framing, aim for visible textured ground across the bottom **20–30%** at Reedbank and **12–18%** in the basin. These are starting targets estimated from the sheet. A steep bank can fill one side. Keep the solid soil band near or below the lower edge wherever possible.
- Match the cut lip to the local sediment colour and grain. Keep opaque soil below it so the underside of the terrain never shows. Check that the near edge does not slice boulders in half. Use terrain-conforming low gravel at the lip and soften clipped foreground props over a narrow distance.
- Preserve the wave surface, true sampled depth, depth ticks, bottom-rig close zoom and room for touch controls. Never move the terrain to fit the picture.

**Review gate:** With just neutral test stones, the nearest stone overlaps the middle row, the far row fades, and the hook is easy to locate. Compare directly with the upper-left panel at the same size. If the bottom is still a solid wedge, fix the view before adding detail.

### 2. Finish the sandy shallows

- Blend sand, fine gravel, exposed stone and dark organic silt in world space. Use broad, irregular patches first, then broken streaks of gravel and a fine grain that fades with distance. Keep some clean sand. Break up the existing regular waves of light and make them faint under cloud, plants and deep water.
- Build a small editable Blender library, exported as a local GLB. Start with three rounded cobbles, three chipped slabs, two split boulders and a handful of pebble clusters. Use asymmetric outlines, bevelled edges, matte mineral colours, lighter upper planes and darker bases. Check the silhouettes against [the rock sheet](../reference/artwork/rocks.png).
- Aim for three readable sizes in the same shot. Use shading for grit below about 3 cm, grouped meshes for 3–12 cm pebbles, individual 15–60 cm stones and occasional 0.7–2 m blocks where the slope permits. Bury part of each base. Sample the footprint on slopes and reject floating corners. Add soft, terrain-aligned contact darkening under clusters without another shadow pass.
- Refine the existing reeds and lily pads with tapered underwater stems, a few trailing roots, one small tuft shape and a second with longer bending blades. Cluster around stones and the edge of the reeds. Preserve the perch cover points and avoid doubling the existing scatter.

**Review gate:** In a still frame the grit, cobbles and main stones read at three scales. In motion the ground stays fixed, the stems meet the pads and the caustics leave the perch markings legible.

### 3. Extend the same vocabulary around the loch

The [whole-loch survey](#whole-loch-survey) records the implemented pass. The following design targets remain here for comparison.

- Add a seeded placement module using mean depth, local slope, shelter and distance to shore. Blend habitats across boundaries. Use the same patch values for the ground material and prop placement so gravel trails lead out from rock piles and weeds grow out of mud. Keep the art seed separate from fish behaviour and weather.
- Place large formations first, then broken fragments downhill, then scattered pebbles. Leave irregular stretches bare. Put the most distinctive silhouettes at fixed world positions. Orbiting should reveal their other sides.
- Add a bleached forked branch, two branching pondweed forms and broad-leaf rosettes. Vary height, lean and age within each stand. Pin the roots and gently move only the upper leaves. Use the [vegetation sheet](../reference/artwork/vegetation.png) for shape and colour.
- Tune the rocky shelf and deep basin before the planted bay. Judge the basin at full survey distance as well as close to the bait. Larger rock groups must carry the image when individual pebbles are smaller than a pixel.
- Keep the existing bed sampler authoritative for fish, depth and tackle. [Fish clearance](../src/fish-habitat.js) is only 16 cm. Avoid tall solid props on feeding routes, in the camera path or beneath known rig positions. Test casts anywhere on the shelf. If a rig or fish can visibly pass through a large block, recess or relocate it, or make it part of the shared sampled terrain in a separately tested change. Do not silently change fishing depth.

### 4. Match underwater light and movement

- In Cutaway, tune the [water section](../src/underwater.js) so nearby sand keeps its warmth and distant objects lose contrast with distance behind the cut. Separate that falloff from depth below the surface. Check the existing transparent char draw order against opaque rocks and weeds.
- In [fish follow](../src/atmosphere.js), use the same sediment palette and distance cues with the submerged fog already in place. Avoid applying both tints. At low angles, check for floating roots, paper-thin stones and sudden fog changes.
- Once the still frames work, add a small, short-lived silt puff where a weight lands on mud or a struggling fish turns close to soft ground. Let it spread along the floor and settle. Skip it on bare rock. Keep the hook and fish visible throughout.

## Performance and sign-off

Use the bundled Three.js renderer and local assets. Batch repeated meshes by material in bounded world tiles. Keep large silhouettes stable, fade fine geometry into the matching ground pattern as it recedes, and reuse buffers while rowing. Keep submerged detail out of reflections and Overview. On Eco, drop loose grit meshes, fine leaf movement and silt particles first. Preserve the main stones, plant groups and openings.

| Check | Pass condition |
| --- | --- |
| Reference comparison | A contact sheet pairs each concept panel with a matching gameplay capture. Compare waterline, visible floor area, main silhouette, colour falloff and open space around the bait. All four habitats are recognisable with the labels covered. |
| Moving view | Row through tile boundaries, orbit both ways, zoom and switch between Cutaway, fish follow, Jetty and Overview. No moving rocks, obvious repeats, abrupt popping or exposed terrain underside. |
| Fishing | Land and release trout and perch from the bank and boat, then char on the deep shelf. Check depth readings, line contact, bait visibility and fish passage around cover, including after reload. |
| Rendering cost | Compare the same route before and after on desktop and tablet profiles in Eco, Auto and High. Record draw calls, triangles, memory and p95 frame time. Investigate more than a 10% frame-time increase before extending the scatter. Report physical device testing separately. |

Run `node tests/scene.mjs` before scene changes and repeat the [README checks](../README.md#checks-before-and-after-a-change) afterwards. Add placement tests for repeatable tile edges, submerged roots, supported rock bases and unchanged depth samples. Keep the planned population calibration and profiling work visible in the [roadmap](../ROADMAP.md).
