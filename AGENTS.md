# Stillwater contribution guide

- Read [ROADMAP.md](ROADMAP.md) before planning or starting a milestone. Use [README.md](README.md) for launch and checks, [CODEX-HANDOFF.md](CODEX-HANDOFF.md) for details of the current build and [game design](docs/GAME-DESIGN.md) for the original scope. The [art notes](docs/CONCEPT-NOTES.md) and [local art index](reference/README.md) are design references; no previous chat is needed.
- The current v0.5 baseline includes rowing, steering and returning to the jetty alongside the existing bank-side catch-and-release loop. Keep the jetty start and overview working. Default to the chosen Style A: a lanky, minimalist fisherman in a mustard-yellow raincoat, matte colours and an unobtrusive UI.
- Keep the no-build ES module setup and locally bundled Three.js unless asked to change them. No CDN, backend, API key or Blender is required to run the prototype. Concept sheets are not runtime assets; use GLB/glTF for future production models.
- Before changing scene modules, run `node tests/scene.mjs` (or `npm test`). After changing rendering or input, also follow the browser smoke checklist in the README. State what was not tested.
- Follow the next milestone in ROADMAP.md unless Paul asks for a different priority. Keep shipped features distinct from planned work. Update the roadmap and handoff together when the baseline or next milestone changes.
