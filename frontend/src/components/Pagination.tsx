import { useState } from 'react'
import fleche from '../assets/fleche-droite.svg'

type PaginationProps = {
  total: number
}

export default function Pagination({ total }: PaginationProps) {
  const [page, setPage] = useState(1)

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        aria-label="Page suivante"
        onClick={() => setPage(page === total ? 1 : page + 1)}
      >
        <img src={fleche} width={50} height={50} alt="" />
      </button>
      <p>Page {page}/{total}</p>
    </nav>
  )
}
