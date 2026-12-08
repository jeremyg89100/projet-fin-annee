import arrow from '../../assets/arrow-right.svg';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Pagination circulaire : après la dernière page, on revient à la première. */
export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const previousPage = currentPage === 1 ? totalPages : currentPage - 1;
  const nextPage = currentPage === totalPages ? 1 : currentPage + 1;

  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" aria-label="Page précédente" onClick={() => onPageChange(previousPage)}>
        <img src={arrow} width={50} height={50} alt="" style={{ transform: 'rotate(180deg)' }} />
      </button>

      <p>
        Page {currentPage}/{totalPages}
      </p>

      <button type="button" aria-label="Page suivante" onClick={() => onPageChange(nextPage)}>
        <img src={arrow} width={50} height={50} alt="" />
      </button>
    </nav>
  );
}
