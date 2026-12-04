import { useCallback, useState } from 'react';
import { ConfirmModal } from '../components/ConfirmModal';

const CODE_LENGTH = 6;

type PendingPrompt = {
  message: string;
  resolve: (code: string | null) => void;
};

export function useCodePrompt() {
  const [pending, setPending] = useState<PendingPrompt | null>(null);

  const askCode = useCallback(
    (message = `Saisis le code à ${CODE_LENGTH} chiffres reçu par mail.`) =>
      new Promise<string | null>((resolve) => {
        setPending({ message, resolve });
      }),
    []
  );

  const close = useCallback(
    (code: string | null) => {
      pending?.resolve(code);
      setPending(null);
    },
    [pending]
  );

  const handleCancel = useCallback(() => close(null), [close]);

  const codeModal = (
    <ConfirmModal
      isOpen={pending !== null}
      onClose={handleCancel}
      onConfirm={(code) => close(code ?? null)}
      title="Confirmation requise"
      description={pending?.message ?? ''}
      codeLength={CODE_LENGTH}
    />
  );

  return { askCode, codeModal };
}