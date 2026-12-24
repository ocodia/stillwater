# Stillwater · From the waterline to the mountains

Stages 1–4 are playable around the whole loch in v0.7.5. [Compare ten matched viewpoints](landscape/index.html) against the previous island and western hills study. The gallery also includes [the path](landscape/whole/paths.png), [rain](landscape/whole/rain.png), [mist](landscape/whole/mist.png), [overcast](landscape/whole/overcast.png) and [dusk](landscape/whole/dusk.png).

## Whole loch review

Look for sharper northern ridges, darker ground in the sheltered northwest and warmer, more open slopes in the south. Exposed rock, heather, turf and gravel follow the land. Broken ledges and fallen blocks share contact shading with the bank. The paths to the bothy and fishing spot share the same curves as the planting clearances. The original waterline, submerged bed and landing grade are protected.

Nearby grass, heather and stones use three reusable batches. Eco reduces their range and density. Overview hides these small objects. Large rocks retain their silhouettes as smaller pieces drop out with distance. The pass adds 12,849 bytes of uncompressed JavaScript and reuses the existing GLBs. The gallery images are documentation only.

### Rowing from the jetty

Local headless Chrome, device scale 1, clock paused, same forward stroke route. Each run measured 150 animation frame intervals. The median stayed at 16.7 ms throughout. Counts below are individual frames sampled at interval 120 with the active quality preset. The smaller viewport used mobile emulation on the same computer. Physical tablet testing remains outstanding.

| Viewport | Quality | Draws before → after | Triangles before → after | 95th percentile ms before → after |
| --- | --- | ---: | ---: | ---: |
| 1280 × 720 | Auto | 135 → 138 | 1,115,504 → 1,060,688 | 16.7 → 16.8 |
| 1280 × 720 | Eco | 57 → 53 | 469,639 → 406,973 | 16.7 → 16.8 |
| 1280 × 720 | High | 135 → 138 | 1,115,552 → 1,060,736 | 16.7 → 16.7 |
| 1024 × 768 | Auto | 131 → 134 | 1,060,812 → 1,005,996 | 16.7 → 16.8 |
| 1024 × 768 | Eco | 56 → 52 | 454,271 → 391,605 | 16.7 → 16.8 |
| 1024 × 768 | High | 131 → 134 | 1,060,860 → 1,006,044 | 16.8 → 16.7 |

## Original island and western hills study

Open the matched [island](landscape/island-after.png) and [western ridge](landscape/skyline-after.png) captures. Check the [gravel pocket](landscape/close.png), [overcast light](landscape/overcast.png) and [dusk](landscape/dusk.png).

![East face of the island with the western hills beyond](landscape/island-after.png)

The terrain grid retains the original shoreline triangles. A higher northern crest and two low courses of granite frame a patch of shingle. The western mountains have a broken spur and branching gullies. Ground colours follow slope, exposure and downhill runoff. The existing headland GLB supplies the outcrops. This first pass preceded the new vegetation and wider rollout.

The Auto counter showed 60 fps in both matched views in desktop Chrome. The island rose from 100 to 106 draws and the skyline from 124 to 128. These are single-frame observations, not sustained performance measurements. Physical tablet testing remains outstanding.

Start with the east face of the island and the western mountains behind it. From the dinghy, a little gravel inlet should sit between two uneven rocky shoulders. Wet stones should give way to tussocks, then to dark ground under the pines. Leave a sweep of pale grass open on the left. Across the loch, a broken ridge should catch the early light above a darker gully. Look for the same shapes in the reflection.

This one composition tests three distances. Near the boat we should see individual stones and clumps of grass. Across the water we should see patches of vegetation following folds in the land. At the skyline we should recognise the shape of the mountains even in mist. Keep the matte colours, simple silhouettes and mustard coat of Style A.

## Original brief and four repeatable views

Captured in desktop Chrome at 1280 × 720, Auto quality, Clear, clock paused at 08:00. The boat views use heading zero, camera yaw π/2, pitch 0.12 radians and zoom 9.4 m. Positions are X and Z in metres. Also check the default rowing pitch of 0.41, where much of the skyline appears in the water.

| Original view | What stands out | First visible improvement |
| --- | --- | --- |
| [Island · 119, −120](landscape/island-before.png) | A smooth, almost symmetrical mound with a bare strip below the trees | Uneven shoulders, pockets of scree, a sheltered strip of gravel and ground cover connecting the trees to the shore |
| [Western hills · 243, 47](landscape/skyline-before.png) | Blue summits have few internal features. The lower slopes carry soft green and purple patches | Different ridge profiles, shadowed gullies, angled rock exposures and broad sweeps of grass |
| [West cliffs · −148, 18](landscape/cliff-before.png) | Several upright rocks repeat the same angle. Bright ground shows through gaps under the right edge | Connected ledges with broken ends, shaded crevices and fallen blocks embedded at the foot |
| [Landing · Jetty reset](landscape/landing-before.png) | Bothy, trees and flowers have detail, but the open ground between them is very even | Worn earth towards the door, damp gravel near the jetty, moss at boulders and tufts along the path |

## 1 · Shape the island and western ridge

Make the first comparison with simple lighting and a single ground colour. If the forms disappear without texture, refine the geometry first.

