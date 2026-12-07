import { useState, type FormEvent } from 'react';
import { updatePassword } from '../../api/accountApi';
import { FormField } from '../../components/ui/FormField';
import { useForm } from '../../hooks/useForm';
import { useUnauthorizedRedirect } from '../../hooks/useUnauthorizedRedirect';
import { validateNewPassword, validatePasswordConfirmation, type FieldErrors } from '../../utils/validation';

interface PasswordValues {
  current: string;
  next: string;
  confirmation: string;
}

const EMPTY_VALUES: PasswordValues = { current: '', next: '', confirmation: '' };

function validate(values: PasswordValues): FieldErrors<PasswordValues> {
  return {
    current: values.current ? undefined : 'Le mot de passe actuel est obligatoire.',
    next: validateNewPassword(values.next),
    confirmation: validatePasswordConfirmation(values.next, values.confirmation),
  };
}

export function PasswordForm() {
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const [isSaved, setIsSaved] = useState(false);
  const { values, setValues, errors, serverError, isSubmitting, handleChange, submit } = useForm(EMPTY_VALUES, validate);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    void submit(async ({ current, next }) => {
      try {
        await updatePassword(current, next);
      } catch (error) {
        if (redirectIfUnauthorized(error)) return;
        throw error;
      }
      setValues(EMPTY_VALUES);
      setIsSaved(true);
    });
  };

  const fieldProps = (name: keyof PasswordValues, label: string, autoComplete: string) => ({
    label,
    name,
    type: 'password',
    autoComplete,
    value: values[name],
    onChange: handleChange,
    error: errors[name],
    errorClassName: 'compte__erreur',
  });

  return (
    <form className="compte__formulaire" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      <FormField {...fieldProps('current', 'Mot de passe actuel', 'current-password')} />
      <FormField {...fieldProps('next', 'Nouveau mot de passe', 'new-password')} />
      <FormField {...fieldProps('confirmation', 'Confirmer le nouveau mot de passe', 'new-password')} />

      {serverError && (
        <p className="compte__erreur compte__erreur--serveur" role="alert">
          {serverError}
        </p>
      )}
      {isSaved && (
        <p className="compte__succes" role="status">
          Le mot de passe a été modifié.
        </p>
      )}

      <button type="submit" className="bouton bouton--plein bouton--large" disabled={isSubmitting}>
        {isSubmitting ? 'Modification…' : 'Changer le mot de passe'}
      </button>
    </form>
  );
}
