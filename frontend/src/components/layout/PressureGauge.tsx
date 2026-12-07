import type { CSSProperties } from 'react';
import '../../styles/components/pressure-gauge.css';

const TICKS = [100, 75, 50, 25, 0];
const BUBBLES = [0, 1, 2, 3];

interface PressureGaugeProps {
  /** Pression de la colonie, en pourcentage (0 à 100). */
  level: number;
}

function getPressureState(level: number): 'calme' | 'tendue' | 'critique' {
  if (level >= 85) return 'critique';
  if (level >= 50) return 'tendue';
  return 'calme';
}

const STATE_LABELS = { calme: 'Calme', tendue: 'Tendue', critique: 'Critique' };

/** Tube de pression affiché sur le côté de chaque page du site. */
export function PressureGauge({ level }: PressureGaugeProps) {
  const value = Math.round(Math.min(100, Math.max(0, level)));
  const state = getPressureState(value);

  return (
    <aside className="jauge" aria-label="Pression de la colonie">
      <div
        className={`jauge__corps jauge__corps--${state}`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value} %, ${STATE_LABELS[state].toLowerCase()}`}
        style={{ '--niveau': `${value}%` } as CSSProperties}
      >
        <span className="jauge__bouchon jauge__bouchon--haut" aria-hidden="true">
          <span className="jauge__valve" />
        </span>

        <div className="jauge__tube" aria-hidden="true">
          <ul className="jauge__graduations">
            {TICKS.map((tick) => (
              <li key={tick} />
            ))}
          </ul>
          <div className="jauge__liquide">
            {BUBBLES.map((bubble) => (
              <span key={bubble} className="jauge__bulle" />
            ))}
          </div>
          <span className="jauge__reflet" />
        </div>

        <span className="jauge__bouchon jauge__bouchon--bas" aria-hidden="true" />

        <p className="jauge__plaque">
          <span className="jauge__valeur">{value}%</span>
          <span className="jauge__etat">{STATE_LABELS[state]}</span>
        </p>
      </div>
    </aside>
  );
}