import { Children, type CSSProperties, type ReactNode } from 'react';
import { justify, type Tile } from '@/lib/justify';

const DESKTOP_ROW = 3.7;
const MOBILE_ROW = 1.5;

const width = ({ fraction, perRow }: Tile) =>
  `calc((100% - ${perRow - 1} * var(--gap)) * ${fraction.toFixed(5)} - 0.1px)`;

export function tileSizes(ratios: number[], solo?: boolean[]) {
  const desktop = justify(ratios, DESKTOP_ROW);
  const mobile = justify(ratios, MOBILE_ROW, solo);
  return ratios.map(
    (_, i) =>
      `(max-width: 767px) ${Math.ceil(mobile[i].fraction * 100)}vw, ${Math.ceil(desktop[i].fraction * 100)}vw`
  );
}

interface JustifiedGridProps {
  ratios: number[];
  solo?: boolean[]; // no celular, ocupam a largura toda
  children: ReactNode;
}

export default function JustifiedGrid({ ratios, solo, children }: JustifiedGridProps) {
  const desktop = justify(ratios, DESKTOP_ROW);
  const mobile = justify(ratios, MOBILE_ROW, solo);

  return (
    <div className="justified bleed-grid">
      {Children.toArray(children).map((child, i) => (
        <div
          key={i}
          style={
            {
              '--m': width(mobile[i]),
              '--d': width(desktop[i]),
              aspectRatio: ratios[i],
            } as CSSProperties
          }
        >
          {child}
        </div>
      ))}
    </div>
  );
}
