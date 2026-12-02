import { useState } from 'react'
import '../styles/calendrier.css'

type Evenement = { nom: string; description: string }

const evenements: Record<string, Evenement[]> = {
  '2026-12-02': [{ nom: "Nom de l'évent", description: 'Description' }],
  '2026-12-14': [{ nom: "Nom de l'évent", description: 'Description' }],
  '2026-12-18': [{ nom: "Nom de l'évent", description: 'Description' }],
}

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const JOURS_LONGS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const cle = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function joursDuMois(annee: number, mois: number): Date[] {
  const premier = new Date(annee, mois, 1)
  const decalage = (premier.getDay() + 6) % 7
  const dernier = new Date(annee, mois + 1, 0).getDate()
  const jours: Date[] = []
  for (let i = decalage; i > 0; i--) jours.push(new Date(annee, mois, 1 - i))
  for (let j = 1; j <= dernier; j++) jours.push(new Date(annee, mois, j))
  return jours
}

export default function Calendrier() {
  const [annee, setAnnee] = useState(2026)
  const [mois, setMois] = useState(11)
  const [selection, setSelection] = useState(new Date(2026, 11, 2))

  const changerMois = (delta: number) => {
    const d = new Date(annee, mois + delta, 1)
    setAnnee(d.getFullYear())
    setMois(d.getMonth())
  }

  const jours = joursDuMois(annee, mois)
  const evenementsDuJour = evenements[cle(selection)] ?? []

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Journal de bord</p>
        <h1 className="titre-page">Agenda</h1>
      </div>

      <div className="contenu calendrier">
        <section className="calendrier__mois" aria-label={`${MOIS[mois]} ${annee}`}>
          <div className="calendrier__navigation">
            <button type="button" className="calendrier__fleche" aria-label="Mois précédent" onClick={() => changerMois(-1)}>‹</button>
            <h2 className="calendrier__titre-mois">{MOIS[mois]}</h2>
            <button type="button" className="calendrier__fleche" aria-label="Mois suivant" onClick={() => changerMois(1)}>›</button>
          </div>

          <div className="calendrier__grille">
            {jours.map((d) => {
              const horsMois = d.getMonth() !== mois
              const nb = evenements[cle(d)]?.length ?? 0
              const actif = cle(d) === cle(selection)
              const classes = [
                'calendrier__jour',
                horsMois ? 'calendrier__jour--hors' : '',
                actif ? 'calendrier__jour--actif' : '',
              ].join(' ')
              return (
                <button key={cle(d)} type="button" className={classes} onClick={() => setSelection(d)}>
                  <span className="calendrier__nom-jour">{JOURS[(d.getDay() + 6) % 7]}</span>
                  <span className="calendrier__num">{d.getDate()}</span>
                  {nb > 0 && <span className="calendrier__badge" aria-label={`${nb} évènement`}>{nb}</span>}
                </button>
              )
            })}
          </div>
        </section>

        <aside className="carte calendrier__details" aria-live="polite">
          <h2 className="titre-carte">
            {JOURS_LONGS[selection.getDay()]} {selection.getDate()} {MOIS[selection.getMonth()]}
          </h2>
          <p className="calendrier__sous-titre">Nouveaux évènements</p>
          {evenementsDuJour.length === 0 && <p className="calendrier__aucun">Aucun évènement ce jour-là.</p>}
          {evenementsDuJour.map((ev, i) => (
            <article key={i} className="calendrier__evenement">
              <h3>{ev.nom}</h3>
              <p>{ev.description}</p>
            </article>
          ))}
        </aside>
      </div>
    </main>
  )
}
