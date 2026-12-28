import { getServerClient } from "@/lib/server/sanity";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import type { Metadata } from "next";
import DeliveryApp from "@/components/DeliveryApp";

export const revalidate = 0;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DeliveryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ avaliar?: string | string[] }>;
}) {
  const { slug } = await params;
  const { avaliar } = await searchParams;

  const delivery = await getServerClient().fetch(
    `*[_type == "delivery" && slug.current == $slug][0]{ title, externalUrl }`,
    { slug }
  );

  if (!delivery) notFound();

  return (
    <div className="w-full space-y-10 pt-6 pb-20">
      <PageHeader
        titulo={delivery.title}
        apoio="Entrega das fotos finais"
        voltar={{ href: "/", texto: "Voltar ao portfólio" }}
      />

      <div className="bleed-grid">
        <DeliveryApp downloadUrl={delivery.externalUrl} abrirAvaliacao={avaliar === "1"} />
      </div>
    </div>
  );
}
