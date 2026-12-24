# Stillwater · The bothy and jetty up close

**Stages 1–4 are playable in v0.7.5.** [Watch the arrival and compare eleven views](landing/weather/index.html) or [open the silent clip](landing/weather/arrival.mp4).

## Weather and distance review

The lantern and its light share a dusk signal. Look for the warm panes, worn latch and hinge pins. Rain darkens exposed slate and timber gradually, with slower drying under clear skies. Waves move the wet edge on each of the ten posts. The walking surface remains level between the rope hitches.

The bothy and pier independently select close, middle and distant models. Approaching in Auto or High switches at 105 m and 22 m, or 74 m and 16 m in Eco. Retreat adds 16 m to the outer boundary and 5 m to the inner one to avoid repeated changes as the boat pitches. The mirror shares the same geometry. The two structures together use 48,152, 13,820 and 2,880 triangles from near to far. Changes are discrete and may still be visible.

The landing GLB grew from 5.02 to 7.20 MB. Both maps together remain 1.45 MB. Median local GLB parsing in Node rose from 0.63 to 0.95 ms over 15 warm trials per asset. This excludes transfer, texture decoding and GPU upload.

Short Chrome rowing runs, 150 frames per setting, with the same desktop GPU at pixel ratio 1. Each pair shows stages 1–2 → stages 3–4. Draws and triangles include the active render passes at sample 120.

| View and quality | Median ms | 95th percentile ms | Draws | Triangles |
| --- | --- | --- | --- | --- |
| Desktop 1280 × 720 Auto | 16.7 → 16.7 | 16.7 → 16.7 | 135 → 135 | 1,279,589 → 1,307,509 |
| Desktop High | 16.7 → 16.7 | 16.7 → 16.8 | 135 → 135 | 1,279,637 → 1,307,557 |
| Desktop Eco | 16.7 → 16.7 | 16.8 → 16.7 | 47 → 47 | 323,434 → 332,490 |
| Emulated tablet 1024 × 768 Auto | 16.7 → 16.7 | 16.7 → 16.8 | 131 → 131 | 1,208,781 → 1,236,701 |
| Emulated tablet High | 16.7 → 16.7 | 16.8 → 16.8 | 131 → 131 | 1,208,829 → 1,236,749 |
| Emulated tablet Eco | 16.7 → 16.7 | 16.8 → 16.8 | 46 → 46 | 300,008 → 309,064 |

Physical tablet performance, sustained load and the full manual checklist remain open.

## Earlier review of stages 1 and 2

[Compare the first eight views](landing/index.html).

![Bothy and pier from the dinghy](landing/side-study.png)

The front wall now has open masonry reveals around the teal door and window, with a sill, threshold, lintels and deeper corner stones. The slate courses overlap above the gable boards. The jetty has two narrower boards per original span, shaped post caps, transverse bearers, braces and iron fixings. Its 62 board tops retain the original deck height, length and usable width. The eight unrelated meshes in the landing kit retain their original vertex positions.

Two local 512 × 512 maps supply surface normals, tonal variation and roughness. Timber grain follows each board and bends around knots. Cut ends show growth rings. The window remains closed, and at this stage the lantern, weather behaviour and 160 m switch were unchanged.

| Desktop Chrome, 1280 × 720, Clear, Auto | Before | Stages 1–2 |
| --- | ---: | ---: |
| Landing GLB and surface maps | 2.83 MB | 6.47 MB |
| Instanced landing kit in the Node test | 119,883 triangles | 134,455 triangles |
| Jetty start, rendered triangles | 1,130,976 | 1,174,692 |
| Jetty start, draw calls | 118 | 118 |
| Alongside the pier, draw calls | 126 | 126 |

The captures are individual frames with live water, shadows and wildlife. The asset figures exclude the documentation images. Sustained performance and physical tablet checks remain open.

## Original brief

Keep the teal door, warm lantern, slate roof and low timber pier recognisable from the water. Aim for a little building that someone still looks after. Let foot traffic, rain and the loch explain where the materials have worn.

## Before the study

- [Walking on the deck](landing/planks-baseline.png) shows straight grain marks, identical fasteners and smooth bands around posts. Most of the near frame is timber.
- [Standing at the door](landing/entrance-baseline.png) reveals even rows of bevelled blocks. The door and window sit proud of the wall. Four opaque panes appear almost black [after sunset](landing/lamp-baseline.png).
- [Returning by dinghy](woodland/loch/home-after.png) puts the roofline, shaded space beneath the boards, post reflections and worn bank in the same frame.

## 1 · Give the structures depth

**Bothy.** Cut actual recesses into the front wall, including the backing mesh. Return the stonework into the openings. Build up the sill, jambs, lintels and a flush threshold. Mix large corner stones with smaller packing stones and recessed mortar. Vary course heights, chipped edges and face depths sparingly. Keep the walls convincingly load-bearing. Stagger overlapping slate courses, thin the exposed edges and add a ridge, eave boards, chimney flashing and a dark flue opening.

