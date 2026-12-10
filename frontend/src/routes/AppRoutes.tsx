import { Route, Routes, useLocation } from "react-router-dom";
import { RequireRole } from "../components/auth/RequireRole";
import { SiteLayout } from "../components/layout/SiteLayout";
import { CalendarPage } from "../pages/CalendarPage";
import { CartPage } from "../pages/CartPage";
import { ChatPage } from "../pages/ChatPage";
import { CheckoutCancelPage } from "../pages/CheckoutCancelPage";
import { CheckoutSuccessPage } from "../pages/CheckoutSuccessPage";
import { ContactPage } from "../pages/ContactPage";
import { HomePage } from "../pages/HomePage";
import { OrderPage } from "../pages/OrderPage";
import { OrdersPage } from "../pages/OrdersPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { AccountPage } from "../pages/account/AccountPage";
import { AdminAddProductPage } from "../pages/admin/AdminAddProductPage";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import { AdminLogDetailPage } from "../pages/admin/AdminLogDetailPage";
import { AdminLogsPage } from "../pages/admin/AdminLogsPage";
import { AdminOrdersPage } from "../pages/admin/AdminOrdersPage";
import { AdminRequestsPage } from "../pages/admin/AdminRequestPage";
import { AdminUsersPage } from "../pages/admin/AdminUsersPage";
import { EmailVerificationPage } from "../pages/auth/EmailVerificationPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { TwoFactorPage } from "../pages/auth/TwoFactorPage";
import { EditorDashboardPage } from "../pages/editor/EditorDashboardPage";
import { CommunityPollsPage } from "../pages/polls/CommunityPollsPage";
import { CreatePollPage } from "../pages/polls/CreatePollPage";
import { PollResultsPage } from "../pages/polls/PollResultsPage";
import { PollVotePage } from "../pages/polls/PollVotePage";
import { ProductDetailPage } from "../pages/products/ProductDetailPage";
import { ProductEditPage } from "../pages/products/ProductEditPage";
import { ProductsPage } from "../pages/products/ProductsPage";
import { LEGACY_PATHS, PATHS } from "./paths";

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
          <Route path={PATHS.orders} element={<OrdersPage />} />
          <Route path={PATHS.order} element={<OrderPage />} />

          <Route path={PATHS.chat} element={<ChatPage />} />
          <Route path={PATHS.contact} element={<ContactPage />} />
          <Route path={PATHS.calendar} element={<CalendarPage />} />
          <Route path={PATHS.privacy} element={<PrivacyPage />} />

          <Route path={PATHS.polls} element={<CommunityPollsPage />} />
          <Route path={PATHS.pollDetail} element={<PollVotePage />} />
          <Route path={PATHS.pollResults} element={<PollResultsPage />} />

          {/* Administration et édition : réservées aux administrateurs et aux éditeurs */}
          {/* Édition : réservée aux administrateurs et aux éditeurs */}
          <Route element={<RequireRole roles={["ADMIN", "EDITOR"]} />}>
            <Route path={PATHS.editor} element={<EditorDashboardPage />} />
            <Route
              path={PATHS.adminAddProduct}
              element={<AdminAddProductPage />}
            />
          </Route>

          {/* Administration : réservée aux administrateurs */}
          <Route element={<RequireRole roles={["ADMIN"]} />}>
            <Route path={PATHS.admin} element={<AdminDashboardPage />} />
            <Route path={PATHS.adminUsers} element={<AdminUsersPage />} />
            <Route path={PATHS.adminOrders} element={<AdminOrdersPage />} />
            <Route path={PATHS.adminRequests} element={<AdminRequestsPage />} />
            <Route path={PATHS.adminLogs} element={<AdminLogsPage />} />
            <Route path={PATHS.adminLog} element={<AdminLogDetailPage />} />
            <Route path={PATHS.adminCreatePoll} element={<CreatePollPage />} />
          </Route>
        </Route>
      </Routes>
    </div>
  );
}
