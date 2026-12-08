import '../../styles/components/quantity-picker.css';

interface QuantityPickerProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  /** Quantité maximale (ex. le stock restant). Le bouton + se désactive une fois atteinte. */
  max?: number;
  disabled?: boolean;
}

export function QuantityPicker({ value, onChange, min = 1, max = Infinity, disabled = false }: QuantityPickerProps) {
  const isAtMin = value <= min;
  const isAtMax = value >= max;

  return (
    <div className="quantite">
      <button
        type="button"
        aria-label="Diminuer"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || isAtMin}
      >
        −
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        aria-label="Augmenter"
        title={isAtMax ? 'Stock maximum atteint' : undefined}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || isAtMax}
      >
        +
      </button>
    </div>
  );
}