**Jetty.** Keep all 31 board centres, the 2.7 m width and the existing walking plane. Divide some wide boards into narrower timbers within that footprint. Break up the outer ends, soften worn corners and give occasional ends a shallow split. Show how the bearers sit on the piles, with a few braces and iron fixings visible from the boat. Round the post ends unevenly. Keep the open berth, oar sweep and route off the pier clear.

**Check** the untextured geometry in low side light from the deck, door and dinghy. Look for visible support under the deck, believable wall thickness, clean corners, no light leaks and no floating feet.

## 2 · Make the materials read at arm’s length

- Give each plank its own grain direction along its length, seed and tone. Bend grain around occasional knots. Show end grain on cut faces and post tops, with vertical grain down the piles. Replace the raised straight grain strips. Keep the centre walking line lighter and smoother than the edges.
- Use muted grey, ochre and brown minerals in the stone, with fine pitting, rough mortar and a few weathered faces. Carry the loch granite palette into the masonry. Vary the blue-grey slates in small groups. Add subtle timber grain and worn teal paint to the door.
- Keep detail local to the surface using UVs aligned to the joinery, packed material masks and a small locally bundled set of mipmapped colour, normal and roughness maps. Use vertex colour for larger variations. Keep the matte Style A finish. Reduce fine normals and contrast with distance, including in reflections.

**First review.** Compare stages 1 and 2 together before adding further detail. At minimum zoom the posts should read as cut timber and each stone should belong to the wall. From the dinghy the door, roof and landing should still stand out against the trees. Watch for shimmering grain as the boat pitches.

## 3 · Show use, water and weather

- Give the posts a dark submerged base and an uneven damp band at the mean waterline. Let wave height affect the narrow wet edge. Add modest algae on sheltered faces, darkening around fasteners and scuffs where the dinghy rubs. Tie rope wraps to the existing sagging rails with a visible knot and compressed fibres.
- Place moss at sheltered wall feet, runoff below the sill and chimney, and drier stone beneath the eaves. Use the existing weather signal for gradual darkening and restrained highlights on exposed slate and boards. Keep sheltered areas drier.
- Add hinge pins, rivets, a worn latch and a framed lantern with a bracket. Match its visible glow to the existing point light. Give the window faint sky reflections, a deep shadowed backing and a restrained warm dusk tint. Keep the door closed. An enterable interior is outside this pass.
- Blend the threshold into the existing path and bed the first shore-side support into gravel. Keep plants, spare rope and fittings clear of the route to the fishing spot.

**Check** the same angles dry, in rain and after sunset. The lantern should reveal stone relief without washing out the door. Check the waterline in Cutaway and from the moored dinghy.

## 4 · Keep the approach smooth and verify play

Use the [Blender source](../art/blender/landing.py) and [export guide](../art/blender/README.md). Preserve the named mesh origins, shared kit and no-build workflow. Isolate random seeds so edits to the pier do not regenerate unrelated plants or rocks. Keep the procedural fallback available through `?simpleLanding`.

Start with close fittings inside 20 m, simplified joinery beyond and a matching low-detail silhouette in the distance. Tune from moving views. Replace the abrupt current 160 m switch, retaining the same opening positions, roof, chimney, post rhythm and colour across levels. Use separate approach and retreat thresholds and the same selection in the mirror. Keep collision, obstacle data and camera clearance independent of visible detail.

Before editing scene code run `node tests/scene.mjs`. Extend `tests/landing.mjs` to verify deck bounds, height, origins and the clear walking route. Check the [walker](../src/walking.js), [boat](../src/dinghy.js) and [camera](../src/camera.js) against the most protruding surfaces. Run all Node suites and the [browser checklist](../README.md#checks-before-and-after-a-change). Include the jetty start, bothy corners, bank cast, boarding, rowing away, redocking, Overview, Cutaway and the fallback.

Record matched stills and a slow arrival by boat. Compare GLB and texture bytes, loading time, draw calls, triangles and median and 95th percentile frame times in Auto, High and Eco. Include shadow and mirror passes. Separate desktop, emulated tablet and physical tablet results.

## Repeatable views

Current Chrome captures use 1280 × 720, Auto, Clear and paused loch time. Positions are X and Z in metres. Camera angles are radians. For the exact walk-up views use the 3 m minimum zoom.

| View | Position | Yaw | Pitch | Time |
| --- | --- | ---: | ---: | --- |
| [Deck](landing/planks-baseline.png) | 259.63, 45 | −1.141 | 0.66 | 08:00 |
| [Door and window](landing/entrance-baseline.png) | 273.33, 54.49 | −1.241 | 0.12 | 08:00 |
| [Lantern](landing/lamp-baseline.png) | 273.33, 54.49 | −1.241 | 0.12 | 18:40 |
| [Dinghy, 9.4 m zoom](woodland/loch/home-after.png) | 244, 48 | −1.571 | 0.12 | 08:00 |
