# Public model pack: sources and rights

`modern/pack.bin` holds 15 models. `modern/pack-build.mjs` writes the file, and `modern/borrowed.js` reads it. No model in it comes from the private pack (`borrowed.bin`).

To build it again, run `npm run pack`. The script draws most models and reads four CC0 parts from `modern/pack-src`. It checks the SHA-256 of each part first, and the same parts write the same bytes.

## Models

| Key | Source | Rights |
| --- | --- | --- |
| `barracks` | Drawn by code in `pack-build.mjs` | Studio original |
| `hive` | Drawn by code in `pack-build.mjs` | Studio original |
| `bay` | Drawn by code in `pack-build.mjs` | Studio original |
| `floodlight` | Drawn by code in `pack-build.mjs` | Studio original |
| `fuel-truck` | Drawn by code in `pack-build.mjs` | Studio original |
| `pine-a` | Drawn by code in `pack-build.mjs` | Studio original |
| `pine-b` | Drawn by code in `pack-build.mjs` | Studio original |
| `pine-c` | Drawn by code in `pack-build.mjs` | Studio original |
| `rock-snow` | Drawn by code in `pack-build.mjs` | Studio original |
| `sandbags` | Drawn by code in `pack-build.mjs` | Studio original |
| `wire` | Drawn by code in `pack-build.mjs` | Studio original |
| `container` | Drawn by code in `pack-build.mjs` | Studio original |
| `generator` | Drawn by code, with the Kenney drum below in a new color | Studio original and CC0 |
| `crates` | KayKit crate and pallet and the Kenney drum below. New color, stacked on the pallet, with steel straps and an ammunition case drawn by code. Hidden triangles removed | CC0, with parts drawn by code |
| `watertower` | KayKit water tower below. Only the tank is used. New color, steel stand, pipe, rail, ladder and team band drawn by code | CC0, with parts drawn by code |

Studio originals are not CC0. This file does not license them for other uses.

The pack holds baked geometry and vertex colors. It holds no textures, no source code and no part names.

## CC0 sources

All of these files are under [CC0 1.0 Universal](licenses/CC0-1.0.txt). Credit is not required.

| Pack | Author | Revision | Parts in `modern/pack-src` | Publisher's text |
| --- | --- | --- | --- | --- |
| [KayKit Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) | Kay Lousberg | `84fa4e91af6a88989be7c99e0891cede11f2ca38` | `crate_A_big` as `crate.glb`, `pallet` as `pallet.glb` | [Text](licenses/kaykit-medieval-hexagon.txt) |
| [KayKit City Builder Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | `63976910ca04d16f0fc531b9c614244be8128713` | `watertower` as `tank.glb` | [Text](licenses/kaykit-city-builder-bits.txt) |
| [Kenney Survival Kit](https://kenney-assets.itch.io/survival-kit) | Kenney | `3694c6879e487c108f55677be7dd2ca75b07cc3b` of the [mirror](https://github.com/shorepine/kenney) it came from | `barrel` as `drum.glb` | [Source record](licenses/kenney-survival-kit.txt) |
