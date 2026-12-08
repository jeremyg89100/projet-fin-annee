import { useId } from 'react';
import type { PriceTrend } from '../../types/product';
import '../../styles/components/price-trend.css';

const LABELS: Record<PriceTrend, string> = {
  up: 'Prix en hausse',
  down: 'Prix en baisse',
  flat: 'Prix stable',
};

interface PriceTrendArrowProps {
  trend: PriceTrend | null;
}

/** Flèche en laiton à côté d'un prix : ↗ hausse, → stable, ↘ baisse. Rien si la tendance est inconnue. */
export function PriceTrendArrow({ trend }: PriceTrendArrowProps) {
  const gradientId = useId();
  if (!trend) return null;

  return (
    <span className={`tendance tendance--${trend}`} role="img" aria-label={LABELS[trend]} title={LABELS[trend]}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3d98b" />
            <stop offset="45%" stopColor="#c9a04a" />
            <stop offset="100%" stopColor="#7d5a1e" />
          </linearGradient>
        </defs>
        <path
          d="M3 10.5h11.2l-3.6-3.6a1.5 1.5 0 0 1 2.1-2.1l6.2 6.2a1.5 1.5 0 0 1 0 2.1l-6.2 6.2a1.5 1.5 0 0 1-2.1-2.1l3.6-3.6H3a1.5 1.5 0 0 1 0-3.1Z"
          fill={`url(#${gradientId})`}
          stroke="#5c3f12"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        <circle cx="4.6" cy="12" r="0.9" fill="#fff3cf" opacity="0.8" />
      </svg>
    </span>
  );
}
