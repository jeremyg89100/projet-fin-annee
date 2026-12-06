import { useId, type ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  children: ReactNode;
}

/** Carte cuivrée à rivets des formulaires d'authentification. */
export function AuthCard({ title, children }: AuthCardProps) {
  const titleId = useId();

  return (
    <section className="auth-card" aria-labelledby={titleId}>
      <span className="auth-card__rivet auth-card__rivet--tl" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--tr" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--bl" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--br" aria-hidden="true" />

      <div className="auth-card__header">
        <div className="auth-card__heading">
          <span className="auth-card__line" aria-hidden="true" />
          <h2 id={titleId} className="auth-card__title">
            {title}
          </h2>
          <span className="auth-card__line" aria-hidden="true" />
        </div>
      </div>

      {children}
    </section>
  );
}
