// Replace each file pair with a self-contained GLB (+Y up, +Z facing the user)
// and its WebP preview. Only the named print material is tinted, never hardware.
export type ProductModelAsset = {
  file: string
  poster: string
  material: string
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
    {
      file: '/models/star-keychain.glb',
      poster: '/models/star-keychain.webp',
      material: 'Filament',
    },
  ],
])
