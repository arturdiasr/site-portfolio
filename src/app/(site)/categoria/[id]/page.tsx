import { client } from "@/sanity/lib/client";
import type { Metadata } from "next";
import { imageRatio, shareImage, urlForImage } from "@/sanity/lib/image";
import { Link } from "next-view-transitions";
import { notFound } from "next/navigation";
import LightboxGallery from "@/components/LightboxGallery";

export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const category = await client.fetch(
    `*[_type == "category" && _id == $id][0]{
      title,
      "cover": coalesce(images[isCover == true][0], coverImage, images[0])
    }`,
    { id }
  );
  if (!category) return {};

  const description = `${category.title}: fotografias de Artur Dias, fotógrafo em Brasília.`;
  const images = category.cover ? [shareImage(category.cover)] : ["/artur_perfil.jpg"];
  return {
    title: category.title,
    description,
    openGraph: { title: category.title, description, url: `/categoria/${id}`, images },
    twitter: { card: "summary_large_image", title: category.title, description, images },
  };
}

export default async function CategoriaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const catQuery = `*[_type == "category" && _id == $id][0] { 
    title,
    images[] {
      ...,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    }
  }`;
  const category = await client.fetch(catQuery, { id });

  if (!category) notFound();

  const subQuery = `*[_type == "gallery" && category._ref == $id] | order(_createdAt desc) {
    _id,
    title,
    "coverImage": coalesce(images[isCover == true][0], coverImage),
    "aspectRatio": coalesce(images[isCover == true][0].asset->metadata.dimensions.aspectRatio, coverImage.asset->metadata.dimensions.aspectRatio)
  }`;
  const subGalleries = await client.fetch(subQuery, { id });

  const looseImages = category.images?.map((img: any, index: number) => ({
    url: urlForImage(img).width(1600).url(),
    alt: img.caption || `${category.title}, foto ${index + 1}`,
    aspectRatio: imageRatio(img, img.aspectRatio)
  })) || [];

  const projects = subGalleries.map((gallery: any) => ({
    href: `/galeria/${gallery._id}`,
    title: gallery.title,
    cover: gallery.coverImage ? urlForImage(gallery.coverImage).url() : "",
    aspectRatio: imageRatio(gallery.coverImage, gallery.aspectRatio)
  }));

  return (
    <div className="w-full space-y-8 pt-6 pb-20">
      <div className="bleed-grid space-y-3">
        <Link href="/#portfolio" className="text-gray-500 hover:text-black text-sm transition-colors inline-block">
          &larr; Todas as categorias
        </Link>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter">{category.title}</h1>
      </div>

      {subGalleries.length === 0 && looseImages.length === 0 ? (
        <p className="text-center text-gray-400 py-20 border border-dashed border-gray-200">
          Nenhuma foto ou galeria encontrada nesta categoria.
        </p>
      ) : (
        <LightboxGallery images={looseImages} projects={projects} />
      )}
    </div>
  );
}
