import { Link } from "react-router-dom";
import { productPath } from "../../routes/paths";
import type { PriceTrend } from "../../types/product";
import { LikeButton } from "./LikeButton";
import { PriceTrendArrow } from "./PriceTrendArrow";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  id: string;
  name: string;
  price: string;
  imageUrl?: string | null;
  /** Nombre de likes ; pas de bouton like si absent. */
  likes?: number | null;
  trend?: PriceTrend | null;
}

export function ProductCard({
  id,
  name,
  price,
  imageUrl = null,
  likes = null,
  trend = null,
}: ProductCardProps) {
  return (
    <div className="produit">
      <Link to={productPath(id)} className="produit__lien" title={name}>
        <div className="produit__image">
          <ProductImage name={name} imageUrl={imageUrl} />
        </div>
        <span className="produit__nom">{name}</span>
      </Link>

      <div className="produit__ligne">
        <Link
          to={productPath(id)}
          className="produit__prix prix-tendance"
          tabIndex={-1}
        >
          {price}
          <PriceTrendArrow trend={trend} />
        </Link>

        {likes !== null && <LikeButton productId={id} initialCount={likes} />}
      </div>
    </div>
  );
}
