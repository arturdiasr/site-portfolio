'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import JustifiedGrid, { tileSizes } from '@/components/JustifiedGrid';
import PhotoCard from '@/components/PhotoCard';
import SanityImage from '@/components/SanityImage';

interface LightboxImage {
  url: string;
  alt: string;
  aspectRatio: number;
}

interface Project {
  href: string;
  title: string;
  cover: string;
  aspectRatio: number;
}

export default function LightboxGallery({ images, projects = [] }: { images: LightboxImage[]; projects?: Project[] }) {
  const ratios = [...projects, ...images].map((item) => item.aspectRatio);
  // No celular cada projeto ocupa a largura toda, para o nome caber sem cobrir a foto
  const mobileRatios = [...projects.map(() => 1), ...images.map((img) => img.aspectRatio)];
  const sizes = tileSizes(ratios, mobileRatios);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const close = useCallback(() => setSelectedIndex(null), []);
  const next = useCallback(() => {
    setSelectedIndex((prev) => (prev !== null ? (prev + 1) % images.length : null));
  }, [images.length]);
  const prev = useCallback(() => {
    setSelectedIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : null));
  }, [images.length]);

  // Navegação via Teclado (ESC, Setas)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    if (selectedIndex !== null) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [selectedIndex, close, next, prev]);

  // Pré-carrega a imagem anterior e a próxima ao abrir o Lightbox
  useEffect(() => {
    if (selectedIndex === null || images.length <= 1) return;
    const nextIdx = (selectedIndex + 1) % images.length;
    const prevIdx = (selectedIndex - 1 + images.length) % images.length;
    [images[nextIdx]?.url, images[prevIdx]?.url].forEach((url) => {
      if (url) {
        const img = new window.Image();
        img.src = url;
      }
    });
  }, [selectedIndex, images]);

  // Suporte a Touch Swipe para Smartphones e Tablets
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 45) next();
    if (diff < -45) prev();
    touchStartX.current = null;
  };

  return (
    <>
      <JustifiedGrid ratios={ratios} mobileRatios={mobileRatios}>
        {[
          ...projects.map((project, i) => (
            <PhotoCard
              key={project.href}
              href={project.href}
              title={project.title}
              images={project.cover ? [project.cover] : []}
              sizes={sizes[i]}
              priority={i < 3}
            />
          )),
          ...images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              className="group absolute inset-0 overflow-hidden bg-neutral-100 cursor-zoom-in"
              onClick={() => setSelectedIndex(i)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label={`Ampliar: ${img.alt}`}
            >
              <SanityImage
                src={img.url}
                alt={img.alt}
                fill
                sizes={sizes[projects.length + i]}
                loading={projects.length + i < 3 ? 'eager' : 'lazy'}
                className="object-cover select-none pointer-events-none transition-transform duration-700 ease-out group-hover:scale-[1.025]"
              />
            </button>
          )),
        ]}
      </JustifiedGrid>

      {/* Lightbox Editorial Imersivo */}
      <AnimatePresence>
        {selectedIndex !== null && images[selectedIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[110] bg-neutral-950/95 backdrop-blur-md flex items-center justify-center p-4 select-none"
            onClick={close}
            onContextMenu={(e) => e.preventDefault()}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Barra Superior: Contador Numérico + Botão Fechar */}
            <div className="absolute top-0 left-0 right-0 p-5 md:p-7 flex justify-between items-center text-white/80 z-[120] pointer-events-none">
              <span className="font-mono text-xs tracking-[0.25em] text-neutral-300 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-xs border border-white/10 pointer-events-auto">
                {String(selectedIndex + 1).padStart(2, '0')} <span className="text-neutral-500">/</span> {String(images.length).padStart(2, '0')}
              </span>

              <button
                className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-white/80 hover:text-white bg-black/40 hover:bg-black/70 backdrop-blur-md px-3.5 py-2 rounded-xs border border-white/10 transition-all cursor-pointer group pointer-events-auto"
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                }}
                aria-label="Fechar visualização"
              >
                <span className="hidden sm:inline text-[10px] font-semibold">Fechar</span>
                <span className="text-lg leading-none group-hover:rotate-90 transition-transform duration-300">&times;</span>
              </button>
            </div>

            {/* Setas de Navegação Laterais */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    prev();
                  }}
                  className="absolute left-3 md:left-8 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center text-white/70 hover:text-white bg-black/40 hover:bg-white/15 backdrop-blur-sm border border-white/10 rounded-full transition-all cursor-pointer z-[120]"
                  aria-label="Foto anterior"
                >
                  <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    next();
                  }}
                  className="absolute right-3 md:right-8 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center text-white/70 hover:text-white bg-black/40 hover:bg-white/15 backdrop-blur-sm border border-white/10 rounded-full transition-all cursor-pointer z-[120]"
                  aria-label="Próxima foto"
                >
                  <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* Imagem Central com Transição Suave */}
            <motion.div
              key={selectedIndex}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="relative max-w-[92vw] max-h-[85vh] flex flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={images[selectedIndex].url}
                alt={images[selectedIndex].alt}
                className="max-w-full max-h-[82vh] object-contain select-none pointer-events-none shadow-2xl"
              />
            </motion.div>

            {/* Dica de Swipe no Mobile */}
            {images.length > 1 && (
              <div className="sm:hidden absolute bottom-5 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.25em] text-white/40 pointer-events-none">
                Deslize para navegar
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
