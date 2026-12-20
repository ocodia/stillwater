# Stillwater: Codex handoff

The first v0.2 slice adds a walkable jetty and eastern bank with a follow camera. Start with [README.md](README.md), [the game design and roadmap](docs/GAME-DESIGN.md), and [the selected art direction and gameplay notes](docs/CONCEPT-NOTES.md). Six concept sheets are local in `reference/artwork/`.

## Run on Mini

From this project directory:

```sh
python3 -m http.server 8011 --bind 127.0.0.1
```

Open http://127.0.0.1:8011/. This serves only on Mini. No npm install, build step or Blender is needed: Three.js is bundled. Stop with Ctrl+C.

Use WASD, the arrow keys or the on-screen arrows to walk. Drag to orbit and scroll or pinch to zoom. Overview toggles between the full loch and the current player position. Jetty resets the player to the start. Follow the README smoke check for a round trip to the bothy.

## Scope and design decisions

- **v0.2, The Fisherman:** The existing procedural fisherman walks down the jetty onto a graded landing and around the outside of the bothy. Walking samples the same triangles the terrain renders and checks the deck, the waterline, steep terrain and the bothy wall. The follow camera supports orbit and zoom and shortens its distance when the bank or bothy obstructs it.
- **v0.1, The Loch:** The procedural loch, moving water, scenery, rocking dinghy, lighting and quality presets, and performance readout form the rendering baseline.
- **Selected fisherman:** Style A, a minimalist elongated silhouette with a mustard-yellow coat. Use the art sheets as references, not as final in-game models.
- **Next milestone:** Playtest the walking route and camera on a physical touch device before starting v0.3. The next gameplay slice is casting and retrieving a line from the bank. Catching, boating, sonar and progression follow later.
- **Technical direction:** No-build JavaScript ES modules and locally bundled Three.js/WebGL for this prototype. Blender to GLB/glTF is the planned bespoke asset pipeline, not a v0.1 runtime dependency. Preserve mobile performance from the outset.
