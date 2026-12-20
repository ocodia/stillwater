# Stillwater: Codex handoff

The first v0.3 slice adds bank-side casting and retrieval at the bothy. Start with [README.md](README.md), [the game design and roadmap](docs/GAME-DESIGN.md), [the art direction](docs/CONCEPT-NOTES.md) and [the local references](reference/README.md).

## Run on Mini

From this project directory:

```sh
python3 -m http.server 8011 --bind 127.0.0.1
```

Open http://127.0.0.1:8011/. This serves only on Mini. No npm install, build step or Blender is needed: Three.js is bundled. Stop with Ctrl+C.

Use WASD, the arrow keys or the on-screen arrows to walk. Drag to orbit and scroll or pinch to zoom. Overview toggles between the full loch and the current player position. Jetty resets the player to the start. At the ring by the bothy, select Fish or press E. Hold and release Space or the cast button to cast, then hold it to retrieve the float. Follow the README smoke checks for the route and the first cast.

## Scope and design decisions

- **v0.3, The First Cast:** The bank spot uses a lake-facing aim arc and a closer camera. The fisherman swings a procedural spinning rod, sends a float over the water, and can pause or finish retrieval. The float bobs on the water shader's wave phases. The line uses a drawn curve with slack. Leaving, using Jetty or opening Overview clears any cast.
- **v0.2, The Fisherman:** The existing procedural fisherman walks down the jetty onto a graded landing and around the outside of the bothy. Walking samples the same triangles the terrain renders and checks the deck, the waterline, steep terrain and the bothy wall. The follow camera supports orbit and zoom and shortens its distance when the bank or bothy obstructs it.
- **v0.1, The Loch:** The procedural loch, moving water, scenery, rocking dinghy, lighting and quality presets, and performance readout form the rendering baseline.
- **Selected fisherman:** Style A, a minimalist elongated silhouette with a mustard-yellow coat. Use the art sheets as references, not as final in-game models.
- **Next milestone:** Playtest walking and fishing on physical touch hardware, then take the existing bank loop into v0.4, The First Catch.
- **Technical direction:** No-build JavaScript ES modules and locally bundled Three.js/WebGL for this prototype. Blender to GLB/glTF is the planned bespoke asset pipeline, not a v0.1 runtime dependency. Preserve mobile performance from the outset.
