# Stillwater concept notes

Source: [Fishing Game Artwork](https://chatgpt.com/c/6b26eb16-fdcc-83ed-ba4c-f452c79690e0). These are design references, not current gameplay. Paul selected fisherman **A**.

## Stillwater: character concepts

I've opted for six distinct character styles, exploring different proportions, silhouettes and levels of geometric detail rather than just changing the fisherman's clothes.

| Style | Characteristics | Modelling complexity |
|--------|--------|--------|
| **A** | Clean, minimalist, elongated | Low |
| **B** | Chunky, charming, handcrafted | Medium |
| **C** | Angular, geometric, low-poly | Low |
| **D** | Cute, exaggerated proportions | Medium |
| **E** | Warm, storybook illustration | High |
| **F** | Bold, graphic, retro-inspired | Low |

My preference is **A or B**\. A lends itself beautifully to simple, expressive animations, whilst B has more personality and suits the Scottish loch setting.

Which direction do you prefer?

---

Good choice. **A feels like the strongest artistic direction for Stillwater.** Understated, slightly quirky and recognisable even when viewed from a distance.

I'd carry that minimalist design language throughout the game\:

- Smooth, simplified geometry.
- Solid, matte colours with minimal textures.
- Small dot eyes and expressive body language.
- Exaggerated casting and reeling animations.
- Soft shadows and natural lighting.
- Equally minimalist boats, buildings and wildlife.

The yellow raincoat could become the character's signature, with unlockable hats, jackets and wellies for customisation.

It's also a very achievable style for programmatic modelling in Blender.

---

# Stillwater – gameplay concept

The whole game would now adopt the minimalist style of fisherman A: simple rounded geometry, clean blocks of colour, soft lighting and relatively uncluttered landscapes.

The interface would stay out of the way wherever possible, allowing the environment and character animations to communicate what's happening.

## Main gameplay views

- **Exploration\:** A zoomed-out camera follows the boat, with live sonar revealing the shape of the lakebed and nearby fish.
- **Casting\:** The camera moves closer as you choose where to cast.
- **Fish fight\:** An underwater cutaway reveals the hooked fish, with tension and stamina indicators.
- **Catalogue\:** Discovered species are illustrated, whilst undiscovered ones remain silhouetted.

## The world beyond fishing

I'd also make returning to the pier, shopping for equipment, exploring the chart and fishing in different weather conditions feel like natural parts of the same world.

## Visual design principles

- **Camera\:** Smooth transitions between exploration, casting and underwater views.
- **Interface\:** Warm cream panels, muted green accents, simple icons.
- **Environment\:** Smooth, simplified terrain with procedural vegetation.
- **Water\:** More visually sophisticated than the surrounding geometry, with reflections, ripples and wakes.
- **Atmosphere\:** Changing weather, mist, sunsets and a continuous day/night cycle.

These eight images are concept mock-ups rather than screenshots from a running engine. However, I've deliberately simplified the art direction to something we could realistically implement using Three.js, Blender and GPU shaders.

I particularly like the contrast between the minimalist landscape and the more expressive water. I'd make that a defining visual characteristic of Stillwater.

---

I'd make the underwater cutaway adapt to the depth you're fishing at. Shallow bays would show reeds, vegetation and fish in considerable detail, whilst deeper waters would require the camera to zoom out to reveal the lakebed.

## Four different fishing habitats

| Location | Depth | Target species | Technique |
|--------|--------|--------|--------|
| Reedbank | 2.4 m | Perch, roach | Float fishing |
| Castle Island | 8.6 m | Pike | Lure fishing |
| Deep Water | 24 m | Arctic char | Deep bait fishing |
| Willow Bay | 5.2 m | Tench | Bottom fishing |

## How the underwater view should work

- **Adjustable zoom\:** Follow the bait or zoom out to survey the water column.
- **Depth control\:** Raise or lower the bait to target fish at specific depths.
- **Natural fish behaviour\:** Fish investigate bait, lose interest, chase prey and hide amongst vegetation.
- **Water visibility\:** Deeper or murkier water reduces how far you can see.
- **Obstacles\:** Fishing lines can snag on submerged branches, rocks and weeds.
- **Dynamic camera\:** Automatically follow a hooked fish as it dives or swims away.

I'd make this a genuine cross-section of the 3D game world, rather than a separate 2D fishing minigame. The fish, terrain and underwater objects would occupy real positions in the loch.

The cutaway could become **Stillwater's signature feature**\. Watching the underwater ecosystem might be almost as enjoyable as catching the fish themselves.

---

## Stillwater · Asset reference collection

I've created six coordinated concept art sheets covering all **50 planned 3D assets**\.

| Asset collection | Models |
|--------|--------|
| Fisherman, including turnaround and animation poses | 1 |
| Boats | 3 |
| Fishing equipment | 6 |
| Freshwater fish species | 12 |
| Trees | 6 |
| Bushes and aquatic plants | 8 |
| Rocks and boulders | 6 |
| Buildings and structures | 8 |
| **Total** | **50** |

The sheets follow our agreed art direction: smooth, simplified geometry, matte materials, muted natural colours and the signature yellow raincoat.

I've selected the individual species, boat types and architectural designs where we hadn't previously specified them. These are provisional designs rather than final production models.

The collection can now serve as our visual reference for creating the Blender models and exporting them as GLB assets for Stillwater.
