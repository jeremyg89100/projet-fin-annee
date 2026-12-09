import { Cog } from 'lucide-react';
import { useState } from 'react';
import '../../styles/components/product-image.css';
import { getProductImageSources } from '../../utils/productImages';

type ProductImageProps = {
  name: string;
  imageUrl?: string | null;
  className?: string;
};

export function ProductImage({ name, imageUrl, className = '' }: ProductImageProps) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const source = getProductImageSources(name, imageUrl).find(
    (candidate) => !failedSources.includes(candidate),
  );

  if (!source) {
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
      onError={() => setFailedSources((previous) => [...previous, source])}
    />
  );
}