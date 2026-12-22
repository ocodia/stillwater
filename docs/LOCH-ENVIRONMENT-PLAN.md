# Stillwater · Loch environment art plan

## Implemented in v0.7.5

The [Blender landing](../art/blender/README.md) is in game. The wider landscape uses the existing Three.js terrain so walking and depth queries share the visible surface. Ridges rise beyond the shoreline, with exposed stone, heather and clustered pines. The shallow-water shader reads the terrain vertex elevations, interpolates each triangle and adds sand, pebble colour and a wet margin. The pebbles are a shading effect. Wave displacement, lakebed elevations and fishing depths are unchanged.

Auto and High use a mirrored camera with a clip plane at the mean water level. Wind-driven ripples distort the image. Eco, Overview, Cutaway and fish follow omit the second render. The mirror includes the landscape, landing, boat, fisherman and reeds. Gameplay markers and wildlife are omitted.

### Headlands and lighting

The [Blender library](../art/blender/README.md#headlands-and-woodland) adds 95 granite formations and 226 trees across five banks and the island. The [west cliffs](headlands/Cliff.png) have taller faces, while the [southern birch woods](headlands/Birch.png) drop towards lower shelves. Placement checks rock vertices against the rendered bank. The original loch outline and fishing depths remain unchanged.

Compare the [morning jetty](headlands/Jetty.png) with [night](headlands/Night.png), or the [open water](headlands/Hills.png) with [mist](headlands/Mist.png). A 2048-pixel directional shadow map covers a 78 m square around the player. Cloud cover softens and weakens the shadows. Eco, Overview, Cutaway and underwater tracking skip this map. Woodland ground shading and the dusk lantern remain.

Desktop Chrome Auto samples showed 59 fps and 199 draws at the jetty, 60 fps and 207 draws facing the bothy and 60 fps and 234 draws facing the hills. The last view submitted 955,240 triangles across the passes. These are short samples. The mobile draw budget is still exceeded in Auto. No physical tablet measurements were taken.

### Earlier desktop checks before headlands and shadows

Compare the [previous view](loch/oldHills.png) with the [new hills](loch/lochHills.png), [landing from the dinghy](loch/lochBoat.png), [bank cast](loch/lochFloat.png) and [Overview](loch/lochMap.png).

In the final Chrome Auto samples the jetty showed 59 fps and 139 draws, the dinghy facing the bothy 60 fps and 147 draws, and the hills 60 fps and 142 draws. The original views showed 60–61 fps and 71–76 draws. Eco showed 60 fps and 72 draws at the jetty. These are point samples. The extra pass pushes draw counts above the initial mobile target in Auto. Physical tablet performance is unverified.

Run `node tests/loch.mjs` alongside the scene and landing tests. Browser checks covered the walking route, boarding, rowing, anchoring, bank casting, Cutaway, tracking each species, Overview, Jetty, quality switches, weather, time of day and a portrait viewport. The complete browser checklist and physical touch testing remain outstanding.

## Original plan

Proposed art pass for v0.7.5. The first review covers the eastern landing, the view back from the dinghy and the surrounding skyline. The wider loch follows once those views work in game.

## Visual target

Use the [diorama](../reference/concepts/loch-diorama.png) for depth and composition, the [scene studies](../reference/concepts/loch-scene-studies.png) for restraint in daylight and rain, and the [map](../reference/concepts/loch-adventure-map.png) for the rhythm of sheltered bays, wooded points and open slopes. Keep the existing geography. Aim for a recognisable Scottish loch through geology, plant growth and believable construction. Retain matte surfaces, soft light and the mustard coat as the most legible bright accent.

At water level, place a broken line of wet stones and reeds in front of the bothy. Let a pale birch frame one side and a group of windswept pines lead the eye towards the headland. Leave a clear patch of water around the float. Across the loch, alternate dark woodland with grass and exposed crags, then soften the furthest ridge into mist.

## 1 · Establish scale and comparison shots

- Run `node tests/scene.mjs` before scene edits. Record matching browser views at fixed time, weather, camera and quality. Include the jetty start, bothy fishing spot, dinghy facing home, Overview and Reedbank cutaway. Record frame time, draw calls, triangles and transfer size.
- Generate a Blender layout guide from the actual rendered terrain triangles, water level and interaction bounds. The terrain grid is roughly 9 m across each cell. Check rock bases against interpolated `groundHeight`, especially on the graded landing.
- Mark the deck, walking route, bothy entrance, casting lane, mooring, oar sweep and fish habitat as clearances. Preserve the 7 × 5 m bothy footprint and 2.7 m deck width with its walking surface at 0.99 m.

## 2 · Build a reusable Blender kit

Use Blender 5.3.1 on this Mac. Keep editable collections and repeatable Python generation and export scripts under `art/blender/`. Work in metres, apply scale, place origins at ground contact and export named models to `assets/environment/` as GLB. Use the sheets as modelling guides only.

| Reference | First models | What to look for |
| --- | --- | --- |
| [Rocks](../reference/artwork/rocks.png) | Rounded glacial boulder, fractured slab, pebble cluster | Uneven facets, shared bedding direction, moss on upper faces and dark wet bases |
| [Vegetation](../reference/artwork/vegetation.png) | Scots pine and silver birch, two silhouettes each, plus heather, coarse grass, rushes and reed clumps | Open branching, irregular crowns, pale birch bark and tapered leaves of mixed heights |
| [Structures](../reference/artwork/structures.png) | Stone bothy and timber jetty | Recessed teal door and window, slate courses, chimney, beams, softened plank edges, posts and rope |

Start with a small grouping of rock, pine, birch and rushes on the landing guide. Check the silhouettes from eye level before building variants. Use vertex colours and a small matte material palette. Keep fine details on close models and create simplified distant silhouettes. Check a GLB round trip for scale, orientation, normals and colour before exporting the full kit.

## 3 · Test the landing in Three.js

- Bundle a GLB loader compatible with the local Three.js revision and its dependencies. Keep the existing no-build launch and procedural fallback. Separate visual replacements in `src/props.js` from the deck, spawn, collision and boarding data. Retain a development switch for matched comparisons.
- Replace the broad scenery exclusion around the start with the measured clearances. Hand-place the foreground groups. Use seeded clusters elsewhere, grouped by slope, exposure and height above water. Coordinate with `src/reedbank.js` to avoid duplicate plants. Keep solid obstacles outside walkable and navigable routes.
- Use shared geometry and instancing by model and distance. Check the new landing from the boat in daylight and rain. Reject obvious repeated silhouettes, floating roots, obscured controls or blocked views of the line and float.

## 4 · Extend the landscape and water

- Break up broad terrain colour bands with slope-based exposed stone, patchy heather and darker wet margins. Add overlapping distant ridges outside the playable shore. Keep lakebed geometry, fish depths and anchoring unchanged.
- Test a low-resolution shoreline depth map sampled from the rendered ground for shallow-water tint and the wet edge. The current water shader estimates depth separately. Check the island and graded bank for mismatches. Preserve wave motion, wakes and underwater visibility.
- Trial reduced-resolution reflections of the shore on high quality. Measure the extra render cost before enabling them. Retain the existing sky reflection on lower settings.
- Once the landing passes review, extend the kit to sheltered reed beds, pine-covered points and rocky exposed banks. Review from Overview for distinct regions and natural gaps. Leave new landmarks and changes to the loch outline for a separate gameplay decision.

## Review and delivery

Deliver editable Blender sources, export scripts, runtime GLBs, matched before/after game captures and a performance comparison. Run the scene suite again and complete the [README browser checks](../README.md#checks-before-and-after-a-change), including bank and boat fishing, cutaway, fish follow, weather, Jetty and Overview. Test missing-asset fallback. Report simulator and physical device results separately.

Use the [design budgets](GAME-DESIGN.md#16-performance-targets) for the whole scene. Aim for 60 fps desktop and at least 30 fps mobile, under 300 and 120 draw calls respectively. Compare against measured v0.7.5 before deciding how much detail to spread around the loch. Reduce distant geometry and shadow casters first if the landing costs too much.
