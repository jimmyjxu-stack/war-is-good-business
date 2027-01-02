# Public model pack: sources and rights

`modern/pack.bin` holds 15 models. `modern/pack-build.mjs` writes the file, and `modern/borrowed.js` reads it. No model in it comes from the private pack (`borrowed.bin`).

To build it again, run `npm run pack`. The script draws five models itself. The other ten start from the files in `modern/pack-src`: eight studio models and four CC0 parts. It checks the SHA-256 of each file first, and the same files write the same bytes.

## Models

| Key | Source | Rights |
| --- | --- | --- |
| `barracks` | Drawn by code in `pack-build.mjs` | Studio original |
| `hive` | Drawn by code in `pack-build.mjs` | Studio original |
| `bay` | Drawn by code in `pack-build.mjs` | Studio original |
| `floodlight` | Drawn by code in `pack-build.mjs` | Studio original |
| `fuel-truck` | Drawn by code in `pack-build.mjs` | Studio original |
| `pine-a` | `pack-src/pine-a.glb`. Least visible triangles removed | Studio original |
| `pine-b` | `pack-src/pine-b.glb`. Least visible triangles removed | Studio original |
| `pine-c` | `pack-src/pine-c.glb`. Least visible triangles removed | Studio original |
| `rock-snow` | `pack-src/rock.glb`. Format only | Studio original |
| `sandbags` | `pack-src/sandbags.glb`. New color, contact shade | Studio original |
| `wire` | `pack-src/wire.glb`. New color | Studio original |
| `container` | `pack-src/container.glb`. Team paint on the sides, a blank label, contact shade | Studio original |
| `generator` | `pack-src/generator.glb`, and the Kenney drum below. New color, team stripe, skid, cable reel and fuel drum added, hidden triangles removed | Studio original and CC0 |
| `crates` | KayKit crate and pallet and the Kenney drum below. New color, stacked on the pallet, with steel straps and an ammunition case drawn by code. Hidden triangles removed | CC0, with parts drawn by code |
| `watertower` | KayKit water tower below. Only the tank is used. New color, steel stand, pipe, rail, ladder and team band drawn by code | CC0, with parts drawn by code |

The eight studio files in `modern/pack-src` come from Xu Design Studio's own asset library and were drawn for its games, with no outside model, texture or badge. The owner approved publishing them here on 2027-01-02. The copies hold shapes and colors only.

Studio originals are not CC0. This file does not license them for other uses.

The pack holds baked geometry and vertex colors. It holds no textures, no source code and no part names.

## CC0 sources

All of these files are under [CC0 1.0 Universal](licenses/CC0-1.0.txt). Credit is not required.

| Pack | Author | Revision | Parts in `modern/pack-src` | Publisher's text |
| --- | --- | --- | --- | --- |
| [KayKit Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) | Kay Lousberg | `84fa4e91af6a88989be7c99e0891cede11f2ca38` | `crate_A_big` as `crate.glb`, `pallet` as `pallet.glb` | [Text](licenses/kaykit-medieval-hexagon.txt) |
| [KayKit City Builder Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | `63976910ca04d16f0fc531b9c614244be8128713` | `watertower` as `tank.glb` | [Text](licenses/kaykit-city-builder-bits.txt) |
| [Kenney Survival Kit](https://kenney-assets.itch.io/survival-kit) | Kenney | `3694c6879e487c108f55677be7dd2ca75b07cc3b` of the [mirror](https://github.com/shorepine/kenney) it came from | `barrel` as `drum.glb` | [Source record](licenses/kenney-survival-kit.txt) |
