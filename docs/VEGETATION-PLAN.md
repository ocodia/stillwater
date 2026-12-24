# Stillwater · Woodland from the dinghy

**Stages 1–4 are playable across the loch.** [Watch two rowing clips and compare ten views](woodland/loch/index.html). The divider compares the previous island and southern grove study with the wider rollout. Check the [northwest bay in rain](woodland/loch/rain.png), [overcast light](woodland/loch/overcast.png) and [island at dusk](woodland/loch/dusk.png).

![Looking towards the bothy from the dinghy](woodland/loch/home-after.png)

## What changed around the loch

The six tree forms now occupy all 2,549 existing tree positions, including the 15 around the bothy. Three levels of detail share the same primary branch positions and lean. The near model has individual sprays, the middle model simplifies the edge of each spray and the far model folds each branch into a single cluster. Distant specular highlights are subdued. Main and mirror views share a selection and wind phase.

For a typical tree, the near and middle ranges start at 56 and 142 m on approach, or 31 and 90 m on Eco. They scale with tree size. On retreat, the camera has to travel an extra 7 or 15 m at normal scale before switching back. The camera boom changes the measured distance when zooming. Switching is discrete, so some changes may still be visible. The renderer retains nearby shadow casters even when outside the view and omits the smallest distant ground detail.

Bracken, saplings, heather, twigs and leaf litter follow tree roots. Open banks use tussocks with bent blades and seed heads. Shallow, gentler margins support sedges. Ground cover samples 16 m tiles and follows the same path and casting clearances as the landing. It leaves collision and underwater fish habitat alone.

## Rowing checks

Chrome on the local server, pixel ratio 1, 150 animation frame intervals per trial. Each table samples renderer counters at interval 120 including active mirror and shadow passes. The 1024 × 768 trials used mobile emulation on the same computer. The 1280 × 720 trials used desktop settings. Physical tablet performance remains unverified.

The local GLB grew from 1,600,600 to 2,051,960 bytes. Chrome reported 5.6 ms for one local request with the cache disabled. This excludes model parsing and shader compilation. The comparison media are separate from the game.

### Jetty departure

The median remained 16.7 ms for all six before and after pairs. These short trials measure frame cadence at the display limit and cannot establish available GPU headroom.

| Width | Preset | Draws before → after | Triangles before → after | 95th percentile ms before → after |
| --- | --- | ---: | ---: | ---: |
| 1280 | Auto | 138 → 135 | 1,080,602 → 1,251,705 | 16.7 → 16.7 |
| 1280 | Eco | 53 → 47 | 417,499 → 316,778 | 16.8 → 16.8 |
| 1280 | High | 138 → 135 | 1,080,650 → 1,251,753 | 16.8 → 16.7 |
| 1024 | Auto | 134 → 131 | 1,025,910 → 1,180,897 | 16.8 → 16.8 |
| 1024 | Eco | 52 → 46 | 402,131 → 293,352 | 16.8 → 16.7 |
| 1024 | High | 134 → 131 | 1,025,958 → 1,180,945 | 16.8 → 16.7 |

### Close approaches

The boat rows towards the island from X 103, Z −120 and towards the southern woodland from X −164, Z 333. These runs use the final three detail levels.

| Approach | Width | Preset | Median ms | 95th percentile ms | Draws | Triangles |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Island | 1280 | Auto | 16.7 | 16.8 | 118 | 973,551 |
| Island | 1280 | Eco | 16.7 | 16.7 | 46 | 340,572 |
| Island | 1280 | High | 16.7 | 16.8 | 115 | 962,787 |
| Birches | 1280 | Auto | 16.7 | 16.7 | 108 | 825,554 |
| Birches | 1280 | Eco | 16.7 | 16.8 | 39 | 245,642 |
| Birches | 1280 | High | 16.7 | 16.7 | 108 | 827,496 |
| Island | 1024 | Auto | 16.7 | 16.7 | 114 | 912,615 |
| Island | 1024 | Eco | 16.7 | 16.8 | 44 | 308,506 |
| Island | 1024 | High | 16.7 | 16.8 | 115 | 912,681 |
| Birches | 1024 | Auto | 16.7 | 16.8 | 108 | 808,576 |
| Birches | 1024 | Eco | 16.7 | 16.7 | 39 | 242,008 |
| Birches | 1024 | High | 16.7 | 16.7 | 110 | 806,700 |

## Earlier two-grove study · Stages 1 and 2

[Watch the two rowing approaches and compare six viewpoints](woodland/index.html). Check the [southern bank in rain](woodland/rain.png), [overcast light](woodland/overcast.png) and [island at dusk](woodland/dusk.png). The silent clips come straight from the game canvas. The stills retain the HUD. Waves, wildlife and boat motion vary between captures.

![Pines above the island ledge](woodland/cove-after.png)

The local 1,600,600-byte GLB supplies three pine and three birch forms. The new models occupy 26 island positions and 76 southern positions, including 36 trees from the overlapping procedural batches. Root coordinates and collision obstacles are unchanged. Pinning lower trunks and sharing the weather clock across colour and shadow materials keeps the two passes in step. Overview and distant views use the compact headland models. The grove switches as a group, so the transition may be visible. Matching intermediate silhouettes and wider rollout belong to stage 4.

| Auto view at 1280 × 720 | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Island at 119, −120 | 108 → 117 | 931,734 → 1,254,232 |
| Pines at 84, −132 | 104 → 114 | 1,041,777 → 1,366,203 |
| Southern woods at −86, 308 | 73 → 85 | 610,166 → 1,570,016 |
| Near shore at −186, 330 | 78 → 90 | 715,927 → 1,675,777 |

