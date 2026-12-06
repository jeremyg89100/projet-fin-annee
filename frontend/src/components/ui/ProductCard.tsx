import { Link } from 'react-router-dom';
import heart from '../../assets/heart.svg';
import { productPath } from '../../routes/paths';

interface ProductCardProps {
  id: string;
  name: string;
  price: string;
  likes: string;
}

export function ProductCard({ id, name, price, likes }: ProductCardProps) {
  return (
    <Link to={productPath(id)} className="produit">
      <div className="produit__image">
        <span className="produit__likes">
          <img src={heart} width={22} height={20} alt="" />
          {likes}
        </span>
      </div>

      <p className="produit__infos">
        <span className="produit__nom">{name}</span>
        <span className="produit__prix">{price}</span>
      </p>
    </Link>
  );
}
