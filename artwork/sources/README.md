# Sample model provenance

- hub_key4.stl comes from [ellemenno's pinwheel-system](https://github.com/ellemenno/pinwheel-system/blob/main/hub_key4.stl), MIT, copyright 2023 ellemenno. License in LICENSE. The pinwheel uses the hub with a new folded four-vane mesh, plated fastener, backplate, jump rings and split ring.
- kenney-star.glb comes from [Kenney Platformer Kit](https://kenney.nl/assets/platformer-kit), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), 3d/platformer/star.glb. The geometry is rescaled and rematerialised with a new split ring assembly.
- These are design examples. The owner will supply final imagery and models.

Run `blender -b -P artwork/keychains.py && node artwork/posters.mjs` from the repo root on Linux to reproduce the GLB and WebP files. The keychain script uses Blender 4.3. For a direct replacement, use the paths and Filament material name in lib/product-models.ts. Do not upload proprietary production CAD as a public asset.

## Studio collection

The canoe charm, heart frame, elephant pair, brush case, cat hook and raised tray are original Blender studies based on the catalogue descriptions and previous sketches. They illustrate possible forms and finishes. They have no manufacturing dimensions or printability guarantees. Rebuild using Blender 4.3 from the repository root with `blender -b --python-exit-code 1 -P artwork/collection.py`. The optional ONLY environment variable takes comma-separated product IDs. Both formats go to public/models. The viewer tints Filament independently of Champagne and Onyx. Tune the optional camera elevation in lib/product-models.ts for shallow or upright pieces.
