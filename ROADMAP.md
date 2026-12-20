# Stillwater roadmap

**Current prototype is v0.7.3, Beneath the Surface, with a scouting cutaway from shore and the dinghy.**

This page tracks what is playable and what is next. The [original design and detailed milestone checklist](docs/GAME-DESIGN.md#14-development-roadmap) describe the target for each release, not the current completion status. See the [Codex handoff](CODEX-HANDOFF.md) and [README smoke checks](README.md#checks-before-and-after-a-change) for the current build.

| Milestone | Status and goal |
| --- | --- |
| **v0.1 · The Loch** | Playable scene prototype: procedural loch, moving water, scenery, overview and performance readout. |
| **v0.2 · The Fisherman** | Playable first slice: walk from the jetty around the bothy with a follow camera. The character is still a procedural proxy. |
| **v0.3 · The First Cast** | Playable: aim, charge a cast and retrieve the float from the bothy bank spot. |
| **v0.4 · The First Catch** | The bothy-bank catch-and-release loop is playable. A brown trout finds settled bait and can be hooked, fought, landed and returned to the loch. Landed fish show a catch summary and remain in the local catch log after release. Physical touchscreen playtesting is pending. |
| **v0.5 · On the Water** | Playable: row, steer, anchor, fish from the dinghy, land and release trout, and return to the jetty. Boat catches record their loch coordinates. The motorised skiff and physical touchscreen testing remain pending. |
| **v0.6 · A Living World** | The day/night cycle, gradual weather, opt-in sound and visible wildlife are playable. The clock has speed and pause controls, and ambience has its own volume. The combined regression and desktop and tablet simulator profiles are complete. |
| **v0.7 · Beneath the Surface** | In progress. Reedbank and adjustable bait depth are playable. The cutaway lets you follow resident trout and survey the lakebed while walking, rowing, anchored or fishing. Trout behaviour drives bites, and developer overlays show positions, routes and decisions. |
| **v0.8 · Discovery** | Planned: interactive map, journal, discoveries and equipment progression. |
| **v0.9 · Polish** | Planned: performance, accessibility, touch, offline support and device testing. |
| **v1.0 · Stillwater** | Target: one complete loch with a living ecosystem, three boats, twelve fish species and persistent progression. |

## Next in v0.7

Add perch and local shoals around Reedbank, with observable feeding and responses to disturbance. Arctic char and bottom fishing build on the resident fish simulation. Physical touchscreen playtesting remains pending. [v0.7 implementation plan](docs/V0.7-PLAN.md) · [v0.6.6 verification report](docs/V0.6.6-VERIFICATION.md)

After a milestone changes, update this page and `CODEX-HANDOFF.md` in the same change. Keep the original design checklist as the historical plan.
