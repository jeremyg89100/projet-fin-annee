import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '../../api/client';
import { toggleProductLike } from '../../api/likeApi';
import { PATHS } from '../../routes/paths';
import { formatCompactNumber } from '../../utils/format';

interface LikeButtonProps {
  productId: string;
  initialCount: number;
  /** Inconnu tant que le backend ne dit pas si l'utilisateur a déjà aimé le produit. */
  initialLiked?: boolean;
}

/** Cœur cliquable avec le nombre de likes ; redirige vers la connexion si l'utilisateur n'est pas connecté. */
export function LikeButton({ productId, initialCount, initialLiked = false }: LikeButtonProps) {
  const navigate = useNavigate();
  const [count, setCount] = useState(initialCount);
  const [isLiked, setIsLiked] = useState(initialLiked);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    if (isPending) return;
    setIsPending(true);
    setError(null);
    try {
      const result = await toggleProductLike(productId);
      setIsLiked(result.liked);
      setCount(result.likesCount);
    } catch (likeError) {
      if (isApiError(likeError, 401)) {
        navigate(PATHS.login);
        return;
      }
      setError(likeError instanceof Error ? likeError.message : 'Like impossible pour le moment.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <button
      type="button"
      className={`bouton-like ${isLiked ? 'bouton-like--actif' : ''}`}
      onClick={() => void handleClick()}
      disabled={isPending}
      aria-pressed={isLiked}
      aria-label={`${isLiked ? 'Retirer mon like' : "J'aime"} (${count} j'aime)`}
      title={error ?? undefined}
    >
      <Heart size={15} strokeWidth={2.2} fill={isLiked ? 'currentColor' : 'none'} aria-hidden="true" />
      {formatCompactNumber(count)}
    </button>
  );
}
