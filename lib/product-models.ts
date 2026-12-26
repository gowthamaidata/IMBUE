// Replace each file pair with a self-contained GLB (+Y up, +Z facing the user)
// and its WebP preview. Only the named print material is tinted, never hardware.
export type ProductModelAsset = {
  file: string
  poster: string
  material: string
  elevation?: number
}
export const productModels = new Map<string, ProductModelAsset>([
  [
    'pinwheel-keychain',
    {
      file: '/models/pinwheel-keychain.glb',
      poster: '/models/pinwheel-keychain.webp',
      material: 'Filament',
    },
  ],
  [
    'star-keychain',
    { file: '/models/star-keychain.glb', poster: '/models/star-keychain.webp', material: 'Filament' },
  ],
  [
    'canoe-keychain',
    {
      file: '/models/canoe-keychain.glb',
      poster: '/models/canoe-keychain.webp',
      elevation: 6,
      material: 'Filament',
    },
  ],
  [
    'the-heartkeeper',
    {
      file: '/models/the-heartkeeper.glb',
      poster: '/models/the-heartkeeper.webp',
      elevation: 6,
      material: 'Filament',
    },
  ],
  [
    'charming-elephant-pair',
    {
      file: '/models/charming-elephant-pair.glb',
      poster: '/models/charming-elephant-pair.webp',
      material: 'Filament',
    },
  ],
  [
    'twistgo-toothbrush-holder',
    {
      file: '/models/twistgo-toothbrush-holder.glb',
      poster: '/models/twistgo-toothbrush-holder.webp',
      material: 'Filament',
    },
  ],
  [
    'meow-hook',
    { file: '/models/meow-hook.glb', poster: '/models/meow-hook.webp', material: 'Filament' },
  ],
  [
    'tripod-tray',
    {
      file: '/models/tripod-tray.glb',
      poster: '/models/tripod-tray.webp',
      elevation: 3,
      material: 'Filament',
    },
  ],
])
