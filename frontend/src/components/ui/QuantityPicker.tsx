interface QuantityPickerProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
}

export function QuantityPicker({ value, onChange, min = 1 }: QuantityPickerProps) {
  return (
    <div className="quantite">
      <button type="button" aria-label="Diminuer" onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Augmenter" onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
