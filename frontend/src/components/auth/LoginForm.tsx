import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../api/authApi";
import { isApiError } from "../../api/client";
import {
  getRememberedEmail,
  setRememberedEmail,
  setToken,
} from "../../api/tokenStorage";
import { useForm } from "../../hooks/useForm";
import { usePageTransition } from "../../hooks/usePageTransition";
import { PATHS } from "../../routes/paths";
import type { LoginPayload, PendingAuthState } from "../../types/auth";
import {
  normalizeEmail,
  validateEmail,
  type FieldErrors,
} from "../../utils/validation";
import { AuthCard } from "./AuthCard";
import { AuthField } from "./AuthField";

function getInitialValues(): LoginPayload {
  const rememberedEmail = getRememberedEmail();
  if (rememberedEmail) {
    return { email: rememberedEmail, password: "", rememberMe: true };
  }
  return { email: "", password: "", rememberMe: false };
}

function validate(values: LoginPayload): FieldErrors<LoginPayload> {
  return {
    email: validateEmail(values.email),
    password: values.password ? undefined : "Le mot de passe est obligatoire.",
  };
}

export function LoginForm() {
  const navigate = useNavigate();
  const navigateWithTransition = usePageTransition();
  const [initialValues] = useState(getInitialValues);
  const { values, errors, serverError, isSubmitting, handleChange, submit } =
    useForm(initialValues, validate);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(async (formValues) => {
      const email = normalizeEmail(formValues.email);

      try {
        const response = await login({ ...formValues, email });

        setRememberedEmail(email, formValues.rememberMe);

        if (response.requires2FA && response.userId) {
          const state: PendingAuthState = {
            userId: response.userId,
            email,
            rememberMe: formValues.rememberMe,
          };
          navigate(PATHS.twoFactor, { state });
          return;
        }

        if (response.token) setToken(response.token, formValues.rememberMe);
        navigateWithTransition(PATHS.home);
      } catch (error) {
      if (isApiError(error, 403)) {
        const message = error.message.toLowerCase();

        if (
          message.includes("suspendu") ||
          message.includes("banni")
        ) {
          throw error;
        }

        if (
          message.includes("vérifier") ||
          message.includes("verification") ||
          message.includes("non vérifiée")
        ) {
          const state: PendingAuthState = { email };
          navigate(PATHS.emailVerification, { state });
          return;
        }
      }

      throw error;
    }
    });
  };

  return (
    <div className="auth-stack">
      <AuthCard title="Connexion">
        <form
          className="auth-form"
          onSubmit={handleSubmit}
          noValidate
          aria-label="Formulaire de connexion"
          aria-busy={isSubmitting}
        >
          <AuthField
            label="ADRESSE EMAIL"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="••••••••"
            maxLength={320}
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />

          <AuthField
            label="MOT DE PASSE"
            name="password"
            isPassword
            autoComplete="current-password"
            placeholder="••••••••"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />

          <div className="auth-options-row">
            <label className="auth-checkbox auth-checkbox--compact">
              <input
                name="rememberMe"
                type="checkbox"
                checked={values.rememberMe}
                onChange={handleChange}
                className="auth-checkbox__input"
              />
              <span className="auth-checkbox__text">Se souvenir de moi</span>
            </label>

            <a
              href={PATHS.forgotPassword}
              className="auth-forgot-link"
              onClick={(event) => {
                event.preventDefault();
                navigateWithTransition(PATHS.forgotPassword);
              }}
            >
              Mot de passe oublié ?
            </a>
          </div>

          {serverError && (
            <p className="auth-server-error" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" className="auth-submit" disabled={isSubmitting}>
            {isSubmitting ? "Connexion en cours…" : "Se connecter"}
          </button>
        </form>
      </AuthCard>

      <aside className="auth-switch-box" aria-label="Création de compte">
        <p className="auth-switch-box__text">
          Vous n&apos;avez pas encore de compte ?
        </p>
        <button
          type="button"
          className="auth-secondary-btn"
          onClick={() => navigateWithTransition(PATHS.register)}
        >
          Créer un compte
        </button>
      </aside>
    </div>
  );
}
