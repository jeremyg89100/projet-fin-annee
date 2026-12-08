import { useState, type ChangeEvent } from 'react';
import { getErrorMessage } from '../utils/errors';
import { hasErrors, type FieldErrors } from '../utils/validation';

/**
 * État commun des formulaires : valeurs, erreurs par champ, erreur serveur et envoi en cours.
 * `submit` valide, puis appelle l'action seulement si aucun champ n'est en erreur.
 */
export function useForm<T extends object>(initialValues: T, validate: (values: T) => FieldErrors<T>) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = <K extends keyof T>(name: K, value: T[K]) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError(null);
  };

  /** À brancher sur `onChange` d'un input/textarea/select dont le `name` est une clé de `T`. */
  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = event.target;
    const fieldValue = type === 'checkbox' ? (event.target as HTMLInputElement).checked : value;
    setField(name as keyof T, fieldValue as T[keyof T]);
  };

  const submit = async (action: (values: T) => Promise<void>) => {
    if (isSubmitting) return;

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setIsSubmitting(true);
    setServerError(null);
    try {
      await action(values);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { values, setValues, errors, serverError, setServerError, isSubmitting, handleChange, setField, submit };
}
