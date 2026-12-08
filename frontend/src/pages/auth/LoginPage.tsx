import pressureGauge from '../../assets/pressure-gauge.svg';
import { LoginForm } from '../../components/auth/LoginForm';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { GearIcon } from '../../components/ui/GearIcon';
import { PATHS } from '../../routes/paths';

export function LoginPage() {
  return (
    <AuthLayout
      withFooter
      menuItems={[
        { label: 'Accueil', to: PATHS.home },
        { label: 'Créer un compte', to: PATHS.register },
      ]}
      hero={
        <div className="colony-hero colony-hero--login">
          <div className="colony-hero__content">
            <p className="colony-hero__eyebrow">LE DERNIER REFUGE</p>
            <h1 className="colony-hero__title">
              Bon retour,
              <br />
              survivant.
            </h1>
            <p className="colony-hero__subtitle">Identifie-toi pour franchir les portes de la colonie.</p>
          </div>

          <div className="colony-manometer" aria-hidden="true">
            <GearIcon variant="left" className="colony-manometer__gear-left" />
            <div className="colony-manometer__dial">
              <img src={pressureGauge} alt="" draggable={false} className="colony-manometer__img" />
              <span className="colony-manometer__label">ACCÈS</span>
            </div>
            <GearIcon variant="right" className="colony-manometer__gear-right" />
          </div>
        </div>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
