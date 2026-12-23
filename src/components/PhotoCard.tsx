import { Link } from 'next-view-transitions';
import RotatingCardImage from '@/components/RotatingCardImage';

interface PhotoCardProps {
  href: string;
  title: string;
  subtitle?: string | null;
  images: string[];
  sizes?: string;
  priority?: boolean;
  indexOffset?: number;
}

// Foto com o nome sempre visível, usada nas categorias e nos projetos
export default function PhotoCard({ href, title, subtitle, images, sizes, priority, indexOffset }: PhotoCardProps) {
  return (
    <Link href={href} className="group absolute inset-0 block overflow-hidden bg-neutral-100">
      <RotatingCardImage
        images={images}
        alt={title}
        sizes={sizes}
        priority={priority}
        indexOffset={indexOffset}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
      <div className="absolute left-4 right-4 bottom-3 md:left-5 md:bottom-4 text-white">
        <h2 className="text-base md:text-xl lg:text-2xl font-bold tracking-tight leading-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-white/85">{subtitle}</p>}
      </div>
    </Link>
  );
}
