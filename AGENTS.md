# Stillwater contribution guide

- Start with [README.md](README.md) for launch and checks and [CODEX-HANDOFF.md](CODEX-HANDOFF.md) for the current baseline and next milestone. [Game design](docs/GAME-DESIGN.md) is the roadmap, not a list of shipped features. The [art notes](docs/CONCEPT-NOTES.md) and [local art index](reference/README.md) are design references; no previous chat is needed.
- v0.1 is a scenic loch and camera exploration prototype. Keep the jetty start and overview working. Default to the chosen Style A: a lanky, minimalist fisherman in a mustard-yellow raincoat, matte colours and an unobtrusive UI.
- Keep the no-build ES module setup and locally bundled Three.js unless asked to change them. No CDN, backend, API key or Blender is required to run the prototype. Concept sheets are not runtime assets; use GLB/glTF for future production models.
- Before changing scene modules, run `node tests/scene.mjs` (or `npm test`). After changing rendering or input, also follow the browser smoke checklist in the README. State what was not tested.
- For the next v0.2 slice, start with shoreline walking and a follow camera using the existing fisherman proxy. Keep boats, fishing, sonar, progression and asset production out of that first slice unless requested. Update the handoff when scope or launch instructions change.