These Chrome samples include reflections and active shadow passes. Each displayed 60 fps. The extra geometry, especially in the south, warrants profiling before expansion. The captures do not establish sustained performance or tablet frame rates.

## Original brief

![Current island pines and birches seen from the dinghy](landscape/whole/island-after.png)

The [island](landscape/whole/island-after.png) shows dark horizontal pine crowns, solid birch outlines and an abrupt transition from trunk to grass. In the [southern woods](landscape/whole/south-after.png), similar crowns repeat across a larger group. Keep the two rocky shoulders of the island and the open ground between southern groves. Hold tree positions and counts fixed for the first comparison so we can tell what the models alone achieve.

There are four sources to account for. The [headland library](../art/blender/headlands.py) supplies the island and southern grove. The [landing library](../art/blender/landing.py) has separate models. [Wider woodland](../src/props.js) mixes generated pine stands with scattered cones and solid birch shapes. Changing one library alone leaves simple trees visible among the new ones.

## 1 · Give the trees structure

- Build a small shared, locally bundled GLB library with three forms per species. Give each a ground-level origin and matching height, spread and trunk dimensions across detail levels. Keep Blender optional for playing.
- **Scots pine.** Try a tall open tree, a broad mature tree and a weather-bent one. Flare the foot, taper and kink the trunk, expose a few bare lower limbs and fork the upper branches. Break the foliage into uneven sprays with holes between them. Let some tips extend beyond the main crown.
- **Silver birch.** Try a slender sapling, a forked adult and a leaning edge tree. Split the pale trunk at different heights. Let fine outer twigs hang below loose clusters of leaves. Vary the height and width of neighbouring crowns.
- Use small overlapping groups of leaves and needles around the edges, with larger masses inside. Start with opaque, shaped geometry and softened foliage normals. Keep bark and broken limbs more sharply defined. Check silhouettes against sky, water and dark rock.

**Review** the island and southern bank only. Row parallel to each stand, then drift in close and orbit. Look for branches carrying the canopy, daylight inside each crown and variation without a repeating outline. Check that the old tree is removed wherever its replacement appears.

## 2 · Bring light and weather into the canopy

- Paint muted variation from dark interiors to lighter growing tips. Give pine bark warmer upper patches and birch bark sparse dark scars. Add restrained light through thin outer leaves while keeping the shaded side readable at dusk.
- Use the existing [reed wind](../src/reedbank.js) and weather as references. Share broad gusts across neighbours, with small differences in timing. Pin the roots and lower trunk. Give pine tips a slow, small response and birch twigs a finer flutter. Let calm water have calm trees.
- Keep displaced branches consistent in the main, shadow and reflection passes. Test in still air first, then rain. Check foliage against the float and fishing line.

**First playtest decision.** Compare stages 1 and 2 with the current island and southern woods at the same tree density. Review a slow moving pass as well as stills. If the trees still read as solid shapes, adjust openings and branch spacing before increasing leaf counts.

## 3 · Connect the woodland floor to the water

- Use the existing [seeded bank tiles](../src/bank-cover.js) for nearby detail. Gather young trees, bracken and low scrub in sheltered pockets. Let pine litter, exposed roots and fallen twigs interrupt the grass under older trees. Leave irregular gaps around trunks.
- On open slopes use bent grass blades, dry seed heads and branching heather with small muted flower clusters. Replace the scattered purple stone shapes. At wet margins group sedges and rushes by water depth, easing into existing reeds. Keep bare shingle and exposed rock visible.
- Fit plants to the actual ground. Follow slope, wetness and canopy shade. Reuse the [path clearances](../src/bank-paths.js). Keep the bothy doorway, bank cast, oar sweep and navigable shallows clear. Do not change fish cover or walking obstacles for decorative foliage.

**Review** the [bothy approach](landscape/whole/home-after.png), [northwest bay](landscape/whole/north-after.png) and [Reedbank Cutaway](landscape/whole/reed-after.png). Check roots from below the bank, along the path and through the waterline. Revisit a tile to check that placement stays fixed.

## 4 · Extend around the loch and tune distance

- Replace the remaining tree sources using stable variation per tree. Keep the same species, root, lean, height and major branches at every distance. Preserve existing placement seeds, collision radii, canopy shade and fallback scenery.
- Start trials with detailed branches within 40 m, simplified sprays to 120 m and inexpensive matching silhouettes beyond. Tune by projected size, including zoom. Give each transition separate approach and retreat thresholds to avoid flicker when the boat pitches. Group instances by area, species and detail level. Use the main camera for both direct and reflected detail selection.
- Keep fine ground cover local. Reduce distant shadows, small foliage and motion first on Eco. Preserve the shape of the woodland in Overview. Check for abrupt swaps by rowing towards and away from a stand.

## Comparison and checks

Use Clear, paused at 08:00, Auto, 1280 × 720. Match the island at X 119, Z −120 and the southern woods at X −86, Z 308 with camera yaw π/2, pitch 0.12 and zoom 9.4 m. Add a close pass about 5–10 m offshore at the normal rowing pitch, recording the new camera positions before making changes. Repeat in overcast light, rain and dusk.

Before scene edits run `node tests/scene.mjs`. Add checks for grounded roots, stable variants across distance changes, placement on revisits and unobstructed paths. Run the full [README checks](../README.md#checks-before-and-after-a-change) after rendering changes.

Repeat the [landscape rowing benchmark](LANDSCAPE-PLAN.md#rowing-from-the-jetty) plus the close passes in Auto, High and Eco. Track median and 95th percentile frame times, draws, triangles, new asset bytes and loading time. Include shadows and reflections. Aim to keep the current desktop frame cadence and investigate any new spikes when entering a grove. Record physical tablet results separately from emulation.
