import { RegisterForm } from '../../components/auth/RegisterForm';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { GearIcon } from '../../components/ui/GearIcon';
import { PATHS } from '../../routes/paths';

export function RegisterPage() {
  return (
    <AuthLayout
      withFooter
      menuItems={[
        { label: 'Accueil', to: PATHS.home },
        { label: 'Se connecter', to: PATHS.login },
      ]}
      hero={
        <div className="colony-hero">
          <div className="colony-hero__content">
            <p className="colony-hero__eyebrow">LE DERNIER REFUGE</p>
            <h1 className="colony-hero__title">
              Rejoindre
              <br />
              la colonie.
            </h1>
            <p className="colony-hero__subtitle">
              Inscris-toi au registre pour accéder à la boutique et suivre tes commandes.
            </p>
          </div>

          <div className="colony-hero__gears" aria-hidden="true">
            <GearIcon variant="main" className="colony-hero__gear colony-hero__gear--main" />
            <GearIcon variant="right" className="colony-hero__gear colony-hero__gear--small" />
          </div>
        </div>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
