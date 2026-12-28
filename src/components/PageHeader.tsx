import type { ReactNode } from 'react';
import { Link } from 'next-view-transitions';

interface PageHeaderProps {
  titulo: string;
  apoio?: ReactNode;
  voltar?: { href: string; texto: string };
}

// Título padrão das páginas internas
export default function PageHeader({ titulo, apoio, voltar }: PageHeaderProps) {
  return (
    <header className="bleed-grid space-y-3">
      {voltar && (
        <Link href={voltar.href} className="text-gray-500 hover:text-black text-sm transition-colors inline-block">
          &larr; {voltar.texto}
        </Link>
      )}
      <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter text-balance">{titulo}</h1>
      {apoio && <p className="text-base text-gray-600 max-w-prose">{apoio}</p>}
    </header>
  );
}
