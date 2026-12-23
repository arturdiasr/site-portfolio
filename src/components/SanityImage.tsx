'use client';

import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';

// O próprio Sanity entrega a foto no tamanho da tela de quem visita
function sanityLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  url.searchParams.set('w', String(width));
  url.searchParams.set('q', String(quality ?? 80));
  return url.toString();
}

export default function SanityImage(props: Omit<ImageProps, 'loader' | 'src'> & { src: string }) {
  return <Image {...props} alt={props.alt} loader={sanityLoader} />;
}
