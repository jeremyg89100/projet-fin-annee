import CarteProduit from '../components/CarteProduit.tsx'
import Pagination from '../components/Pagination.tsx'
import rouage from '../assets/rouage.svg'
import '../styles/produits.css'

const produits = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, nom: 'Nom', prix: '$$$', likes: '9.3K' }))

export default function Produits() {
  return (
    <main className="contenu-page">
      <div className="entete-page">
        <img className="rouage-deco" src={rouage} width={160} height={160} alt="" />
        <h1 className="titre-page">Produits</h1>
      </div>

      <div className="contenu">
        <section className="produits__catalogue">
          <div className="produits__tri">
            <label htmlFor="tri" className="sr-only">Trier les produits</label>
            <select id="tri" defaultValue="">
              <option value="">Trier par :</option>
              <option value="recent">Plus récents</option>
              <option value="prix-asc">Prix croissant</option>
              <option value="prix-desc">Prix décroissant</option>
              <option value="populaires">Plus aimés</option>
            </select>
          </div>

          <div className="panneau rivete">
            <span className="rivets" aria-hidden="true" />
            <div className="grille-produits">
              {produits.map((p) => (
                <CarteProduit key={p.id} nom={p.nom} prix={p.prix} likes={p.likes} />
              ))}
            </div>
            <Pagination total={2} />
            <div className="produits__bas" />
          </div>
        </section>
      </div>
    </main>
  )
}
