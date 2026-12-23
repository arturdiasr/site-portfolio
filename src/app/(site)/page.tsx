import { client } from "@/sanity/lib/client";
import type { Metadata } from "next";
import { imageRatio, shareImage, urlForImage } from "@/sanity/lib/image";
import { Link } from "next-view-transitions";
import JustifiedGrid, { tileSizes } from "@/components/JustifiedGrid";
import PhotoCard from "@/components/PhotoCard";
import RotatingCardImage from "@/components/RotatingCardImage";
import LatestWorksCarousel from "@/components/LatestWorksCarousel";
import TestimonialsSection from "@/components/TestimonialsSection";

export const revalidate = 0;

// Foto de abertura: a capa da categoria Shows, ou a da primeira categoria que tiver capa
async function getHeroPhoto() {
  return client.fetch(`coalesce(
    *[_type == "category" && title == "Shows"][0]{"p": coalesce(images[isCover == true][0], coverImage)}.p,
    *[_type == "category" && defined(coverImage)] | order(order asc, _createdAt asc)[0].coverImage
  )`);
}

export async function generateMetadata(): Promise<Metadata> {
  const hero = await getHeroPhoto();
  if (!hero) return {};
  const title = "Artur Dias | Fotografia";
  const description = "Portfólio de fotografia de eventos, arquitetura, música e ensaios em Brasília.";
  const images = [shareImage(hero)];
  return {
    openGraph: { type: "website", locale: "pt_BR", siteName: "Artur Dias Fotografia", url: "/", title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function extractUniqueRotationUrls(
  coverPhoto: any,
  favoritePhotos: any[] = [],
  fallbackPhotos: any[] = []
): string[] {
  const cover = coverPhoto ? [coverPhoto] : [];
  const favs = (favoritePhotos || []).filter(Boolean);
  
  // Se houver fotos favoritas selecionadas pelo usuário, usamos apenas a capa + favoritas.
  // Caso contrário, usamos fallback para que o site já ganhe dinamismo imediato!
  const candidatePool = favs.length > 0 ? favs : (fallbackPhotos || []).filter(Boolean);
  
  const allList = [...cover, ...candidatePool];
  const seenRefs = new Set<string>();
  const uniqueUrls: string[] = [];
  
  for (const item of allList) {
    if (!item) continue;
    const ref = item.asset?._ref || item._key;
    if (ref && seenRefs.has(ref)) continue;
    if (ref) seenRefs.add(ref);
    
    try {
      const url = urlForImage(item).url();
      if (url && !uniqueUrls.includes(url)) {
        uniqueUrls.push(url);
      }
    } catch {
      // Ignora item caso falhe na geração da URL
    }
    
    if (uniqueUrls.length >= 6) break; // Capa + até 5 fotos favoritas
  }
  
  return uniqueUrls;
}

export default async function Portfolio() {
  // Busca categorias
  const catQuery = `*[_type == "category"] | order(order asc, _createdAt asc) {
    _id,
    _type,
    title,
    order,
    "categoryCover": coalesce(images[isCover == true][0], coverImage),
    "categoryAspect": coalesce(images[isCover == true][0].asset->metadata.dimensions.aspectRatio, coverImage.asset->metadata.dimensions.aspectRatio),
    "favoriteImages": favoriteImages[],
    "markedFavorites": images[isFavorite == true],
    "galleryFavorites": *[_type == "gallery" && category._ref == ^._id].images[isFavorite == true][0...8],
    "galleryCovers": *[_type == "gallery" && category._ref == ^._id]{
      "cover": coalesce(images[isCover == true][0], coverImage)
    }.cover[0...5],
    "fallbackImages": images[0...6]
  }`;
  const rawCategories = await client.fetch(catQuery);

  const categories = rawCategories.map((cat: any) => {
    const favCandidates = [
      ...(cat.favoriteImages || []),
      ...(cat.markedFavorites || []),
      ...(cat.galleryFavorites || [])
    ];
    const fallbackCandidates = [
      ...(cat.galleryCovers || []),
      ...(cat.fallbackImages || [])
    ];
    const rotationImages = extractUniqueRotationUrls(
      cat.categoryCover,
      favCandidates,
      fallbackCandidates
    );

    return {
      _id: cat._id,
      title: cat.title,
      href: `/categoria/${cat._id}`,
      ratio: imageRatio(cat.categoryCover, cat.categoryAspect),
      rotationImages
    };
  });

  // Busca vídeos
  const vidQuery = `*[_type == "featuredVideo"] | order(order asc, _createdAt asc) {
    _id,
    videoType,
    "videoCover": coverImage,
    format
  }`;
  const videos = await client.fetch(vidQuery);

  const items = [...categories];

  // Cria um card de categoria "Vídeos" no final usando a capa do primeiro vídeo
  if (videos.length > 0) {
    items.push({
      _id: 'videos',
      title: 'Vídeos',
      href: '/videos',
      ratio: videos[0].format === 'Horizontal (ex: YouTube/Cinema)' ? 1.5 : 0.8,
      rotationImages: videos[0].videoCover ? [urlForImage(videos[0].videoCover).url()] : []
    });
  }

  const hero = await getHeroPhoto();

  // A abertura começa pela foto principal e passa pelas outras capas horizontais
  const heroPhotos = [hero, ...rawCategories
    .filter((cat: any) => imageRatio(cat.categoryCover, cat.categoryAspect) > 1.1)
    .map((cat: any) => cat.categoryCover)].filter((photo) => photo?.asset);
  const heroImages = [...new Set(heroPhotos.map((photo) => urlForImage(photo).width(2560).url()))];

  // A foto de abertura não se repete logo abaixo: no card da categoria ela vai para o fim da rotação
  for (const item of hero ? items : []) {
    const [first, second, ...rest] = item.rotationImages;
    if (!second || !first.includes(urlForImage(hero).url().split('?')[0])) continue;
    item.rotationImages = [second, ...rest, first];
    const size = second.match(/-(\d+)x(\d+)\./);
    if (size) item.ratio = Number(size[1]) / Number(size[2]);
  }
  const ratios = items.map((item: any) => item.ratio);
  const sizes = tileSizes(ratios);

  // Busca os 10 trabalhos mais recentes (sub-galerias)
  const latestQuery = `*[_type == "gallery"] | order(workDate desc, _createdAt desc)[0...10] {
    _id,
    title,
    workDate,
    "coverImage": coalesce(images[isCover == true][0], coverImage),
    "favoriteImages": favoriteImages[],
    "markedFavorites": images[isFavorite == true][0...8],
    "fallbackImages": images[0...6]
  }`;
  
  const latestGalleries = await client.fetch(latestQuery);
  const formattedLatestGalleries = latestGalleries.map((gal: any) => {
    let formattedDate = gal.workDate || null;
    if (formattedDate && formattedDate.includes('-')) {
      const parts = formattedDate.split('-');
      if (parts.length === 3) {
        const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const month = date.toLocaleString('pt-BR', { month: 'long' });
        formattedDate = month.charAt(0).toUpperCase() + month.slice(1) + " " + date.getFullYear();
      }
    }

    const favCandidates = [
      ...(gal.favoriteImages || []),
      ...(gal.markedFavorites || [])
    ];
    const rotationImages = extractUniqueRotationUrls(
      gal.coverImage,
      favCandidates,
      gal.fallbackImages || []
    );
    
    return {
      _id: gal._id,
      title: gal.title,
      workDate: formattedDate,
      coverImageUrl: gal.coverImage ? urlForImage(gal.coverImage).url() : '',
      rotationImages
    };
  });

  const testimonials = await client.fetch(
    `*[_type == "testimonial" && approved == true] | order(_createdAt desc)[0...12] { _id, name, rating, text }`
  );

  return (
    <div className="w-full">
      <section className="bleed relative h-[100svh] min-h-[560px] overflow-hidden bg-black text-white">
        {heroImages.length > 0 && (
          <RotatingCardImage
            images={heroImages}
            alt="Fotografia de Artur Dias"
            priority
            interval={5500}
            sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
            className="object-cover object-[center_30%]"
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.6),transparent_25%,transparent_50%,rgba(0,0,0,.85))]" />
        <div className="absolute inset-x-6 md:inset-x-6 xl:inset-x-10 bottom-8 md:bottom-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl lg:text-6xl font-extrabold tracking-tighter leading-[1.05] text-balance">
              O instante certo, para sempre.
            </h1>
            <p className="mt-3 text-base md:text-lg text-white/85">Fotógrafo em Brasília</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 text-sm font-bold text-center">
            <a href="#portfolio" className="bg-white text-black px-7 py-4 hover:bg-neutral-200 transition-colors">
              Ver portfólio
            </a>
            <a
              href="https://wa.me/5561991071783?text=Ol%C3%A1%2C%20Artur!%20Gostaria%20de%20solicitar%20um%20or%C3%A7amento%20de%20fotografia."
              target="_blank"
              rel="noopener noreferrer"
              className="border border-white/60 px-7 py-4 hover:bg-white hover:text-black transition-colors"
            >
              Pedir orçamento
            </a>
          </div>
        </div>
      </section>

      <div id="portfolio" className="pt-4 md:pt-6">
        <JustifiedGrid ratios={ratios}>
          {items.map((item: any, i: number) => (
            <PhotoCard
              key={item._id}
              href={item.href}
              title={item.title}
              images={item.rotationImages}
              sizes={sizes[i]}
              indexOffset={i}
            />
          ))}
        </JustifiedGrid>
      </div>

      <div>
        <LatestWorksCarousel galleries={formattedLatestGalleries} />

        <TestimonialsSection testimonials={testimonials} />

        {/* Seção Pré-Footer de Conversão */}
        <section className="w-full max-w-4xl mx-auto py-20 px-6 text-center border-t border-neutral-100">
          <span className="text-xs uppercase tracking-widest text-gray-400 font-bold block mb-3">
            Disponibilidade para Novos Projetos
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl text-black font-extrabold tracking-tighter uppercase mb-5">
            Vamos criar memórias e imagens inesquecíveis juntos?
          </h2>
          <p className="text-gray-500 text-sm max-w-xl mx-auto leading-relaxed mb-9">
            Atendendo ensaios, arquitetura, música e eventos em Brasília e em todo o território nacional. Entre em contato para consultar datas disponíveis e propostas personalizadas.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://wa.me/5561991071783?text=Ol%C3%A1%2C%20Artur!%20Gostaria%20de%20solicitar%20um%20or%C3%A7amento%20de%20fotografia."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto bg-black text-white px-8 py-4 text-xs uppercase tracking-widest font-bold hover:bg-gray-800 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-300"
            >
              Solicitar Orçamento via WhatsApp
            </a>
            <Link
              href="/sobre"
              className="w-full sm:w-auto border border-gray-300 text-gray-800 px-8 py-4 text-xs uppercase tracking-widest font-bold hover:border-black hover:text-black transition-colors"
            >
              Conhecer Minha Trajetória
            </Link>
          </div>
        </section>
      </div>
      
    </div>
  );
}
