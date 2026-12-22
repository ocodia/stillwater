# The bothy landing

Open [landing.blend](landing.blend) to inspect the ten meshes in vertex colour mode. The source layout separates the models for editing. [src/landing.js](../../src/landing.js) places them by mesh name and local origin. Keep transforms applied to the mesh when resizing or rotating. Preserve the jetty origin at the centre of the first plank and the bothy origin at ground level.

[landing.py](landing.py) builds the library from scratch. Running this command from the repository root **overwrites the blend and GLB**. Save manual edits separately first.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/blender/landing.py
node tests/landing.mjs
node tests/scene.mjs
```

For manual changes export the whole library as glTF Binary to `assets/environment/landing.glb` with vertex colours and materials. Keep one mesh and material per named asset. The local Three.js r170 GLTFLoader and BufferGeometryUtils use relative imports and the [Three.js licence](../../assets/vendor/THREE-LICENSE.txt).

Compare the [original](../../docs/landing/before.png) and [updated](../../docs/landing/after.png) jetty views. The initial desktop Chrome checks recorded 60 fps in both samples, 106 to 71 draws and 324,576 to 433,396 rendered triangles. These are individual startup views with moving wildlife. The full kit adds 109,488 triangles including repeated instances and uses a 2.83 MB GLB. Mobile performance remains unverified.

Use `?simpleLanding` for the procedural comparison. The procedural models also cover loading, asset failures and camera distances of 160 m or more. The change of detail is abrupt. The rest of the loch retains its original scenery.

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
