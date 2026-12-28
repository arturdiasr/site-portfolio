import { client } from "@/sanity/lib/client";
import type { Metadata } from "next";
import { imageRatio, shareImage, urlForImage } from "@/sanity/lib/image";
import { Link } from "next-view-transitions";
import JustifiedGrid, { tileSizes } from "@/components/JustifiedGrid";
import PhotoCard from "@/components/PhotoCard";
import RotatingCardImage from "@/components/RotatingCardImage";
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

// Proporção real da foto: o tamanho vem no próprio _ref do Sanity (image-<id>-2560x1706-jpg)
function photoRatio(photo: any): number {
  const size = photo?.asset?._ref?.match(/-(\d+)x(\d+)-/);
  return imageRatio(photo, size ? Number(size[1]) / Number(size[2]) : null);
}

// A capa e até 5 favoritas de formato parecido com o dela. Fotos de outro formato
// ficam fora da rotação do card, porque teriam de ser cortadas para caber.
function rotationFor(cover: any, favorites: any[], fallback: any[]) {
  const pool = favorites.some(Boolean) ? favorites : fallback;
  const photos = [cover, ...pool].filter((photo) => photo?.asset?._ref);
  const ratio = photos.length > 0 ? photoRatio(photos[0]) : 1.5;

  const similar = photos.filter((photo) => {
    const other = photoRatio(photo);
    return Math.min(ratio, other) / Math.max(ratio, other) >= 0.9;
  });
  const rotationImages = [...new Set(similar.map((photo) => urlForImage(photo).url()))].slice(0, 6);
  return { ratio, rotationImages };
}

// Para a abertura no celular: a foto em pé mais alta entre a capa e as favoritas
function verticalPhoto(cover: any, favorites: any[]) {
  const vertical = [cover, ...favorites].filter((photo) => photo?.asset?._ref && photoRatio(photo) <= 0.85);
  return vertical.find((photo) => photoRatio(photo) <= 0.7) || vertical[0];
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

    return {
      _id: cat._id,
      title: cat.title,
      href: `/categoria/${cat._id}`,
      vertical: verticalPhoto(cat.categoryCover, favCandidates),
      ...rotationFor(cat.categoryCover, favCandidates, fallbackCandidates)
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
      ratio: videos[0].videoCover ? photoRatio(videos[0].videoCover) : 1.5,
      rotationImages: videos[0].videoCover ? [urlForImage(videos[0].videoCover).url()] : []
    });
  }

  const hero = await getHeroPhoto();

  // A abertura começa pela foto principal e passa pelas outras capas horizontais
  const heroPhotos = [hero, ...rawCategories
    .filter((cat: any) => imageRatio(cat.categoryCover, cat.categoryAspect) > 1.1)
    .map((cat: any) => cat.categoryCover)].filter((photo) => photo?.asset);
  const heroImages = [...new Set(heroPhotos.map((photo) => urlForImage(photo).width(2560).url()))];

  // Em telas em pé, usa as fotos verticais de cada categoria, com Shows primeiro
  const heroVertical = [...new Set(
    [...categories]
      .sort((a: any, b: any) => Number(b.title === "Shows") - Number(a.title === "Shows"))
      .filter((cat: any) => cat.vertical)
      .map((cat: any) => urlForImage(cat.vertical).url())
  )] as string[];

  // A foto de abertura não se repete logo abaixo: no card da categoria ela vai para o fim da rotação
  for (const item of hero ? items : []) {
    const [first, second, ...rest] = item.rotationImages;
    if (!second || !first.includes(urlForImage(hero).url().split('?')[0])) continue;
    item.rotationImages = [second, ...rest, first];
  }
  const ratios = items.map((item: any) => item.ratio);
  const sizes = tileSizes(ratios);

  // Busca os 6 trabalhos mais recentes (sub-galerias)
  const latestQuery = `*[_type == "gallery"] | order(workDate desc, _createdAt desc)[0...6] {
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

    return {
      _id: gal._id,
      title: gal.title,
      workDate: formattedDate,
      ...rotationFor(gal.coverImage, favCandidates, gal.fallbackImages || [])
    };
  });

  const latestRatios = formattedLatestGalleries.map((gallery: any) => gallery.ratio);
  const latestSolo = latestRatios.map(() => true);
  const latestSizes = tileSizes(latestRatios, latestSolo);

  const testimonials = await client.fetch(
    `*[_type == "testimonial" && approved == true] | order(_createdAt desc)[0...12] { _id, name, rating, text }`
  );

  return (
    <div className="w-full">
      <section className="bleed relative h-[100svh] min-h-[560px] overflow-hidden bg-black text-white">
        {/* Só a versão visível é baixada: o navegador não carrega imagem "lazy" escondida */}
        <div className={heroVertical.length > 0 ? "portrait:hidden" : ""}>
          <RotatingCardImage
            images={heroImages}
            alt="Fotografia de Artur Dias"
            interval={5500}
            sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
            className="object-cover object-[center_30%]"
          />
        </div>
        {heroVertical.length > 0 && (
          <div className="landscape:hidden">
            <RotatingCardImage
              images={heroVertical}
              alt="Fotografia de Artur Dias"
              interval={5500}
              sizes="(max-aspect-ratio: 2/3) 67vh, 100vw"
              className="object-cover"
            />
          </div>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.6),transparent_25%,transparent_50%,rgba(0,0,0,.85))]" />
        <div className="absolute inset-x-6 md:inset-x-6 xl:inset-x-10 bottom-8 md:bottom-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight">Fotógrafo em Brasília</h1>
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
        {formattedLatestGalleries.length > 0 && (
          <section className="mt-20 md:mt-28 mb-16">
            <h2 className="bleed-grid mb-6 md:mb-8 text-3xl md:text-4xl font-extrabold tracking-tighter">Últimos trabalhos</h2>
            <JustifiedGrid ratios={latestRatios} solo={latestSolo}>
              {formattedLatestGalleries.map((gallery: any, i: number) => (
                <PhotoCard
                  key={gallery._id}
                  href={`/galeria/${gallery._id}`}
                  title={gallery.title}
                  subtitle={gallery.workDate}
                  images={gallery.rotationImages}
                  sizes={latestSizes[i]}
                  indexOffset={i}
                />
              ))}
            </JustifiedGrid>
          </section>
        )}

        <TestimonialsSection testimonials={testimonials} />

        {/* Seção Pré-Footer de Conversão */}
        <section className="w-full max-w-4xl mx-auto py-20 px-6 text-center border-t border-neutral-100">
          <span className="text-xs uppercase tracking-widest text-gray-500 font-bold block mb-3">
            Disponibilidade para Novos Projetos
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl text-black font-extrabold tracking-tighter text-balance mb-5">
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
