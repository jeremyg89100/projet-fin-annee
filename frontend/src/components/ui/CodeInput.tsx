import { useImperativeHandle, useRef, type ClipboardEvent, type KeyboardEvent, type Ref } from 'react';
import { emptyCode } from '../../utils/code';

export interface CodeInputHandle {
  focus: () => void;
}

interface CodeInputProps {
  /** Un chiffre par case (`''` pour une case vide). */
  digits: string[];
  onChange: (digits: string[]) => void;
  className: string;
  digitClassName: string;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  ref?: Ref<CodeInputHandle>;
}

/**
 * Saisie d'un code en plusieurs cases : passe à la case suivante automatiquement,
 * gère Retour arrière, les flèches et le collage d'un code complet.
 */
export function CodeInput({
  digits,
  onChange,
  className,
  digitClassName,
  disabled = false,
  invalid = false,
  autoFocus = false,
  ref,
}: CodeInputProps) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const length = digits.length;

  const focusAt = (index: number) => inputs.current[Math.max(0, Math.min(index, length - 1))]?.focus();

  useImperativeHandle(ref, () => ({ focus: () => focusAt(0) }));

  const changeDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    onChange(digits.map((current, i) => (i === index ? digit : current)));
    if (digit) focusAt(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index]) focusAt(index - 1);
    if (event.key === 'ArrowLeft') focusAt(index - 1);
    if (event.key === 'ArrowRight') focusAt(index + 1);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(emptyCode(length).map((_, i) => pasted[i] ?? ''));
    focusAt(pasted.length);
  };

  return (
    <div className={className} role="group" aria-label={`Code à ${length} chiffres`}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          className={digitClassName}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && index === 0}
          maxLength={1}
          placeholder="_"
          value={digit}
          disabled={disabled}
          onChange={(event) => changeDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          aria-label={`Chiffre ${index + 1}`}
          aria-invalid={invalid}
        />
      ))}
    </div>
  );
}
