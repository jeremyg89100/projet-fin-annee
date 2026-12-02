type QuantiteProps = {
  valeur: number
  onChange: (valeur: number) => void
  min?: number
}

export default function Quantite({ valeur, onChange, min = 1 }: QuantiteProps) {
  return (
    <div className="quantite">
      <button type="button" aria-label="Diminuer" onClick={() => onChange(Math.max(min, valeur - 1))}>−</button>
      <span aria-live="polite">{valeur}</span>
      <button type="button" aria-label="Augmenter" onClick={() => onChange(valeur + 1)}>+</button>
    </div>
  )
}
