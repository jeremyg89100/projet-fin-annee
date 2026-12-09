import { Route, Routes, useLocation } from 'react-router-dom';
import { RequireRole } from '../components/auth/RequireRole';
import { SiteLayout } from '../components/layout/SiteLayout';
import { CalendarPage } from '../pages/CalendarPage';
import { CartPage } from '../pages/CartPage';
import { ChatPage } from '../pages/ChatPage';
import { ContactPage } from '../pages/ContactPage';
import { HomePage } from '../pages/HomePage';
import { OrderPage } from '../pages/OrderPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { AccountPage } from '../pages/account/AccountPage';
import { AdminAddProductPage } from '../pages/admin/AdminAddProductPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminLogsPage } from '../pages/admin/AdminLogsPage';
import { AdminRequestsPage } from '../pages/admin/AdminRequestPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminLogDetailPage } from '../pages/admin/AdminLogDetailPage';
import { EmailVerificationPage } from '../pages/auth/EmailVerificationPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { TwoFactorPage } from '../pages/auth/TwoFactorPage';
import { ProductDetailPage } from '../pages/products/ProductDetailPage';
import { ProductEditPage } from '../pages/products/ProductEditPage';
import { ProductsPage } from '../pages/products/ProductsPage';
import { LEGACY_PATHS, PATHS } from './paths';
import { CheckoutCancelPage } from "../pages/CheckoutCancelPage";
import { CheckoutSuccessPage } from "../pages/CheckoutSuccessPage";
<<<<<<< HEAD
=======
import { OrdersPage } from "../pages/OrdersPage";
import { EditorDashboardPage } from "../pages/editor/EditorDashboardPage";
import { CreatePollPage } from "../pages/polls/CreatePollPage";
import { CommunityPollsPage } from "../pages/polls/CommunityPollsPage";
import { PollVotePage } from "../pages/polls/PollVotePage";
import { PollResultsPage } from "../pages/polls/PollResultsPage";
>>>>>>> 45bd4a8f3e1b93c676dff215b79173e0827a4616

export function AppRoutes() {
  const location = useLocation();

  return (
    // La clé relance l'animation d'entrée à chaque changement de page.
    <div key={location.pathname} className="colony-page-enter">
      <Routes>
        {/* Pages d'authentification plein écran (sans en-tête du site) */}
        <Route path={PATHS.login} element={<LoginPage />} />
        <Route path={PATHS.register} element={<RegisterPage />} />
        <Route path={PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={PATHS.resetPassword} element={<ResetPasswordPage />} />

        <Route element={<SiteLayout />}>
          <Route path={PATHS.home} element={<HomePage />} />

          <Route
            path={PATHS.emailVerification}
            element={<EmailVerificationPage />}
          />
          <Route
            path={PATHS.emailVerificationLink}
            element={<EmailVerificationPage />}
          />
          <Route
            path={LEGACY_PATHS.emailVerification}
            element={<EmailVerificationPage />}
          />
          <Route path={PATHS.twoFactor} element={<TwoFactorPage />} />
          <Route path={LEGACY_PATHS.twoFactor} element={<TwoFactorPage />} />

          <Route path={PATHS.account} element={<AccountPage />} />
          <Route path={PATHS.dashboard} element={<AccountPage />} />

          <Route path={PATHS.products} element={<ProductsPage />} />
          <Route path={PATHS.product} element={<ProductDetailPage />} />
          <Route path={PATHS.productEdit} element={<ProductEditPage />} />
          <Route path={PATHS.cart} element={<CartPage />} />
          <Route
            path={PATHS.checkoutSuccess}
            element={<CheckoutSuccessPage />}
          />
          <Route path={PATHS.checkoutCancel} element={<CheckoutCancelPage />} />
          <Route path={PATHS.order} element={<OrderPage />} />

          <Route path={PATHS.chat} element={<ChatPage />} />
          <Route path={PATHS.contact} element={<ContactPage />} />
          <Route path={PATHS.calendar} element={<CalendarPage />} />
          <Route path={PATHS.privacy} element={<PrivacyPage />} />

<<<<<<< HEAD
          {/* Administration : réservée aux administrateurs et aux éditeurs */}
          <Route element={<RequireRole roles={['ADMIN', 'EDITOR']} />}>
            <Route path={PATHS.admin} element={<AdminDashboardPage />} />
            <Route path={PATHS.adminAddProduct} element={<AdminAddProductPage />} />
            <Route path={PATHS.adminUsers} element={<AdminUsersPage />} />
            <Route path={PATHS.adminOrders} element={<AdminOrdersPage />} />
            <Route path={PATHS.adminRequests} element={<AdminRequestsPage />} />
            <Route path={PATHS.adminLogs} element={<AdminLogsPage />} />
            <Route path={PATHS.adminLog} element={<AdminLogDetailPage />} />
          </Route>
=======
          <Route path={PATHS.admin} element={<AdminDashboardPage />} />
          <Route
            path={PATHS.adminAddProduct}
            element={<AdminAddProductPage />}
          />
          <Route path={PATHS.adminUsers} element={<AdminUsersPage />} />
          <Route path={PATHS.adminOrders} element={<AdminOrdersPage />} />
          <Route path={PATHS.adminRequests} element={<AdminRequestsPage />} />
          <Route path={PATHS.adminLogs} element={<AdminLogsPage />} />
          <Route path={PATHS.adminLog} element={<AdminLogDetailPage />} />

          <Route path={PATHS.editor} element={<EditorDashboardPage />} />

          <Route path={PATHS.polls} element={<CommunityPollsPage />}/>
          <Route path={PATHS.adminCreatePoll} element={ <CreatePollPage />}/>
          <Route path={PATHS.pollDetail} element={<PollVotePage />} />
          <Route path={PATHS.pollResults} element={<PollResultsPage />}/>
>>>>>>> 45bd4a8f3e1b93c676dff215b79173e0827a4616
        </Route>
      </Routes>
    </div>
  );
}
