/** Encode locally so snapshots stay portable and never request remote artwork. */
export async function imageFromFile(file: File): Promise<string> {
  if (!/^image\/(jpeg|webp|avif|png|gif|bmp)$/i.test(file.type)) {
    throw new Error('JPG, PNG, WebP, GIF, BMP 또는 AVIF 이미지를 선택해 주세요.')
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('이미지를 읽지 못했습니다.')
  })
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('이 브라우저에서는 이미지 편집을 지원하지 않습니다.')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/webp', 0.82)
    if (data === 'data:,') throw new Error('이미지를 변환하지 못했습니다.')
    return data
  } finally {
    bitmap.close()
  }
}
