import type { Metadata } from "next";
import { getServerClient } from "@/lib/server/sanity";
import { albumRequiresEmail, getAlbumSession, hasAdminSession } from "@/lib/server/access";
import { notFound } from "next/navigation";
import ClientGalleryApp from "@/components/ClientGalleryApp";
import PageHeader from "@/components/PageHeader";

export const revalidate = 0;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ClientAlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  
  const query = `*[_type == "clientAlbum" && slug.current == $slug][0] {
    title,
    "slug": slug.current,
    password,
    requireEmail,
    coverImage,
    "images": coalesce(images, [])[] {
      "_type": _type,
      "mimeType": asset->mimeType,
      "url": asset->url,
      "originalFilename": asset->originalFilename,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    },
    "videos": coalesce(videos, [])[] {
      "_type": "video",
      "mimeType": asset->mimeType,
      "url": asset->url,
      "originalFilename": asset->originalFilename
    }
  }`;

  const rawAlbum = await getServerClient().fetch(query, { slug });

  if (!rawAlbum) notFound();

  const isAdmin = await hasAdminSession();
  const session = isAdmin ? null : await getAlbumSession(rawAlbum);
  const access = isAdmin ? "admin" : session ? "client" : "locked";

  // A senha nunca vai para o navegador, e as fotos só vão depois do acesso liberado
  const album = {
    title: rawAlbum.title,
    slug: rawAlbum.slug,
    requireEmail: albumRequiresEmail(rawAlbum),
    coverImage: rawAlbum.coverImage,
    images:
      access === "locked"
        ? []
        : [...(rawAlbum.images || []), ...(rawAlbum.videos || [])].filter((item: any) => Boolean(item?.url)),
  };

  return (
    <div className="w-full space-y-10 pt-6">
      <PageHeader
        titulo={album.title}
        apoio="Área exclusiva do cliente"
        voltar={{ href: "/", texto: "Voltar ao portfólio" }}
      />

      {/* O componente Client lida com a Senha e com a Seleção */}
      <div className="bleed-grid">
        <ClientGalleryApp key={access} album={album} access={access} clientEmail={session?.email || ""} />
      </div>
    </div>
  );
}
