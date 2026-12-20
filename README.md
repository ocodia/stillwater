# Stillwater · v0.1: The Loch

A no-build 3D Scottish loch prototype. Explore the loch from the jetty or the overview. The character, structures and boat are procedural stand-ins; walking, boating and fishing are not yet playable.

## Run on the Mac mini

Open Terminal and run:

```sh
cd ~/Documents/Stillwater
python3 -m http.server 8011 --bind 127.0.0.1
```

Open [Stillwater on Mini](http://127.0.0.1:8011/) in a browser with WebGL 2. No npm install, build step, account or Blender is needed. Three.js r170 is bundled under its [MIT licence](assets/vendor/THREE-LICENSE.txt). Don't open `index.html` as a file; the browser loads ES modules over HTTP. Stop the server with Ctrl+C. If port 8011 is already serving Stillwater, reuse it; if it serves another project, choose a free port and change the URL to match. The optional `npm start` script uses port 8000 and binds to all interfaces for testing on a trusted LAN.

## Controls

Drag to orbit, scroll or pinch to zoom, and use WASD, arrow keys or the on-screen arrows to move the **camera**. Jetty returns to the starting view; Overview shows the whole loch. Morning cycles the lighting presets and Auto cycles rendering quality.

## Checks before and after a change

1. Run `node tests/scene.mjs` (or `npm test`) from the project root. This checks scene generation without a browser, not WebGL output.
2. Open the local URL. Confirm the loading message clears, the loch and water render, the boat rocks at the jetty, and the FPS/draw counter updates.
3. Try Jetty, Overview, orbit, zoom, movement, lighting and quality. Check the browser console for errors. If you changed touch input, also try the touch arrows and pinch on a touch device.

## Continue in Codex

Start with [AGENTS.md](AGENTS.md) and the [handoff](CODEX-HANDOFF.md). The [design and roadmap](docs/GAME-DESIGN.md), [art direction](docs/CONCEPT-NOTES.md) and [six reference sheets](reference/README.md) are all in this folder. The original conversation is optional background.

- `index.html` and `style.css`: page, HUD and touch controls.
- `src/main.js`: renderer, camera, controls, lighting and frame loop.
- `src/terrain.js`: deterministic terrain, lakebed and shared height sampling.
- `src/water.js`: stylised water shader.
- `src/props.js`: instanced vegetation and procedural props, boat and character.
- `tests/scene.mjs`: scene-generation smoke test.
