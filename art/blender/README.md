# The bothy landing

Open [landing.blend](landing.blend) to inspect the fourteen meshes in vertex colour mode. The source layout separates the models for editing. [src/landing.js](../../src/landing.js) places them by mesh name and local origin. Keep transforms applied to the mesh when resizing or rotating. Preserve the jetty origin at the centre of the first plank and the bothy origin at ground level.

[landing.py](landing.py) builds the library from scratch. Running this command from the repository root **overwrites the Blend, GLB and two surface maps**. Save manual edits separately first.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/blender/landing.py
node tests/landing.mjs
node tests/scene.mjs
```

[Landing structures](landing_structures.py) generates the bothy and pier. Their first UV set follows the surface in metres. The second stores a material code and piece seed. Preserve both sets and the Tint attribute. [Landing maps](landing_maps.py) uses Blender’s bundled NumPy to generate two seamless 512 × 512 PNGs. These are linear data with normal XY in red and green, tonal variation in blue and roughness in alpha. Leave alpha intact and disable colour conversion. The runtime reads them in [landing-material.js](../../src/landing-material.js). No Blender installation is needed to play.

[Review stages 3 and 4](../../docs/landing/weather/index.html). Keep the local pivots of Bothy and Jetty identical across their base, Mid and Far meshes. Finish 11 identifies lantern glass. The GLB is 7.20 MB and the two maps total 1.45 MB. The original kit figures below are historical.

For manual changes export the whole library as glTF Binary to `assets/environment/landing.glb` with vertex colours and materials. Keep one mesh and material per named asset. The local Three.js r170 GLTFLoader and BufferGeometryUtils use relative imports and the [Three.js licence](../../assets/vendor/THREE-LICENSE.txt).

Compare the [original](../../docs/landing/before.png) and [updated](../../docs/landing/after.png) jetty views. The initial desktop Chrome checks recorded 60 fps in both samples, 106 to 71 draws and 324,576 to 433,396 rendered triangles. These are individual startup views with moving wildlife. The full kit adds 109,488 triangles including repeated instances and uses a 2.83 MB GLB. Mobile performance remains unverified.

Use `?simpleLanding` for the procedural comparison. The procedural models also cover loading and asset failures. Once loaded, the bothy and jetty each use three levels of detail with separate approach and retreat distances.

## Headlands and woodland

[headlands.blend](headlands.blend) contains the granite face, shelf, spire, Scots pine and silver birch used in [the wider loch](../../src/headlands.js). Both generators use [mesh_tools.py](mesh_tools.py). Use separate background Blender processes because each script starts with an empty scene. The command below replaces the headlands Blend and GLB files.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/blender/headlands.py
node tests/headlands.mjs
```

Keep the material's vertex colours and the object names. The rock origins sit at the wet margin. The runtime fits each rock to the bank, so the nominal face heights in the Blender script and placement code must agree. Tree origins sit at ground level.

## Fisherman and dinghy

