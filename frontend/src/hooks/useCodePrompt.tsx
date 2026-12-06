import { useCallback, useState } from 'react';
import { ConfirmModal } from '../components/ui/ConfirmModal';

const CODE_LENGTH = 6;

interface PendingPrompt {
  message: string;
  resolve: (code: string | null) => void;
}

/**
 * Ouvre une fenêtre qui demande un code à 6 chiffres et attend la réponse :
 * `const code = await askCode('…')` renvoie le code, ou `null` si l'utilisateur annule.
 * Afficher `codeModal` quelque part dans le JSX de la page.
 */
export function useCodePrompt() {
  const [pending, setPending] = useState<PendingPrompt | null>(null);

  const askCode = useCallback(
    (message = `Saisis le code à ${CODE_LENGTH} chiffres reçu par mail.`) =>
      new Promise<string | null>((resolve) => setPending({ message, resolve })),
    [],
  );

  const close = useCallback(
    (code: string | null) => {
      pending?.resolve(code);
      setPending(null);
    },
    [pending],
  );

  const cancel = useCallback(() => close(null), [close]);

  const codeModal = (
    <ConfirmModal
      isOpen={pending !== null}
      onClose={cancel}
      onConfirm={(code) => close(code ?? null)}
      title="Confirmation requise"
      description={pending?.message ?? ''}
      codeLength={CODE_LENGTH}
    />
  );

  return { askCode, codeModal };
}
