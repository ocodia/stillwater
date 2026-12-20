# Stillwater · v0.2: The Fisherman

A no-build 3D Scottish loch prototype. Walk the fisherman from the jetty to the bothy on the eastern bank, or switch to Overview to explore the loch from above.

## Run on the Mac mini

Open Terminal and run:

```sh
cd ~/Documents/Stillwater
python3 -m http.server 8011 --bind 127.0.0.1
```

Open [Stillwater on Mini](http://127.0.0.1:8011/) in a browser with WebGL 2. No npm install, build step, account or Blender is needed. Three.js r170 is bundled under its [MIT licence](assets/vendor/THREE-LICENSE.txt). Don't open `index.html` as a file; the browser loads ES modules over HTTP. Stop the server with Ctrl+C. If port 8011 is already serving Stillwater, reuse it; if it serves another project, choose a free port and change the URL to match. The optional `npm start` script uses port 8000 and binds to all interfaces for testing on a trusted LAN.

## Controls

Walk with WASD, the arrow keys or the on-screen arrows. Drag to orbit around the fisherman and scroll or pinch to zoom. Select Overview for the full loch and use the movement controls to pan. Select Overview again to return to the fisherman where you left him. Jetty resets the fisherman to the start. Morning cycles the lighting presets and Auto cycles rendering quality.

## Checks before and after a change

1. Run `node tests/scene.mjs` (or `npm test`) from the project root. This checks scene generation and the walking route without a browser.
2. Open the local URL. Confirm the loading message clears, the loch and water render, the boat rocks at the jetty, and the FPS/draw counter updates.
3. From the starting view, walk forward along the centre of the jetty until both feet are on the bank. Turn right toward the bothy, approach its door, then walk back onto the jetty. Check the deck edge, the wall and the follow camera on the turn. Toggle Overview at the bothy and check it returns to the same position. Try Jetty, orbit, zoom, lighting and quality. Check the browser console for errors. After changing touch input, also try the touch arrows and pinch on a touch device.

## Continue in Codex

Start with [AGENTS.md](AGENTS.md) and the [handoff](CODEX-HANDOFF.md). The [design and roadmap](docs/GAME-DESIGN.md), [art direction](docs/CONCEPT-NOTES.md) and [six reference sheets](reference/README.md) are all in this folder. The original conversation is optional background.

- `index.html` and `style.css`: page, HUD and touch controls.
- `src/main.js`: renderer, controls, lighting and frame loop.
- `src/camera.js` and `src/walking.js`: follow and overview cameras, ground movement and the procedural walking pose.
- `src/terrain.js`: deterministic terrain, lakebed and sampling of the rendered ground.
- `src/water.js`: stylised water shader.
- `src/props.js`: instanced vegetation and procedural props, boat and character.
- `tests/scene.mjs`: scene-generation and walking-route smoke test.
