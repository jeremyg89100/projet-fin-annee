import { useState, type FormEvent } from 'react';
import { updateEmail } from '../../api/accountApi';
import { FormField } from '../../components/ui/FormField';
import { useForm } from '../../hooks/useForm';
import { useUnauthorizedRedirect } from '../../hooks/useUnauthorizedRedirect';
import { normalizeEmail, validateEmail } from '../../utils/validation';

interface EmailFormProps {
  currentEmail: string;
  onEmailChanged: (email: string) => void;
}

export function EmailForm({ currentEmail, onEmailChanged }: EmailFormProps) {
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const [isSaved, setIsSaved] = useState(false);
  const { values, setValues, errors, serverError, isSubmitting, handleChange, submit } = useForm(
    { email: currentEmail },
    ({ email }) => ({
      email:
        validateEmail(email) ??
        (normalizeEmail(email) === currentEmail.toLowerCase() ? "C'est déjà ton adresse mail actuelle." : undefined),
    }),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    void submit(async ({ email }) => {
      const newEmail = normalizeEmail(email);
      try {
        await updateEmail(newEmail);
      } catch (error) {
        if (redirectIfUnauthorized(error)) return;
        throw error;
      }
      setValues({ email: newEmail });
      onEmailChanged(newEmail);
      setIsSaved(true);
    });
  };

  return (
    <form className="compte__formulaire" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      <FormField
        label="Adresse Mail"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(event) => {
          setIsSaved(false);
          handleChange(event);
        }}
        error={errors.email}
        errorClassName="compte__erreur"
      />

      {serverError && (
        <p className="compte__erreur compte__erreur--serveur" role="alert">
          {serverError}
        </p>
      )}
      {isSaved && (
        <p className="compte__succes" role="status">
          L'adresse mail a été modifiée.
        </p>
      )}

      <button type="submit" className="bouton bouton--contour bouton--large" disabled={isSubmitting}>
        {isSubmitting ? 'Enregistrement…' : "Modifier l'adresse mail"}
      </button>
    </form>
  );
}
