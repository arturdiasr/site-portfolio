import createImageUrlBuilder from '@sanity/image-url'
import { client } from './client'

const imageBuilder = createImageUrlBuilder(client)

export const urlForImage = (source: any) => {
  return imageBuilder?.image(source).auto('format').fit('max').width(1800).quality(90)
}

// Recorte 1200x630 usado na prévia do link em WhatsApp, Instagram etc.
export const shareImage = (source: any) =>
  imageBuilder.image(source).width(1200).height(630).fit('crop').format('jpg').quality(80).url()

// Proporção da foto já considerando o recorte feito no Studio
export const imageRatio = (source: any, original?: number | null) => {
  const crop = source?.crop
  const ratio = original || 1.5
  if (!crop) return ratio
  return (ratio * (1 - (crop.left || 0) - (crop.right || 0))) / (1 - (crop.top || 0) - (crop.bottom || 0))
}
