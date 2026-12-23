'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion } from "motion/react";
import RotatingCardImage from "@/components/RotatingCardImage";

type Gallery = {
  _id: string;
  title: string;
  workDate?: string;
  coverImageUrl: string;
  rotationImages?: string[];
};

export default function LatestWorksCarousel({ galleries }: { galleries: Gallery[] }) {
  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({ left: -400, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({ left: 400, behavior: 'smooth' });
    }
  };

  if (!galleries || galleries.length === 0) {
    return null; // Não mostra nada se não houver galerias
  }

  // Com até 4 trabalhos, eles ocupam a largura toda e as setas não são necessárias
  const fits = galleries.length <= 4;

  return (
    <div className="bleed-grid mt-20 md:mt-28 mb-16">
      <div className="relative mb-6 md:mb-8">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tighter">Últimos trabalhos</h2>
        
        {/* Setas de navegação desktop */}
        <div className={`${fits ? "hidden" : "hidden md:flex"} gap-4 absolute right-0 top-1/2 -translate-y-1/2`}>
          <button 
            onClick={scrollLeft}
            className="p-3 border border-gray-200 hover:border-black hover:bg-black hover:text-white transition-all cursor-pointer group"
            aria-label="Anterior"
          >
            <svg className="w-5 h-5 text-black group-hover:text-white transition-colors" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button 
            onClick={scrollRight}
            className="p-3 border border-gray-200 hover:border-black hover:bg-black hover:text-white transition-all cursor-pointer group"
            aria-label="Próximo"
          >
            <svg className="w-5 h-5 text-black group-hover:text-white transition-colors" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Carrossel */}
      <div 
        ref={carouselRef}
        className="flex overflow-x-auto gap-6 snap-x snap-mandatory pb-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full"
      >
        {galleries.map((gallery, index) => (
          <motion.div
            key={gallery._id}
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: index * 0.05 }}
            className={`flex-none w-[75vw] sm:w-[45vw] snap-start group ${fits ? "md:flex-1 md:w-auto" : "md:w-[30vw] lg:w-[22vw]"}`}
          >
            <Link 
              href={`/galeria/${gallery._id}`}
              className="block w-full"
            >
              <div className="relative w-full aspect-[4/5] bg-gray-100 overflow-hidden">
                <RotatingCardImage
                  images={gallery.rotationImages?.length ? gallery.rotationImages : gallery.coverImageUrl ? [gallery.coverImageUrl] : []}
                  alt={gallery.title}
                  sizes="(max-width: 640px) 75vw, (max-width: 768px) 45vw, 33vw"
                  indexOffset={index}
                />
              </div>
              <h3 className="mt-4 text-base md:text-lg font-bold tracking-tight leading-snug text-balance">
                {gallery.title}
              </h3>
              {gallery.workDate && <p className="mt-1 text-sm text-gray-500">{gallery.workDate}</p>}
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
