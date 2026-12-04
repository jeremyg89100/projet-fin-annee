
import { Link } from 'react-router-dom'
import coeur from '../assets/coeur.svg'

type CarteProduitProps = {
  id: string
  nom: string
  prix: string
  likes: string
}

export default function CarteProduit({
  id,
  nom,
  prix,
  likes,
}: CarteProduitProps) {
  return (
    <Link to={`/produit/${id}`} className="produit">
      <div className="produit__image">
        <span className="produit__likes">
          <img src={coeur} width={22} height={20} alt="" />
          {likes}
        </span>
      </div>

      <p className="produit__infos">
        <span className="produit__nom">{nom}</span>
        <span className="produit__prix">{prix}</span>
      </p>
    </Link>
  )
}
