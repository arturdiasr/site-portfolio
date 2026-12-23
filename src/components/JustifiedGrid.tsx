import { Children, type CSSProperties, type ReactNode } from 'react';
import { justify, type Tile } from '@/lib/justify';

const DESKTOP_ROW = 3.7;
const MOBILE_ROW = 1.5;

const width = ({ fraction, perRow }: Tile) =>
  `calc((100% - ${perRow - 1} * var(--gap)) * ${fraction.toFixed(5)} - 0.1px)`;

export function tileSizes(ratios: number[]) {
  const desktop = justify(ratios, DESKTOP_ROW);
  const mobile = justify(ratios, MOBILE_ROW);
  return ratios.map(
    (_, i) =>
      `(max-width: 767px) ${Math.ceil(mobile[i].fraction * 100)}vw, ${Math.ceil(desktop[i].fraction * 100)}vw`
  );
}

export default function JustifiedGrid({ ratios, children }: { ratios: number[]; children: ReactNode }) {
  const desktop = justify(ratios, DESKTOP_ROW);
  const mobile = justify(ratios, MOBILE_ROW);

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
