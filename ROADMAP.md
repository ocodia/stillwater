# Stillwater roadmap

**Current prototype is v0.7.5, Beneath the Surface, with bottom fishing for resident Arctic char from the anchored dinghy.**

This page tracks what is playable and what is next. The [original design and detailed milestone checklist](docs/GAME-DESIGN.md#14-development-roadmap) describe the target for each release, not the current completion status. See the [Codex handoff](CODEX-HANDOFF.md) and [README smoke checks](README.md#checks-before-and-after-a-change) for the current build.

| Milestone | Status and goal |
| --- | --- |
| **v0.1 · The Loch** | Playable scene prototype: procedural loch, moving water, scenery, overview and performance readout. |
| **v0.2 · The Fisherman** | Playable first slice: walk from the jetty around the bothy with a follow camera. The [Style A fisherman](art/blender/README.md#fisherman-and-dinghy) uses an articulated Blender model. |
| **v0.3 · The First Cast** | Playable: aim, charge a cast and retrieve the float from the bothy bank spot. |
| **v0.4 · The First Catch** | The bothy-bank catch-and-release loop is playable. A brown trout finds settled bait and can be hooked, fought, landed and returned to the loch. Landed fish show a catch summary and remain in the local catch log after release. Physical touchscreen playtesting is pending. |
| **v0.5 · On the Water** | Playable: row, steer, anchor, fish from the dinghy, land and release trout, and return to the jetty. Boat catches record their loch coordinates. The wooden dinghy has a Blender hull and moving oars. The motorised skiff and physical touchscreen testing remain pending. |
| **v0.6 · A Living World** | The day/night cycle, gradual weather, opt-in sound and visible wildlife are playable. The clock has speed and pause controls, and ambience has its own volume. The combined regression and desktop and tablet simulator profiles are complete. |
| **v0.7 · Beneath the Surface** | In progress. Scout resident fish from shore or the dinghy. The float rig supports trout and perch catch-and-release, and the anchored dinghy can lower a bottom rig for char. Fish debug follows a selected fish underwater. [Blender models](art/blender/README.md#fish) show all three species from first sight through release. |
| **v0.8 · Discovery** | Planned: interactive map, journal, discoveries and equipment progression. |
| **v0.9 · Polish** | Planned: performance, accessibility, touch, offline support and device testing. |
| **v1.0 · Stillwater** | Target: one complete loch with a living ecosystem, three boats, twelve fish species and persistent progression. |

The first [Blender environment pass](art/blender/README.md) covers the bothy, jetty and nearby bank. The [wider loch](docs/LOCH-ENVIRONMENT-PLAN.md) now has reflected scenery, depth-coloured shallows, upland ridges, five rocky headlands, mixed woodland, local soft shadows and dusk lighting.

## Next in v0.7

Calibrate the resident populations across seeds and conditions, and profile both views on desktop and tablet. Population snapshots and physical touchscreen playtesting remain planned. [v0.7 implementation plan](docs/V0.7-PLAN.md) · [v0.6.6 verification report](docs/V0.6.6-VERIFICATION.md)

After a milestone changes, update this page and `CODEX-HANDOFF.md` in the same change. Keep the original design checklist as the historical plan.
