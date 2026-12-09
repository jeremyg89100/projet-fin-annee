import { Cog } from 'lucide-react';
import { useState } from 'react';
import '../../styles/components/product-image.css';
import { getProductImageUrl } from '../../utils/productImages';

type ProductImageProps = {
  name: string;
  imageUrl?: string | null;
  className?: string;
};

export function ProductImage({ name, imageUrl, className = '' }: ProductImageProps) {
  const source = getProductImageUrl(name, imageUrl);
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (!source || source === failedSource) {
    return (
      <div className={`product-image product-image--vide ${className}`} role="img" aria-label={name}>
        <Cog className="product-image__rouage" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      className={`product-image ${className}`}
      src={source}
      alt={name}
      loading="lazy"
      onError={() => setFailedSource(source)}
    />
  );
}
