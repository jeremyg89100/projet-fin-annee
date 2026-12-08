import { Link } from 'react-router-dom';

interface BackLinkProps {
  to: string;
  label: string;
}

export function BackLink({ to, label }: BackLinkProps) {
  return (
    <Link to={to} className="lien-retour">
      <span aria-hidden="true" className="lien-retour__fleche" />
      {label}
    </Link>
  );
}
