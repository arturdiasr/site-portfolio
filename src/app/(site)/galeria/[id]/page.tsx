import { client } from "@/sanity/lib/client";
import type { Metadata } from "next";
import { imageRatio, shareImage, urlForImage } from "@/sanity/lib/image";
import { notFound } from "next/navigation";
import LightboxGallery from "@/components/LightboxGallery";
import GalleryCta from "@/components/GalleryCta";
import PageHeader from "@/components/PageHeader";

export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const gallery = await client.fetch(
    `*[_type == "gallery" && _id == $id][0]{
      title,
      "category": category->title,
      "cover": coalesce(images[isCover == true][0], coverImage, images[0])
    }`,
    { id }
  );
  if (!gallery) return {};

  const description = `${gallery.title}${gallery.category ? `, ${gallery.category}` : ""}. Fotografias de Artur Dias.`;
  const images = gallery.cover ? [shareImage(gallery.cover)] : ["/artur_perfil.jpg"];
  return {
    title: gallery.title,
    description,
    openGraph: { title: gallery.title, description, url: `/galeria/${id}`, images },
    twitter: { card: "summary_large_image", title: gallery.title, description, images },
  };
}

export default async function GaleriaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const query = `*[_type == "gallery" && _id == $id][0] {
    title,
    category->{
      _id,
      title
    },
    images[] {
      ...,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    }
  }`;

  const gallery = await client.fetch(query, { id });

  if (!gallery) notFound();

  const formattedImages = gallery.images?.map((img: any, index: number) => ({
    url: urlForImage(img).width(1600).url(),
    alt: img.caption || `${gallery.title}, foto ${index + 1}`,
    aspectRatio: imageRatio(img, img.aspectRatio)
  })) || [];

  return (
    <div className="w-full space-y-8 pt-6 pb-20">
      <PageHeader
        titulo={gallery.title}
        voltar={
          gallery.category
            ? { href: `/categoria/${gallery.category._id}`, texto: `Voltar para ${gallery.category.title}` }
            : undefined
        }
      />

      {formattedImages.length === 0 ? (
        <p className="text-center text-gray-500 py-20 border border-dashed border-gray-200">
          Nenhuma foto adicionada nesta galeria ainda.
        </p>
      ) : (
        <LightboxGallery images={formattedImages} />
      )}

      <GalleryCta assunto={gallery.title} />
    </div>
  );
}
