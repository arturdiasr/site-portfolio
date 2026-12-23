'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import SanityImage from '@/components/SanityImage';

const FADE_MS = 1000; // igual ao duration-1000 abaixo

interface RotatingCardImageProps {
  images: string[];
  alt: string;
  priority?: boolean;
  sizes?: string;
  indexOffset?: number;
  interval?: number;
  className?: string;
}

export default function RotatingCardImage({
  images,
  alt,
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  indexOffset = 0,
  interval = 8500 + (indexOffset % 5) * 1200,
  className = 'object-cover transition-transform duration-1000 group-hover:scale-105',
}: RotatingCardImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [current, setCurrent] = useState(0);
  // Próxima foto: só é baixada na hora de trocar, e só aparece depois de carregada
  const [next, setNext] = useState<number | null>(null);
  const [nextReady, setNextReady] = useState(false);

  useEffect(() => {
    if (images.length <= 1 || !inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = setTimeout(() => setNext((current + 1) % images.length), interval);
    return () => clearTimeout(timer);
  }, [current, images.length, inView, interval]);

  // Encerra a troca quando a nova foto termina de aparecer
  useEffect(() => {
    if (next === null || !nextReady) return;
    const timer = setTimeout(() => {
      setCurrent(next);
      setNext(null);
      setNextReady(false);
    }, FADE_MS);
    return () => clearTimeout(timer);
  }, [next, nextReady]);

  if (images.length === 0) {
    return (
      <div className="w-full h-full bg-gray-200 flex items-center justify-center text-xs text-gray-500">
        Sem foto de capa
      </div>
    );
  }

  const layers = [current, next].filter((i, pos, all): i is number => i !== null && all.indexOf(i) === pos);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-neutral-100">
      {layers.map((i) => (
        <div
          key={images[i]}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            i === current || nextReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <SanityImage
            src={images[i]}
            alt={i === current ? alt : ''}
            fill
            preload={priority && i === 0}
            loading={priority && i === 0 ? undefined : i === next ? 'eager' : 'lazy'}
            sizes={sizes}
            className={className}
            onLoad={() => {
              // Espera a foto ser desenhada transparente, para a transição acontecer mesmo se ela já estava em cache
              if (i === next) requestAnimationFrame(() => requestAnimationFrame(() => setNextReady(true)));
            }}
          />
        </div>
      ))}
    </div>
  );
}