- Keep the familiar peaks, saddles, bays and navigation landmarks. Give one western summit a steep fractured face, a gentler shoulder and a spur running down into the foothills. Cut two or three branching gullies that widen downhill and open into small fans of loose stone. Leave a quieter ridge behind it so the layers separate.
- Break the island's even incline with an offset crest, shallow hollows and low shelves. Form the impression of a gravel inlet using rocks and ground cover along the existing waterline. Keep the playable shore and submerged shelf fixed.
- The [terrain](../src/terrain.js) uses a regular grid with about 9.1 m between vertices. Shape broad ridges in the height function. Use fitted, locally bundled GLB outcrops for sharp ledges and overhangs smaller than a grid cell. Start with the [existing granite library](../art/blender/README.md#headlands-and-woodland). Add variants only where the silhouette repeats.
- Preserve every triangle that touches the water or lies on the graded landing, including a buffer around those faces. Fade terrain edits into the protected area. Sample the final rendered triangles for roots, stone bases, collision and camera clearance. Keep the terrain texture and height queries in sync.

**Review** the island and skyline from both boat angles. The profiles should read in silhouette, with no straight seam at the shore, floating trees or new obstacles in rowing water.

## 2 · Give the ground a shared material system

Use the loch bed's approach of deriving colour and placement from the same measurements. Build a cached land map from elevation, slope, aspect, curvature, shelter, distance to water and drainage. Derive drainage from downhill paths on the terrain grid. Accumulate moisture in hollows and along those paths. Blend the following materials with soft, irregular boundaries.

| Location | Surface treatment | Geometry that belongs there |
| --- | --- | --- |
| Water's edge | Dark wet stone fading into sand, gravel and damp earth. Match the sediment visible through the shallows | Partly buried cobbles, driftwood, rushes in sheltered pockets |
| Lower slopes | Olive grass, straw tips, patches of worn peat and cooler moss in hollows | Uneven tussocks, low heather and occasional exposed slabs |
| Woodland | Dark soil, needle litter and root shadows beneath crowns, with lighter gaps | Ferns, fallen branches, young birch and broken stumps |
| Exposed hills | Muted heather and dry grass wrapping around outcrops. Pale scree collects below steep faces | Fractured shelves and irregular fans of angular stones |
| Upper crags | Cool granite with warmer weathered faces and damp seams following gullies | Long rock ribs, broken crest lines and sparse ledges |

Use broad colour changes over tens of metres, smaller patches over a few metres and fine grain only at walking distance. Project rock detail along the dominant face axes to avoid stretching on cliffs. Vary the orientation and scale of local texture samples to hide repeats. Keep the strongest contrasts at rock edges and in crevices. Fade fine detail with distance to prevent shimmer while rowing. Use the same material in reflections.

**Review** the island again before extending the work. The shore, woodland floor and summit should remain distinct in Clear, Overcast and dusk light. A material transition should follow the ground even where two slopes share the same elevation.

## 3 · Connect rock, vegetation and human use

- At the west cliffs, fit each large block to the bank. Carry a shared fracture direction through neighbouring pieces, interrupt it with fallen slabs and taper the debris into smaller fragments. Align the dry granite with the underwater rocky shelf in Cutaway.
- In [the existing tree groups](../src/props.js), thin the evenly spaced conifers on exposed ridges. Grow irregular groups in sheltered folds, with shorter windswept trees along their edges. Keep gaps through which the terrain is visible. Vary ages and crown shapes before increasing counts.
- At the bothy, trace a worn route from the jetty to the door and a fainter branch towards the fishing spot. Place grass at the edges, small stones in depressions and moss at the bases of rocks. Keep the walking line, entrance, casting lane and oar sweep clear.
- Use stable, seeded placement and instance repeated objects by area. Reserve small plants and loose stones for nearby ground. Use the existing local Three.js setup and matte GLB assets. Concept sheets stay outside the runtime.

**Review** from a moving boat and on foot. Rock bases should remain planted, trees should overlap in groups, and the bank should lead the eye naturally towards the bothy. Check the float against the reflected landscape.

## 4 · Extend and verify

Apply the approved rules to the other headlands, southern birch woods, northwest bay and distant ridges. Keep the northwest bay damp and sheltered, the west rocky, and the south more open. Preserve calm, sparsely detailed stretches between recognisable places.

- Before changing scene code, run `node tests/scene.mjs`. Record the four views above, Overview and Reedbank Cutaway. Save matched after images in the same folder.
- Compare terrain against the original waterline, bed heights and landing samples. Test for unsupported rock bases, floating roots, reproducible placement and clear routes. Run all Node suites and the [browser checks](../README.md#checks-before-and-after-a-change).
- Measure frame times, draws, triangles and asset size before and after each pass. Include the mirror and shadow passes. Compare the same rowing route in Auto, High and Eco on desktop and tablet. The earlier environment pass already exceeded the initial mobile draw target. Reduce distant scatter and shadow casters first. Preserve the ridge silhouette on every setting.
- Check sunlit and shaded faces at morning and dusk, mist between ridges, rain on the bank, and the transition into Cutaway. Record physical device checks separately from simulated views.

**Current review** — Compare the full route in motion and check performance on a physical tablet.
