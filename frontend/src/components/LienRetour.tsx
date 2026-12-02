import { Link } from 'react-router-dom'

type LienRetourProps = {
  vers: string
  texte: string
}

export default function LienRetour({ vers, texte }: LienRetourProps) {
  return (
    <Link to={vers} className="lien-retour">
      <span aria-hidden="true" className="lien-retour__fleche" />
      {texte}
    </Link>
  )
}