import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import MainLayout from '../components/layout/MainLayout';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoadingFallback from '../components/common/LoadingFallback';
import { GuestRoute, ProtectedRoute, RoleRoute } from './RouteGuards';

const HomePage = lazy(() => import('../pages/HomePage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));
const DashboardHomePage = lazy(() => import('../pages/DashboardHomePage'));
const ProfileSettingsPage = lazy(() => import('../pages/ProfileSettingsPage'));
const MyPetsPage = lazy(() => import('../pages/MyPetsPage'));
const PetDetailPage = lazy(() => import('../pages/PetDetailPage'));
const CarePlannerPage = lazy(() => import('../pages/CarePlannerPage'));
const CareGuidePage = lazy(() => import('../pages/CareGuidePage'));
const VetFinderPage = lazy(() => import('../pages/VetFinderPage'));
const ClinicDetailPage = lazy(() => import('../pages/ClinicDetailPage'));
const MyAppointmentsPage = lazy(() => import('../pages/MyAppointmentsPage'));
const VetConsolePage = lazy(() => import('../pages/VetConsolePage'));
const EmergencyPage = lazy(() => import('../pages/EmergencyPage'));
const RescueCasesPage = lazy(() => import('../pages/RescueCasesPage'));
const RescueReportPage = lazy(() => import('../pages/RescueReportPage'));
const RescueDetailPage = lazy(() => import('../pages/RescueDetailPage'));
const LostFoundPage = lazy(() => import('../pages/LostFoundPage'));
const LostFoundDetailPage = lazy(() => import('../pages/LostFoundDetailPage'));
const AdoptionPage = lazy(() => import('../pages/AdoptionPage'));
const AdoptionDetailPage = lazy(() => import('../pages/AdoptionDetailPage'));
const DonatePage = lazy(() => import('../pages/DonatePage'));
const CampaignDetailPage = lazy(() => import('../pages/CampaignDetailPage'));
const DonationHistoryPage = lazy(() => import('../pages/DonationHistoryPage'));
const VolunteerPage = lazy(() => import('../pages/VolunteerPage'));
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const DesignSystemPage = import.meta.env.DEV
  ? lazy(() => import('../pages/DesignSystemPage'))
  : null;

const RedirectRescuesToRescue = () => {
  const { id } = useParams();
  return <Navigate to={`/rescue/${id}`} replace />;
};

const ROUTE_TITLES = [
  ['/dashboard/admin', 'Admin Console'],
  ['/dashboard/profile', 'Profile & Settings'],
  ['/dashboard', 'Dashboard'],
  ['/pets', 'My Pets'],
  ['/care-planner', 'Care Planner'],
  ['/care-guide', 'Care Guides'],
  ['/vets', 'Veterinary Finder'],
  ['/appointments', 'My Appointments'],
  ['/vet-console', 'Vet Console'],
  ['/emergency', 'Emergency Assistance'],
  ['/rescue/report', 'Report a Stray'],
  ['/rescue', 'Rescue Cases'],
  ['/lost-found', 'Lost & Found Matcher'],
  ['/adoption', 'Adoption & Foster'],
  ['/donations/history', 'Donation History'],
  ['/donate', 'Donate & Sponsor'],
  ['/volunteer', 'Volunteer Hub'],
  ['/notifications', 'Notifications'],
  ['/login', 'Log In'],
  ['/register', 'Sign Up'],
  ['/forgot-password', 'Forgot Password'],
  ['/design-system', 'Design System'],
];

const AppRoutes = () => {
  const location = useLocation();

  useEffect(() => {
    const match = ROUTE_TITLES.find(([prefix]) =>
      location.pathname.startsWith(prefix)
    );
    document.title = match
      ? `${match[1]} · PawConnect`
      : 'PawConnect – Pet Welfare & Care System';
  }, [location.pathname]);

  return (
    <Suspense fallback={<LoadingFallback />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Guest-only Auth Routes */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route
              path="/reset-password/:token"
              element={<ResetPasswordPage />}
            />
          </Route>

          {/* Protected Dashboard Shell */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardHomePage />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
              <Route
                path="admin"
                element={
                  <RoleRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </RoleRoute>
                }
              />
            </Route>
            <Route
              path="/profile"
              element={<Navigate to="/dashboard/profile" replace />}
            />
          </Route>

          {/* Public & Module Routes inside MainLayout */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/care-guide" element={<CareGuidePage />} />
            <Route path="/vets" element={<VetFinderPage />} />
            <Route path="/vets/:id" element={<ClinicDetailPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
            <Route path="/rescue" element={<RescueCasesPage />} />
            <Route path="/rescues/:id" element={<RedirectRescuesToRescue />} />
            <Route path="/rescue/:id" element={<RescueDetailPage />} />
            <Route path="/lost-found" element={<LostFoundPage />} />
            <Route path="/lost-found/:id" element={<LostFoundDetailPage />} />
            <Route path="/adoption" element={<AdoptionPage />} />
            <Route path="/adoption/:id" element={<AdoptionDetailPage />} />
            <Route path="/donate" element={<DonatePage />} />
            <Route path="/donate/:id" element={<CampaignDetailPage />} />
            <Route path="/volunteer" element={<VolunteerPage />} />

            {/* Protected Pet Profile, Care, Rescue Report, Donation History & Appointment Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/pets" element={<MyPetsPage />} />
              <Route path="/pets/:id" element={<PetDetailPage />} />
              <Route path="/care-planner" element={<CarePlannerPage />} />
              <Route path="/appointments" element={<MyAppointmentsPage />} />
              <Route path="/rescue/report" element={<RescueReportPage />} />
              <Route path="/donations/history" element={<DonationHistoryPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* Vet & Admin Clinic Console */}
            <Route
              element={<RoleRoute allowedRoles={['vet', 'admin']} />}
            >
              <Route path="/vet-console" element={<VetConsolePage />} />
            </Route>

            {DesignSystemPage && (
              <Route path="/design-system" element={<DesignSystemPage />} />
            )}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
};

export default AppRoutes;
