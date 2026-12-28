// Convite para orçamento no fim das galerias, com o assunto já na mensagem
export default function GalleryCta({ assunto }: { assunto: string }) {
  const tema = assunto.replace(/\s*\|\s*/g, ' e ');
  const texto = encodeURIComponent(`Olá, Artur! Vi suas fotos de ${tema} e gostaria de um orçamento.`);

  return (
    <section className="bleed-grid mt-16 md:mt-24 border-t border-neutral-200 pt-10 md:pt-14 flex flex-col md:flex-row md:items-end justify-between gap-8">
      <h2 className="max-w-xl text-3xl md:text-5xl font-extrabold tracking-tighter text-balance">
        Quer fotos assim no seu projeto?
      </h2>
      <a
        href={`https://wa.me/5561991071783?text=${texto}`}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 bg-black text-white px-8 py-4 text-sm font-bold text-center hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
      >
        Pedir orçamento
      </a>
    </section>
  );
}
