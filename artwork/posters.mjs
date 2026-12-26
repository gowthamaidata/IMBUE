import sharp from 'sharp'
for (const id of ['pinwheel-keychain', 'star-keychain']) {
  const raw = '/tmp/' + id + '.png'
  await sharp(raw)
    .webp({ quality: 94 })
    .toFile('public/models/' + id + '.webp')
  if (id.startsWith('pinwheel'))
    await sharp(raw).trim().resize({ width: 440 }).webp({ quality: 93 }).toFile('public/pinwheel.webp')
}
