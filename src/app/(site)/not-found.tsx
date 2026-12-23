import { Link } from "next-view-transitions";

export default function NotFound() {
  return (
    <div className="py-28 md:py-40 text-center space-y-6">
      <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter">Página não encontrada</h1>
      <p className="text-gray-600">O endereço pode ter mudado ou não existe mais.</p>
      <Link href="/" className="inline-block bg-black text-white px-8 py-4 text-sm font-bold hover:bg-gray-800 transition-colors">
        Ver portfólio
      </Link>
    </div>
  );
}
