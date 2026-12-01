import type { ImgHTMLAttributes } from 'react';
import rouageMain from '../assets/rouage.svg';
import rouageDroit from '../assets/rouage-droit.svg';
import rouageGauche from '../assets/rouage-gauche.svg';

export type GearVariant = 'main' | 'right' | 'left';

// Mappe chaque variante vers son asset SVG dans src/assets/
const GEAR_SOURCES: Record<GearVariant, string> = {
  main: rouageMain,
  right: rouageDroit,
  left: rouageGauche,
};

interface GearIconProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  variant?: GearVariant;
  spinning?: boolean;
}

export function GearIcon({
  variant = 'main',
  spinning = false,
  className = '',
  ...props
}: GearIconProps) {
  const combinedClassName = ['steampunk-gear', spinning ? 'steampunk-gear--spinning' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <img
      src={GEAR_SOURCES[variant]}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={combinedClassName}
      {...props}
    />
  );
}
