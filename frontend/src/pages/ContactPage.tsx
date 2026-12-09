import { useState, type FormEvent } from "react";
import { createUserRequest } from "../api/userRequestApi";
import { BackLink } from "../components/ui/BackLink";
import { PageHeader } from "../components/ui/PageHeader";
import { useForm } from "../hooks/useForm";
import { PATHS } from "../routes/paths";
import type { ContactMessage } from "../types/contact";
import { isBlank, validateEmail, type FieldErrors } from "../utils/validation";
import "../styles/pages/contact.css";

const EMPTY_MESSAGE: ContactMessage = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function validateName(value: string): string | undefined {
  if (isBlank(value)) return "Le nom est obligatoire.";
  if (value.trim().length < 2)
    return "Le nom doit contenir au moins 2 caractères.";
  return undefined;
}

function validateSubject(value: string): string | undefined {
  if (isBlank(value)) return "Le sujet est obligatoire.";
  if (value.trim().length < 3)
    return "Le sujet doit contenir au moins 3 caractères.";
  return undefined;
}

function validateMessage(value: string): string | undefined {
  if (isBlank(value)) return "Le message est obligatoire.";
  if (value.trim().length < 10)
    return "Message trop court (10 caractères minimum).";
  return undefined;
}

function validate(values: ContactMessage): FieldErrors<ContactMessage> {
  return {
    name: validateName(values.name),
    email: validateEmail(values.email),
    subject: validateSubject(values.subject),
    message: validateMessage(values.message),
  };
}
export function ContactPage() {
  const [isSent, setIsSent] = useState(false);
  const {
    values,
    setValues,
    errors,
    serverError,
    isSubmitting,
    handleChange,
    submit,
  } = useForm(EMPTY_MESSAGE, validate);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSent(false);
    void submit(async (message) => {
      await createUserRequest(message);
      setValues(EMPTY_MESSAGE);
      setIsSent(true);
    });
  };

  const fieldA11y = (name: keyof ContactMessage) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
  });

  const fieldError = (name: keyof ContactMessage) =>
    errors[name] && (
      <p id={`contact-${name}-error`} className="contact__erreur">
        {errors[name]}
      </p>
    );

  return (
    <main className="contenu-page">
      <BackLink to={PATHS.home} label="Retour à l'accueil" />
      <PageHeader
        eyebrow="Journal de bord"
        title="Nous contacter"
        subtitle="Une question sur une commande ou un produit ? Envoie un message, la colonie répond sous 48 h."
      />

      <div className="contenu contact">
        <form
          className="carte contact__formulaire"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="champ">
            <label htmlFor="contact-name">Nom</label>
            <input type="text" autoComplete="name" {...fieldA11y("name")} />
            {fieldError("name")}
          </div>

          <div className="champ">
            <label htmlFor="contact-email">Adresse e-mail</label>
            <input type="email" autoComplete="email" {...fieldA11y("email")} />
            {fieldError("email")}
          </div>

          <div className="champ">
            <label htmlFor="contact-subject">Sujet de discussion</label>
            <input type="text" {...fieldA11y("subject")} />
            {fieldError("subject")}
          </div>

          <div className="champ">
            <label htmlFor="contact-message">Message</label>
            <textarea
              placeholder="Décris ta demande"
              {...fieldA11y("message")}
            />
            {fieldError("message")}
          </div>

          {serverError && (
            <p
              className="contact__erreur contact__erreur--serveur"
              role="alert"
            >
              {serverError}
            </p>
          )}
          {isSent && (
            <p className="contact__confirmation" role="status">
              Message transmis à la colonie.
            </p>
          )}

          <button
            type="submit"
            className="bouton bouton--contour bouton--large"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Envoi en cours…" : "Confirmer"}
          </button>
        </form>

        <aside className="carte contact__infos" aria-label="Coordonnées">
          <div className="contact__info">
            <p className="contact__info-titre">E-mail</p>
            <p className="contact__info-valeur">contact@exemple.com</p>
          </div>
          <div className="contact__trait" aria-hidden="true" />
          <div className="contact__info">
            <p className="contact__info-titre">Numéro</p>
            <p className="contact__info-valeur">01 23 45 67 89</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
