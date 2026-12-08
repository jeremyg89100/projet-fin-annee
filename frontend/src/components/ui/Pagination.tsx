import arrow from '../../assets/arrow-right.svg';
import '../../styles/components/pagination.css';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/**
 * Pagination horizontale : flèche gauche, « Page x/y », flèche droite.
 * Une flèche n'est affichée que si elle mène quelque part (pas de gauche sur la 1re page, pas de droite sur la dernière).
 */
export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav className="pagination-nav" aria-label="Pagination">
      {hasPrevious ? (
        <button
          type="button"
          className="pagination-nav__fleche pagination-nav__fleche--precedente"
          aria-label="Page précédente"
          onClick={() => onPageChange(currentPage - 1)}
        >
          <img src={arrow} width={44} height={44} alt="" />
        </button>
      ) : (
        <span className="pagination-nav__vide" aria-hidden="true" />
      )}

      <p className="pagination-nav__page" aria-current="page">
        Page {currentPage}/{totalPages}
      </p>

      {hasNext ? (
        <button
          type="button"
          className="pagination-nav__fleche pagination-nav__fleche--suivante"
          aria-label="Page suivante"
          onClick={() => onPageChange(currentPage + 1)}
        >
          <img src={arrow} width={44} height={44} alt="" />
        </button>
      ) : (
        <span className="pagination-nav__vide" aria-hidden="true" />
      )}
    </nav>
  );
}