# Stillwater: Codex handoff

The v0.1 prototype is already in this folder. Start with [README.md](README.md), then [the full game design and roadmap](docs/GAME-DESIGN.md) and [the selected art direction and gameplay notes](docs/CONCEPT-NOTES.md). The [original ChatGPT conversation](https://chatgpt.com/c/6b26eb16-fdcc-83ed-ba4c-f452c79690e0) contains the full visual discussion; six concept sheets are already local in `reference/artwork/`.

## Run v0.1 on Mini

From this project directory:

```sh
python3 -m http.server 8011 --bind 127.0.0.1
```

Open http://127.0.0.1:8011/. This serves only on Mini. No npm install, build step or Blender is needed: Three.js is bundled. Stop with Ctrl+C.

Drag to orbit; use WASD or arrow keys to explore; scroll to zoom. The Jetty and Overview controls switch views. Test the current scene before adding features.

## Scope and design decisions

- **v0.1, The Loch:** A deliberately quiet 3D scene and camera exploration, not yet a playable fishing loop. The prototype includes a procedural loch and lakebed, stylised moving water, vegetation, bothy, jetty, rocking dinghy, fisherman proxy, three lighting presets and a performance readout.
- **Selected fisherman:** Style A, a minimalist elongated silhouette with a mustard-yellow coat. Use the art sheets as references, not as final in-game models.
- **Later milestones:** Player movement, then casting and catching, then playable boating. The eventual game lets players explore a Scottish loch, read depth with sonar, use a depth-aware underwater cutaway, collect fish in a journal and fund equipment upgrades with their value. Keep the pace relaxed and the interface unobtrusive.
- **Technical direction:** No-build JavaScript ES modules and locally bundled Three.js/WebGL for this prototype. Blender to GLB/glTF is the planned bespoke asset pipeline, not a v0.1 runtime dependency. Preserve mobile performance from the outset.

Suggested Codex starting prompt: “Read `CODEX-HANDOFF.md` and the README. Run Stillwater v0.1 locally on Mini and verify that the loch, water and camera controls render and respond. Don’t start v0.2 until we’ve reviewed the scene.”
