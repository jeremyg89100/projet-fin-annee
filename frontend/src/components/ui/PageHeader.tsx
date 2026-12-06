import type { ReactNode } from 'react';
import gear from '../../assets/gear.svg';

interface PageHeaderProps {
  title: ReactNode;
  /** Petit texte en capitales au-dessus du titre. */
  eyebrow?: string;
  subtitle?: string;
  /** Affiche le grand rouage décoratif à côté du titre. */
  withGear?: boolean;
  className?: string;
}

/** En-tête standard des pages du site (`.entete-page` de global.css). */
export function PageHeader({ title, eyebrow, subtitle, withGear = false, className = '' }: PageHeaderProps) {
  return (
    <div className={`entete-page ${className}`.trim()}>
      {withGear && <img className="rouage-deco" src={gear} width={160} height={160} alt="" />}
      {eyebrow && <p className="surtitre">{eyebrow}</p>}
      <h1 className="titre-page">{title}</h1>
      {subtitle && <p className="sous-titre">{subtitle}</p>}
    </div>
  );
}
