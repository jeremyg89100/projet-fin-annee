
import fleche from '../assets/fleche-droite.svg'

type PaginationProps = {
  total: number
  pageActuelle: number
  onChange: (page: number) => void
}

export default function Pagination({
  total,
  pageActuelle,
  onChange,
}: PaginationProps) {
  if (total <= 1) return null

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        aria-label="Page précédente"
        onClick={() =>
          onChange(pageActuelle === 1 ? total : pageActuelle - 1)
        }
      >
        <img
          src={fleche}
          width={50}
          height={50}
          alt=""
          style={{ transform: 'rotate(180deg)' }}
        />
      </button>

      <p>Page {pageActuelle}/{total}</p>

      <button
        type="button"
        aria-label="Page suivante"
        onClick={() =>
          onChange(pageActuelle === total ? 1 : pageActuelle + 1)
        }
      >
        <img src={fleche} width={50} height={50} alt="" />
      </button>
    </nav>
  )
}
