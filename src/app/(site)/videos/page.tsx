import type { Metadata } from "next";
import { client } from "@/sanity/lib/client";
import { urlForImage } from "@/sanity/lib/image";
import PageHeader from "@/components/PageHeader";
import VideoCard from "@/components/VideoCard";

export const revalidate = 0;
export const metadata: Metadata = {
  title: "Vídeos",
  description: "Vídeos de arquitetura, eventos e música por Artur Dias, em Brasília.",
};

export default async function VideosPage() {
  const query = `*[_type == "featuredVideo"] | order(order asc, _createdAt asc) {
    _id,
    title,
    videoType,
    "videoFileUrl": videoFile.asset->url,
    youtubeUrl,
    "coverImage": coverImage,
    format
  }`;
  
  const videos = await client.fetch(query);

  return (
    <div className="w-full space-y-8 pt-6 pb-20">
      <PageHeader titulo="Vídeos" voltar={{ href: "/#portfolio", texto: "Todas as categorias" }} />

      {videos.length === 0 ? (
        <p className="text-center text-gray-500 py-20 border border-dashed border-gray-200">
          Nenhum vídeo encontrado.
        </p>
      ) : (
        <div className={videos.length === 1 ? "bleed-grid max-w-5xl" : "bleed-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"}>
          {videos.map((video: any) => {
            const isLandscape = video.format === 'Horizontal (ex: YouTube/Cinema)';
            const aspectClass = isLandscape ? "aspect-video" : "aspect-[4/5]";
            
            return (
              <div className="w-full" key={video._id}>
                <VideoCard 
                  video={{
                    ...video,
                    coverImage: video.coverImage ? urlForImage(video.coverImage).url() : ''
                  }} 
                  aspectClass={aspectClass}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
