import { MotionConfig } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary';
import OfflineBanner from './components/common/OfflineBanner';
import { PawToaster } from './components/ui/Toast';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './routes/AppRoutes';
import MapsWarmup from './components/common/MapsWarmup';

const App = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <NotificationProvider>
              <OfflineBanner />
              <PawToaster />
              <AppRoutes />
              <MapsWarmup />
            </NotificationProvider>
          </AuthProvider>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
