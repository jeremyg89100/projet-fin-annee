import { GearIcon } from './GearIcon';

interface GearLoaderOverlayProps {
  visible: boolean;
  label?: string;
}

/** Écran de transition à rouages affiché entre deux pages. */
export function GearLoaderOverlay({ visible, label = 'Synchronisation des rouages...' }: GearLoaderOverlayProps) {
  if (!visible) return null;

  return (
    <div className="gear-transition-overlay" role="status" aria-live="polite" aria-label={label}>
      <div className="gear-transition-box">
        <div className="gear-cluster" aria-hidden="true">
          <GearIcon variant="left" className="gear-cluster__item gear-cluster__item--left steampunk-gear--spin-reverse" />
          <GearIcon variant="main" className="gear-cluster__item gear-cluster__item--main steampunk-gear--spin-fast" />
          <GearIcon variant="right" className="gear-cluster__item gear-cluster__item--right steampunk-gear--spin-reverse" />
        </div>

        <p className="gear-transition-label">{label}</p>

        <div className="gear-transition-bar" aria-hidden="true">
          <span className="gear-transition-bar__fill" />
        </div>
      </div>
    </div>
  );
}
