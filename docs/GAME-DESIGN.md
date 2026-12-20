> Original [Stillwater design conversation](https://chatgpt.com/c/6b26eb16-fdcc-83ed-ba4c-f452c79690e0). This is the concept and roadmap, not a list of features already shipped.

# Stillwater
## Game development plan

**A peaceful, immersive, open-world fishing game set amongst the lochs of Scotland.**

Stillwater should feel like somewhere you can escape to. Fishing gives you a reason to explore the world, but spending time in it should be enjoyable in itself.

I'd build it as a browser-based 3D game, playable on desktop, mobile and tablet, with the potential to package it as a standalone application later.

---

## 1. Game design

### Core principles

- **Relaxing.** No time pressure, compulsory objectives or punishment for inactivity.
- **Immersive.** Weather, wildlife, water, sound and lighting create a living environment.
- **Accessible.** Simple controls with depth for experienced players.
- **Believable.** Fish behaviour, equipment and environmental conditions interact meaningfully.
- **Explorable.** Players can walk, sail and fish wherever they choose.
- **Beautiful.** Consistent minimalist artwork, natural colours and atmospheric lighting.

### Core gameplay loop

```text
         Explore the loch
                ↓
       Find a fishing spot
                ↓
      Choose tackle and bait
                ↓
          Cast your line
                ↓
       Observe and wait
                ↓
         Hook and reel
                ↓
       Record your catch
                ↓
     Discover something new
                ↺
```

The player should always be free to abandon this loop and simply explore.

---

## 2. Technical architecture

I'd use a lightweight, modular JavaScript architecture, consistent with your preference for ES modules and minimal build tooling.

| Component | Technology |
|---|---|
| Language | JavaScript ES modules |
| 3D engine | Three.js |
| Rendering | WebGL 2 initially |
| Future rendering | WebGPU |
| Physics | Rapier 3D |
| Asset creation | Blender + Python |
| Asset format | GLB/glTF |
| Terrain generation | Seeded procedural noise |
| Water | Custom shaders |
| Audio | Web Audio API |
| Interface | HTML and CSS |
| Local saves | IndexedDB |
| Offline support | PWA |
| Hosting | GitHub Pages |
| Version control | GitHub |
| Optional future backend | ASP.NET Core |

### System architecture

```text
                    Stillwater
                        │
          ┌─────────────┼─────────────┐
          │             │             │
        Engine        World        Gameplay
          │             │             │
       Renderer      Terrain       Player
       Camera        Water         Fishing
       Physics       Weather       Boats
       Input         Vegetation    Inventory
       Audio         Wildlife      Progression
       Assets        Time          Journal
          │             │             │
          └─────────────┼─────────────┘
                        │
                   Save system
```

Each system should be independently configurable and testable.

The simulation should also be separated from rendering, allowing us to change the graphics implementation without rewriting the fishing mechanics.

---

## 3. The world

### The first loch

I'd start with one fictional Scottish freshwater loch, approximately 2 km long, surrounded by explorable countryside.

| Area | Characteristics |
|---|---|
| The Bothy | Starting location, equipment and storage |
| The Jetty | Boat access and easy fishing |
| The Shallows | Reeds, lily pads and small fish |
| The Narrows | Rocky banks and deeper channels |
| The Island | Secluded fishing spots |
| The Inlet | Flowing freshwater and trout |
| The Pines | Sheltered woodland shoreline |
| The Deep | Open water and larger fish |
| The Boathouse | Boat storage and equipment |
| The Falls | Waterfall, rocks and turbulent water |

### World generation

Use a combination of authored geography and procedural generation.

The overall shape of the loch, islands, paths and landmarks should be deliberately designed. Natural details can be generated automatically.

**Authored**

- Loch outline
- Islands
- Buildings
- Paths and roads
- Rivers and waterfalls
- Important fishing locations

**Procedural**

- Terrain variation
- Lakebed contours
- Tree distribution
- Grass and vegetation
- Rocks and pebbles
- Fish populations
- Weather
- Wildlife activity

A fixed seed ensures that the same world is recreated consistently.

The terrain must extend beneath the water. The lakebed will be important for fish habitats, lure movement, anchoring and depth measurement.

---

## 4. Asset production

We already have our six concept reference sheets covering 50 models.

### Asset pipeline

```text
Concept reference
       ↓
Blender modelling
       ↓
Materials and colours
       ↓
Rigging and animation
       ↓
Geometry optimisation
       ↓
GLB export
       ↓
Three.js asset viewer
       ↓
Game integration
```

I'd create a dedicated asset viewer alongside the game so we can inspect every model, rotate it, test animations and review its performance.

### Production inventory

| Collection | Assets | Priority |
|---|---:|---|
| Fisherman | 1 | Essential |
| Boats | 3 | Essential |
| Fishing equipment | 6 | Essential |
| Fish | 12 | Essential |
| Trees | 6 | High |
| Shoreline vegetation | 8 | High |
| Rocks | 6 | High |
| Buildings and structures | 8 | High |
| **Total** | **50** | |

We should produce the essential models incrementally as the game systems become available to test them.

### Additional assets for later

- Sheep
- Highland cattle
- Deer
- Rabbits
- Ducks
- Swans
- Herons
- Kingfishers
- Otters
- Dragonflies
- Butterflies
- Campfires
- Benches
- Tents
- Bridges
- Signposts

### Visual palette

| Colour | Hex | Application |
|---|---|---|
| Deep teal | `#286D72` | Deep water |
| Sea glass | `#78B9B3` | Shallow water |
| Meadow | `#849862` | Grass |
| Pine | `#3E6653` | Woodland |
| Granite | `#B2ADA1` | Stone |
| Timber | `#BBA17A` | Wood |
| Heather | `#92758F` | Flowers |
| Mustard | `#E7B842` | Fisherman's raincoat |

---

## 5. Character system

The yellow-coated fisherman is the visual identity of Stillwater.

### Movement

- Walk
- Jog
- Crouch
- Sit
- Navigate slopes
- Enter and exit boats
- Interact with equipment
- Fish from the bank or boat

### Animation library

| Movement | Fishing | Boating |
|---|---|---|
| Idle | Prepare rod | Enter boat |
| Walk | Backswing | Sit |
| Jog | Cast | Row |
| Turn | Wait | Steer |
| Crouch | Strike | Start motor |
| Sit | Reel | Stop motor |
| Stand | Fight fish | Drop anchor |
| Look around | Land fish | Exit boat |
| Stretch | Release fish | |

Use a skeletal rig with animation blending and inverse kinematics for positioning hands on rods, oars and steering controls.

### Camera

Three principal camera modes:

- **Exploration** – third-person following the fisherman.
- **Fishing** – closer over-the-shoulder view with an unobstructed view of the water.
- **Boating** – elevated following camera with free rotation.

An optional first-person and cinematic camera can follow later.

---

## 6. Water simulation

This is where I'd invest a disproportionate amount of development effort. Water will occupy much of the screen throughout the game.

We can draw on what we learned building Sloshbox and Ridgefire, particularly around GPU processing and interactive water effects.

For Stillwater, I'd use a surface simulation combined with local disturbances, avoiding the expense of simulating the entire volume of the loch.

### Water rendering layers

| Layer | Implementation |
|---|---|
| Water colour | Depth-dependent colour shader |
| Surface movement | Multiple wave functions |
| Fine ripples | Animated normal maps |
| Reflections | Sky and selective scene reflections |
| Refraction | Distorted underwater scene |
| Shoreline | Depth-based fading and foam |
| Rain | GPU-generated ripple effects |
| Boat wakes | Local displacement and foam |
| Fish activity | Expanding ripple rings |
| Casting | Impact splash and disturbance |
| Underwater visibility | Depth and turbidity |

### Wave behaviour

Wind direction, strength and exposure should affect the surface.

A sheltered inlet might remain almost perfectly still while the centre of the loch develops visible waves.

Boats should respond to the same wave heights used by the renderer so that they appear to float naturally.

---

## 7. Fishing mechanics

Fishing should be simple to learn, with increasingly sophisticated choices available to the player.

### Casting

1. Select a rod, tackle and bait.
2. Aim using the camera.
3. Hold to build casting power.
4. Release to cast.
5. Watch the line travel and land.
6. Adjust the line or begin retrieving.

Casting distance will depend on:

- Rod characteristics
- Tackle weight
- Casting power
- Release angle
- Wind
- Line resistance

### Fishing line

Simulate the line using connected segments with distance constraints.

This will allow:

- Natural sagging
- Wind displacement
- Slack
- Tension
- Snagging
- Underwater drag
- Visible movement during a bite
- Line breakage

### Rod physics

The rod should bend progressively under tension, using a segmented skeleton or procedural deformation.

### Fish capture

```text
Fish detects bait
        ↓
Fish investigates
        ↓
Fish takes bait
        ↓
Player strikes
        ↓
Fish attempts escape
        ↓
Player manages tension
        ↓
Fish becomes tired
        ↓
Player lands fish
```

The player balances reel speed, rod angle and drag against the fish's strength.

Too much tension risks breaking the line. Too little allows the fish to escape.

### Fishing methods

| Method | Release |
|---|---|
| Float fishing | Initial |
| Spinning | Initial |
| Bottom fishing | Initial |
| Fly fishing | Later |
| Trolling | Later |
| Lure fishing with advanced retrieval | Later |

---

## 8. Fish simulation

I'd like fish to genuinely inhabit the loch.

They should have locations, preferred habitats, feeding behaviour and individual characteristics before the player casts.

### Initial species

| Species | Preferred gameplay habitat |
|---|---|
| Brown trout | Rocky shores and inlets |
| Rainbow trout | Open water |
| Atlantic salmon | River channels |
| Arctic char | Deep, cold water |
| Northern pike | Weed beds |
| European perch | Structures and submerged rocks |
| Roach | Sheltered shallows |
| Rudd | Surface vegetation |
| Common bream | Deeper muddy areas |
| Tench | Dense vegetation |
| Common carp | Sheltered bays |
| European eel | Lakebed and cover |

These are proposed gameplay habitats. We'll refine the ecology when designing the loch, including which species should coexist there.

### Individual fish properties

```javascript
{
  species: "brown-trout",
  length: 42,
  weight: 0.86,
  hunger: 0.72,
  stamina: 0.94,
  awareness: 0.35,
  confidence: 0.61,
  preferredDepth: 2.5,
  behaviour: "foraging"
}
```

### Fish behaviour

- Resting
- Patrolling
- Schooling
- Feeding
- Hunting
- Investigating bait
- Avoiding danger
- Fleeing
- Fighting a hook
- Recovering

### Simulation performance

We don't need to simulate every fish at full resolution.

| Distance from player | Simulation |
|---|---|
| Under 30 metres | Detailed individual behaviour |
| 30–150 metres | Simplified movement and feeding |
| Beyond 150 metres | Population-level simulation |

The game can maintain thousands of fish statistically while rendering and simulating a much smaller number individually.

---

## 9. Boats

The three boats from our reference sheets give us a natural progression.

| Boat | Characteristics |
|---|---|
| Rowing dinghy | Quiet, slow, manoeuvrable |
| Fishing skiff | Outboard motor, versatile |
| Cabin fishing boat | Comfortable, larger, more equipment |

### Boat physics

- Buoyancy at multiple contact points
- Weight distribution
- Pitch and roll
- Wave interaction
- Acceleration and momentum
- Water resistance
- Wind drift
- Steering
- Grounding
- Collision detection
- Anchoring
- Wake generation

The fisherman should be able to stop the boat anywhere, switch off the engine, cast a line and drift.

The noise generated by the motor should temporarily disturb nearby fish.

---

## 10. Weather and atmosphere

Weather should be a gameplay system as well as a visual one.

### Weather conditions

- Clear skies
- Light cloud
- Overcast
- Morning mist
- Fog
- Drizzle
- Rain
- Heavy rain
- Strong winds
- Thunderstorms

Weather conditions should transition gradually.

### Environmental interactions

```text
              Weather
                 │
     ┌───────────┼───────────┐
     ↓           ↓           ↓
    Wind       Rain        Light
     │           │           │
   Waves      Ripples     Visibility
   Drift      Wetness     Temperature
   Casting    Turbidity   Fish activity
```

### Time of day

A continuous day and night cycle with configurable time progression.

| Time | Atmosphere |
|---|---|
| Dawn | Low mist, birdsong, still water |
| Morning | Warm light and active wildlife |
| Midday | Bright colours and clear visibility |
| Afternoon | Variable winds and passing clouds |
| Evening | Golden reflections and rising fish |
| Dusk | Long shadows and cooling air |
| Night | Moonlight, stars and nocturnal wildlife |

Eventually, I'd introduce seasonal changes, with autumn foliage, winter snow and spring growth.

---

## 11. Sound design

Sound will be fundamental to making Stillwater feel alive.

### Ambient soundscape

- Wind through pine trees
- Water lapping against the shore
- Distant birds
- Running streams
- Rain on water
- Rain on the fisherman's coat
- Occasional fish breaking the surface
- Insects
- Distant thunder

### Interactive sounds

- Footsteps on different surfaces
- Fishing reel clicking
- Line tension
- Casting
- Float splashes
- Fish struggling
- Oars entering water
- Wooden boat creaking
- Outboard motor

Use positional audio so sounds originate from their actual locations in the world.

I'd make music sparse and optional, leaving long periods where the natural environment provides the entire soundtrack.

---

## 12. User interface

The interface should disappear as much as possible during normal play.

### Main screens

- Main menu
- World map
- Equipment bag
- Tackle selection
- Fishing journal
- Catch details
- Boat selection
- Settings

### In-game interface

Only display information when it becomes relevant.

- Small interaction prompts
- Casting power while casting
- Line tension while fighting a fish
- Depth when using appropriate equipment
- Optional time and weather
- Contextual action buttons

### Controls

| Action | Desktop | Controller | Mobile |
|---|---|---|---|
| Move | WASD | Left stick | Virtual stick |
| Look | Mouse | Right stick | Drag |
| Interact | E | A | Tap |
| Cast | Left click | RT | Hold and release |
| Reel | Hold click | RT | Hold |
| Lift rod | Mouse movement | Right stick | Drag |
| Equipment | Tab | Y | Bag icon |
| Map | M | Menu | Map icon |

Input should be abstracted from the beginning so that touch, keyboard and controller support share the same gameplay code.

---

## 13. Progression and persistence

I'd avoid introducing a complicated economy initially.

The primary reward should be discovery.

### Fishing journal

Every catch records:

- Species
- Weight
- Length
- Location
- Date and time
- Weather
- Bait
- Equipment
- Personal best
- Optional photograph

### Achievements and discovery

- Catch every species
- Discover every location
- Catch a fish at sunrise
- Catch a fish during a storm
- Find the deepest part of the loch
- Catch a record-breaking pike
- Explore every island

### Save system

Persist locally using IndexedDB, with a versioned save format.

Save player position, world time, weather, inventory, boats, discoveries, fish populations and journal entries.

Include manual save export and import so players can transfer progress between devices before we introduce cloud synchronisation.

---

# 14. Development roadmap

I'd develop Stillwater through a series of playable releases. Each release should be enjoyable to test independently.

## v0.1 · The Loch

**Objective:** Establish the visual identity and prove the rendering technology.

- [ ] Initialise repository and project structure
- [ ] Configure Three.js and ES modules
- [ ] Create terrain and lakebed
- [ ] Implement water shader
- [ ] Implement sky and sunlight
- [ ] Add atmospheric fog
- [ ] Add trees, rocks and vegetation
- [ ] Implement free-roaming camera
- [ ] Add performance monitoring
- [ ] Deploy to GitHub Pages
- [ ] Test on iPhone, iPad and desktop

**Milestone:** We can explore a beautiful, convincing Scottish loch.

## v0.2 · The Fisherman

**Objective:** Place the player into the world.

- [ ] Create fisherman GLB model
- [ ] Rig and animate character
- [ ] Implement movement
- [ ] Add collision detection
- [ ] Implement third-person camera
- [ ] Add terrain following
- [ ] Add footsteps
- [ ] Add touch and controller support
- [ ] Create the bothy and jetty

**Milestone:** We can walk around the shoreline.

## v0.3 · The First Cast

**Objective:** Establish the fundamental fishing experience.

- [ ] Model fishing rod and reel
- [ ] Implement casting animation
- [ ] Implement trajectory physics
- [ ] Simulate fishing line
- [ ] Add float and bait
- [ ] Implement water impact effects
- [ ] Implement reeling
- [ ] Add fishing camera
- [ ] Implement rod bending

**Milestone:** Casting and retrieving a line feels satisfying even without fish.

## v0.4 · The First Catch

**Objective:** Complete the core gameplay loop.

- [ ] Create brown trout model
- [ ] Implement swimming animation
- [ ] Implement fish movement
- [ ] Implement bait detection
- [ ] Add biting and hooking
- [ ] Implement fish fighting
- [ ] Add tension and stamina
- [ ] Implement landing and release
- [ ] Create catch summary
- [ ] Save catches locally

**Milestone:** Stillwater becomes a playable fishing game.

## v0.5 · On the Water

**Objective:** Open up the loch for exploration.

- [ ] Create rowing dinghy
- [ ] Implement buoyancy
- [ ] Implement rowing
- [ ] Add wake effects
- [ ] Implement anchoring
- [ ] Add boat entry and exit
- [ ] Enable fishing from boats
- [ ] Add fishing skiff and motor

**Milestone:** Players can travel across the loch and fish from the water.

## v0.6 · A Living World

**Objective:** Make the environment feel alive.

- [ ] Implement time progression
- [ ] Add sunrise and sunset
- [ ] Implement dynamic weather
- [ ] Add wind and wave interaction
- [ ] Add rainfall
- [ ] Implement mist and fog
- [ ] Add environmental audio
- [ ] Add birds and insects
- [ ] Add fish surface activity

## v0.7 · Beneath the Surface

**Objective:** Introduce fishing depth and variety.

- [ ] Complete fish species collection
- [ ] Implement habitats
- [ ] Add schooling behaviour
- [ ] Add predator behaviour
- [ ] Introduce equipment selection
- [ ] Add bait preferences
- [ ] Add alternative fishing techniques
- [ ] Connect fish activity to weather and time
- [ ] Implement population simulation

## v0.8 · Discovery

**Objective:** Give players reasons to return.

- [ ] Create interactive map
- [ ] Complete fishing journal
- [ ] Add personal records
- [ ] Implement discoveries
- [ ] Add equipment progression
- [ ] Complete buildings and landmarks
- [ ] Add cabin boat
- [ ] Add photography mode
- [ ] Complete save system

## v0.9 · Polish

**Objective:** Prepare for public release.

- [ ] Optimise rendering and memory
- [ ] Complete graphics quality settings
- [ ] Improve animations
- [ ] Improve accessibility
- [ ] Optimise touch controls
- [ ] Add offline support
- [ ] Complete audio mixing
- [ ] Test across devices
- [ ] Fix gameplay and physics issues

## v1.0 · Stillwater

One complete loch, a living ecosystem, three boats, twelve fish species, multiple fishing techniques, dynamic weather and persistent player progression.

---

## 15. Project structure

```text
Stillwater/
├── index.html
├── manifest.webmanifest
├── service-worker.js
│
├── assets/
│   ├── characters/
│   ├── boats/
│   ├── equipment/
│   ├── fish/
│   ├── vegetation/
│   ├── structures/
│   ├── rocks/
│   ├── textures/
│   └── audio/
│
├── src/
│   ├── main.js
│   ├── engine/
│   │   ├── Renderer.js
│   │   ├── GameLoop.js
│   │   ├── Physics.js
│   │   ├── AssetManager.js
│   │   └── InputManager.js
│   ├── world/
│   │   ├── World.js
│   │   ├── Terrain.js
│   │   ├── Lakebed.js
│   │   ├── Vegetation.js
│   │   └── WorldGenerator.js
│   ├── water/
│   │   ├── Water.js
│   │   ├── Waves.js
│   │   ├── Ripples.js
│   │   └── Buoyancy.js
│   ├── environment/
│   │   ├── Sky.js
│   │   ├── Weather.js
│   │   ├── Wind.js
│   │   └── Time.js
│   ├── player/
│   ├── fishing/
│   ├── fish/
│   ├── boats/
│   ├── wildlife/
│   ├── audio/
│   ├── shaders/
│   ├── persistence/
│   └── ui/
│
├── data/
│   ├── species.json
│   ├── equipment.json
│   ├── locations.json
│   └── world.json
│
├── tools/
│   ├── asset-viewer/
│   ├── world-editor/
│   └── blender/
│
├── reference/
│   ├── artwork/
│   └── palette.json
│
└── docs/
    ├── GAME-DESIGN.md
    ├── ARCHITECTURE.md
    ├── ASSETS.md
    └── ROADMAP.md
```

---

## 16. Performance targets

Given our experience with Ridgefire running slowly on the iPad, I'd make mobile performance a design constraint from day one.

| Target | Mobile | Desktop |
|---|---:|---:|
| Frame rate | 30–60 fps | 60 fps |
| Visible triangles | 250k | 1m |
| Draw calls | Under 120 | Under 300 |
| Initial download | Under 15 MB | Under 30 MB |
| Active detailed fish | 20 | 60 |
| Shadow resolution | 1024 | 2048 |

These are initial engineering budgets, subject to profiling.

Optimisation techniques:

- Instanced vegetation and rocks
- Level-of-detail models
- Terrain chunking
- Frustum culling
- GPU-driven vegetation movement
- Adaptive render resolution
- Shared materials
- Compressed assets
- Reduced distant simulation frequency
- Object pooling
- Fixed-timestep physics

---

## 17. Future possibilities

Once the single-player experience is complete:

- Additional Scottish lochs
- River fishing
- Sea fishing
- Seasonal changes
- Camping and overnight expeditions
- Wildlife photography
- Fish finders and sonar
- Boat customisation
- Online cooperative fishing
- Shared fishing trips
- Cloud saves
- Community fishing records
- User-created lochs

I'd keep multiplayer outside the initial scope, while keeping simulation and rendering separate to make it easier to introduce later.

---

## 18. Where I'd start

**The first development session should be entirely focused on the loch.**

No complicated fishing mechanics, inventory or progression yet.

I want us to be able to open Stillwater in a browser and see:

- A gently moving expanse of teal water.
- A Scottish hillside disappearing into atmospheric mist.
- Scots pine and birch trees along the shoreline.
- Heather and reeds moving in the breeze.
- A small stone bothy beside a wooden jetty.
- A rowing boat gently rocking on the water.
- Our yellow-coated fisherman standing at the end of the jetty.

That becomes our visual benchmark for everything that follows.

If we can make that scene somewhere you'd happily sit for ten minutes doing absolutely nothing, we'll have established the most important part of Stillwater.
