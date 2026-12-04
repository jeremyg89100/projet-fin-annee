import { useEffect, useRef, useState } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { GearLoaderOverlay } from './components/GearLoaderOverlay';
import Layout from './components/Layout';
import Accueil from './pages/Accueil';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import Produits from './pages/Produits';
import ProduitDetail from './pages/ProduitDetail';
import Panier from './pages/Panier';
import Chat from './pages/Chat';
import Contact from './pages/Contact';
import Commande from './pages/Commande';
import Calendrier from './pages/Calendrier';
import Confidentialite from './pages/Confidentialite';
import Admin from './pages/Admin';
import AdminAjoutProduit from './pages/AdminAjoutProduit';
import AdminUtilisateurs from './pages/AdminUtilisateurs';
import AdminCommandes from './pages/AdminCommandes';
import EditerProduit from './pages/EditerProduit';
import './styles/commun.css';
import './styles/accueil.css';
import './styles/FrontAuthTest.css';
import VerificationEmail from './pages/VerificationEmail';
import MonCompte from './pages/MonCompte';
import CodeA2F from './pages/CodeA2F';
import MotDePasseOublie from './pages/MotDePasseOublie';
import ResetPassword from './pages/ResetPassword';
import Verification2FA from './pages/Verification2FA';
import VerifyEmail from "./pages/VerifyEmail";

// Durée du changement de page (échange au milieu du fondu, fin de l'overlay à 480ms)
const SWAP_DELAY_MS = 220;
const TOTAL_TRANSITION_MS = 480;

const TRANSITION_LABELS: Record<string, string> = {
  '/': 'Retour à la colonie...',
  '/connexion': 'Accès aux portes de la colonie...',
  '/inscription': 'Ouverture du registre...',
};

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState(TRANSITION_LABELS['/']);

  // Refs pour nettoyer les timers si l'utilisateur change vite de page ou quitte le composant
  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  // Lance l'overlay à rouages, change la vue au moment où l'écran est couvert, puis masque l'overlay
  const navigateTo = (chemin: string) => {
    if (isTransitioning || chemin === location.pathname) return;

    if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);

    setTransitionLabel(TRANSITION_LABELS[chemin] ?? 'Chargement...');
    setIsTransitioning(true);

    swapTimerRef.current = window.setTimeout(() => {
      navigate(chemin);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, SWAP_DELAY_MS);

    endTimerRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
    }, TOTAL_TRANSITION_MS);
  };

  return (
    <>
      <GearLoaderOverlay visible={isTransitioning} label={transitionLabel} />

      <div key={location.pathname} className="colony-page-enter">
        <Routes>
          <Route
            path="/connexion"
            element={
              <LoginPage
                onNavigateToHome={() => navigateTo('/')}
                onNavigateToRegister={() => navigateTo('/inscription')}
                onForgotPassword={() => navigateTo('/mot-de-passe-oublie')}
              />
            }
          />
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route
            path="/inscription"
            element={
              <RegisterPage
                onNavigateToHome={() => navigateTo('/')}
                onNavigateToLogin={() => navigateTo('/connexion')}
              />
            }
          />

          <Route element={<Layout />}>
            <Route
              path="/"
              element={
                <Accueil
                  onNavigateToLogin={() => navigateTo('/connexion')}
                  onNavigateToRegister={() => navigateTo('/inscription')}
                />
              }
            />
            <Route path="/verification" element={<VerificationEmail />} />
            <Route path="/code-a2f" element={<CodeA2F />} />
            <Route path="/compte" element={<MonCompte />} />
            <Route path="/dashboard" element={<MonCompte />} />
            <Route path="/verification-email" element={<VerificationEmail />} />
            <Route path="/verify-2fa" element={<VerifyEmail />} />
            <Route path="/verification-2fa" element={<Verification2FA />} />
            <Route path="/produits" element={<Produits />} />
            <Route path="/produit/:productId" element={<ProduitDetail />} />
            <Route path="/produits/:productId/edit" element={<EditerProduit />}/>
            <Route path="/panier" element={<Panier />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/calendrier" element={<Calendrier />} />
            <Route path="/confidentialite" element={<Confidentialite />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/produits/ajouter" element={<AdminAjoutProduit />} />
            <Route path="/admin/utilisateurs" element={<AdminUtilisateurs />} />
            <Route path="/admin/commandes" element={<AdminCommandes />} />
            <Route path="/commande/:id" element={<Commande />} />
          </Route>
        </Routes>
      </div>
    </>
  );
}

export default App;