The [Style A fisherman](../../reference/artwork/fisherman.png) and [wooden dinghy](../../reference/artwork/boats-equipment.png) are modelled together in [angler.blend](angler.blend). Run [angler.py](angler.py) with the shared mesh helpers in the same directory to rebuild both files. This overwrites the edited Blend and GLB.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/blender/angler.py
node tests/angler.mjs
node tests/scene.mjs
```

The library uses eight named meshes with matte vertex colours. The Blender layout shows both limbs and oars. When exporting manual edits, exclude objects ending in `Opposite` and preserve the original local origins. The game mirrors the paired parts. Use metres, with the fisherman facing positive Z and the bow facing negative X in game coordinates.

| Mesh | Runtime origin |
| --- | --- |
| Oilskin, AnglerHead | Feet at the deck surface |
| Sleeve, Cuff | Shoulder and elbow respectively |
| Thigh, Wellies | Hip and knee respectively |
| ClinkerHull | Hull centre, near the waterline |
| AshOar | Rowlock, positive Z towards the blade |

[src/angler.js](../../src/angler.js) attaches these parts to the gameplay pivots. The elbow positions follow the grip targets with a two-segment arm solve. The knee and hip angles follow boarding progress. The walking pose, fishing rod, wave motion, steering and collisions still come from the simulation. Reflections and shadows use the same meshes. If the GLB is missing or incomplete the original character and hull remain available.

See the [jetty](../../docs/angler/jetty.png), [bank cast](../../docs/angler/bank.png), [rowing view](../../docs/angler/rowing.png) and [stowed oars](../../docs/angler/anchor.png).

Desktop Chrome checks of the [fisherman](../../docs/angler/fisherman.png) and [dinghy](../../docs/angler/dinghy.png) showed 59 and 60 fps respectively. The dinghy view reached 1,062,346 triangles across all passes, above the initial one-million target. These are point samples. Browser checks included perch and char catch-and-release with persistence, the three quality modes, rain, Overview, a portrait viewport and a blocked asset request. The full browser checklist and physical tablet testing remain outstanding.

## Fish

[Fish library](fish.blend) · [Three.js preview](../../docs/fish/species.png) · [Reference sheet](../../reference/artwork/fish.png)

The library contains brown trout, European perch and Arctic char, arranged vertically in that order. Each mesh uses one packed colour map with the flank, fin rays and eyes on separate UV regions. The spots, scales and bars are generated in [fish.py](fish.py). The game loads [fish.glb](../../assets/models/fish.glb) locally and shares each species' geometry and texture between the resident instances and the fish on the line.

Preserve the object names BrownTrout, EuropeanPerch and ArcticChar. The game ignores the display offsets. Each lip is at the local origin and the tail reaches −1 on X. The game scales the fish by its recorded length and the existing species visibility multiplier. The swim shader bends the mesh along X, including the fins. Export as GLB with UVs, normals, materials and textures.

From the project root, rebuild with Blender 5.3 or run just the last command to check an existing export. Rebuilding overwrites both the Blender file and the GLB, including any manual edits.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b -P art/blender/fish.py
node tests/fish.mjs
```

In Chrome, open [Fish debug](http://127.0.0.1:8011/?fishDebug=1), choose each population and enter ID 1. Orbit and zoom to check both flanks, eyes and tail movement. Check that the line meets the lip when landing a fish. Blocking fish.glb and reloading should restore the procedural models.

## Reedbank shelf

[Blender library](reedbank.blend) · [Generator](reedbank.py) · [Cutaway](../../docs/reedbank/shelf.png)

Run `/Applications/Blender.app/Contents/MacOS/Blender -b -P art/blender/reedbank.py` from the project root to rebuild the Blender file and `assets/environment/reedbank.glb`. This overwrites manual edits. Keep the local origins and vertex colours of Granite, Cobble, Slab, Pebble, Roots, Sedge, Grass and Bloom. The [shelf placement code](../../src/reed-shelf.js) uses the geometry independently of the Blender display layout.

## Rocky shelves

[Blender library](rocky-shelf.blend) · [Generator](rocky-shelf.py) · [Island cutaway](../../docs/rocky-shelf/island.png)

Run `/Applications/Blender.app/Contents/MacOS/Blender -b -P art/blender/rocky-shelf.py` to regenerate the Blender source and `assets/environment/rocky-shelf.glb`. This replaces manual edits. Preserve the vertex colours and local origins for SplitGranite, CleavedSlab, TumbledBlock, Windfall and Snag. Each branch extends along local positive X from its buried end. [Shelf placement](../../src/rocky-shelf.js) uses each mesh independently of the display layout.

Run `node tests/rocky-shelf.mjs` to check placement and the depth reading over the rocks. The fishing rig, fish habitat, fish-follow camera and depth ticks sample the upper surfaces of the larger pieces. Small chips serve as ground detail. The foreground cut follows the underlying slope.

## Sheltered bay

[Blender library](sheltered-bay.blend) · [Generator](sheltered-bay.py) · [Evening survey](../../docs/sheltered-bay/dusk.png)

Run `/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/blender/sheltered-bay.py` to rebuild the Blender file and `assets/environment/sheltered-bay.glb`. This replaces manual edits. Preserve the root origins and vertex colours for Pondweed0, Pondweed1, Rosette and Ribbon. Shale is centred on the bed. [Bay placement](../../src/sheltered-bay.js) sets the height and heading of each instance and bends the shoots above their roots.

## Loch woodland and ground cover

Run `blender -b -P art/blender/woodland.py` from the repository root to regenerate `assets/environment/woodland.glb`. The six root-local trees have matching Mid and Far meshes built from the same boughs. Keep the names ScotsPine0–2 and SilverBirch0–2 with those suffixes. The first UV coordinate flags foliage and the exported second coordinate identifies birch flexibility. The bank uses Tussock, Sedge, Bracken, Ling, Sapling and Litter. Object offsets are for display only. See the [woodland review](../../docs/VEGETATION-PLAN.md).
