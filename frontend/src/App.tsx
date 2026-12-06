import { PageTransitionProvider } from './components/layout/PageTransitionProvider';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <PageTransitionProvider>
      <AppRoutes />
    </PageTransitionProvider>
  );
}
