import { Outlet, useLocation } from 'react-router-dom';
import PublicNavbar from './PublicNavbar';
import Footer from './Footer';
import AppShell from './AppShell';
import { useAuth } from '../../hooks/useAuth';
import ScrollProgress from '../fx/ScrollProgress';
import { useScrollTop } from '../../hooks/useScrollTop';

const MainLayout = () => {
  useScrollTop();
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  // Keep landing page (/) using public hero header, while authenticated inner pages use the unified AppShell
  if (isAuthenticated && location.pathname !== '/') {
    return <AppShell showFooter={false} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink-900">
      <ScrollProgress />
      <PublicNavbar />
      <main className="bg-paw-pattern flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
