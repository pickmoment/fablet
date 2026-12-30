import sharp from 'sharp'
for (const size of [192, 512]) {
  const mark = await sharp('public/mark.svg', { density: 1800 })
    .resize(Math.round(size * 0.73))
    .png()
    .toBuffer()
  await sharp({ create: { width: size, height: size, channels: 4, background: '#191920' } })
    .composite([{ input: mark }])
    .png()
    .toFile('public/icon-' + size + '.png')
}
