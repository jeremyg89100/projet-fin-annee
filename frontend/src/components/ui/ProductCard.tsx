import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { productPath } from '../../routes/paths';

interface ProductCardProps {
  id: string;
  name: string;
  price: string;
  likes: string;
  liked?: boolean;
  isLikePending?: boolean;
  onToggleLike?: () => void;
}

export function ProductCard({
  id,
  name,
  price,
  likes,
  liked = false,
  isLikePending = false,
  onToggleLike,
}: ProductCardProps) {
  const handleLikeClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onToggleLike?.();
  };

  return (
    <Link to={productPath(id)} className="produit">
      <div className="produit__image">
        <button
          type="button"
          className={`produit__likes${liked ? ' produit__likes--actif' : ''}`}
          aria-pressed={liked}
          aria-label={liked ? `Retirer le like de ${name}` : `Liker ${name}`}
          disabled={isLikePending}
          onClick={handleLikeClick}
        >
          <span className="produit__likes-coeur" aria-hidden="true" />
          <span className="produit__likes-compteur">{likes}</span>
        </button>
      </div>

      <p className="produit__infos">
        <span className="produit__nom">{name}</span>
        <span className="produit__prix">{price}</span>
      </p>
    </Link>
  );
}