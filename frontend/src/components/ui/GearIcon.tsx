import type { ImgHTMLAttributes } from 'react';
import gear from '../../assets/gear.svg';
import gearLeft from '../../assets/gear-left.svg';
import gearRight from '../../assets/gear-right.svg';

export type GearVariant = 'main' | 'left' | 'right';

const GEAR_SOURCES: Record<GearVariant, string> = {
  main: gear,
  left: gearLeft,
  right: gearRight,
};

interface GearIconProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  variant?: GearVariant;
  spinning?: boolean;
}

/** Rouage décoratif (invisible pour les lecteurs d'écran). */
export function GearIcon({ variant = 'main', spinning = false, className = '', ...props }: GearIconProps) {
  const classes = ['steampunk-gear', spinning && 'steampunk-gear--spinning', className].filter(Boolean).join(' ');

  return (
    <img src={GEAR_SOURCES[variant]} alt="" aria-hidden="true" draggable={false} className={classes} {...props} />
  );
}
