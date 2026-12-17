import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Ambulance,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCheck,
  ChevronRight,
  Heart,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PawPrint,
  Plus,
  Search,
  Settings,
  Siren,
  Stethoscope,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import ThemeToggle from '../common/ThemeToggle';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import CommandPalette from '../ui/CommandPalette';
import DropdownMenu from '../ui/DropdownMenu';
import Tooltip from '../ui/Tooltip';
import Footer from './Footer';
import { ROLE_LABELS } from '../../constants/theme';
import { COMMON_SIDEBAR_ITEMS, ROLE_SIDEBAR_ITEMS } from '../../data/roleDashboardConfig';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../hooks/useAuth';
import { useScrollTop } from '../../hooks/useScrollTop';
import { cn } from '../../utils/cn';
import { formatRelativeTime } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';
import { displayFirstName } from '../../utils/formatters';

const COMMUNITY_EXPLORE = [
  { to: '/pets', label: 'My Pets', icon: PawPrint },
  { to: '/vets', label: 'Find Vets', icon: Stethoscope },
  { to: '/rescue', label: 'Rescue Cases', icon: Ambulance },
  { to: '/lost-found', label: 'Lost & Found', icon: Search },
  { to: '/adoption', label: 'Adopt / Foster', icon: Heart },
  { to: '/donate', label: 'Donate', icon: HeartHandshake },
  { to: '/volunteer', label: 'Volunteer', icon: Users },
  { to: '/care-guide', label: 'Care Guide', icon: BookOpen },
];

const SEGMENT_LABELS = {
  dashboard: 'Dashboard',
  admin: 'Admin Analytics',
  profile: 'Profile & Settings',
  pets: 'My Pets',
  'care-planner': 'Care Planner',
  'care-guide': 'Care Guide',
  vets: 'Vet Clinics',
  appointments: 'Appointments',
  'vet-console': 'Vet Console',
  emergency: 'Emergency',
  rescue: 'Rescue Cases',
  report: 'Report a Stray',
  'lost-found': 'Lost & Found',
  adoption: 'Adoption & Foster',
  donate: 'Donate & Sponsor',
  donations: 'Donations',
  history: 'History',
  volunteer: 'Volunteer Hub',
  notifications: 'Notifications',
  'design-system': 'Design System',
};

// Only ONE sidebar item is highlighted: the one that matches the current page
// most closely. "/rescue/report" lights up "Submit Rescue Report", not also
// "Active Rescue Cases"; "/vets?emergency=1" lights up "24/7 Vet Clinics",
// not also "Find Vets".
const splitTo = (to = '') => {
  const [path, query = ''] = String(to).split('?');
  return { path, params: new URLSearchParams(query) };
};
const matchScore = (item, location) => {
  const { path, params } = splitTo(item.to);
  const exact = location.pathname === path;
  const inside = !item.end && path !== '/' && location.pathname.startsWith(`${path}/`);
  if (!exact && !inside) return 0;
  const here = new URLSearchParams(location.search);
  const keys = [...params.keys()];
  if (keys.some((k) => here.get(k) !== params.get(k))) return 0;
  // exact page beats a parent page; a matching filter beats no filter
  return path.length * 10 + (exact ? 5 : 0) + keys.length * 1000;
};

const SidebarLink = ({ item, collapsed, onNavigate, allLinks = [] }) => {
  const Icon = item.icon || LayoutDashboard;
  const location = useLocation();
  const myScore = matchScore(item, location);
  const bestScore = Math.max(0, ...allLinks.map((other) => matchScore(other, location)));
  const isActive = myScore > 0 && myScore === bestScore;
  const linkEl = (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={() => {
        return cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all',
          collapsed && 'justify-center px-2',
          isActive
            ? 'bg-brand-500 text-white shadow-soft-sm'
            : 'text-ink-700 hover:bg-surface-2 hover:text-ink-900'
        );
      }}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip content={item.label} side="right">
        <div className="w-full">{linkEl}</div>
      </Tooltip>
    );
  }
  return linkEl;
};

const SidebarContent = ({ user, collapsed, onNavigate, onLogout, onToggleCollapse }) => {
  const roleNav = ROLE_SIDEBAR_ITEMS[user?.role] || ROLE_SIDEBAR_ITEMS.owner;
  const usedPaths = new Set([...roleNav, ...COMMON_SIDEBAR_ITEMS].map((i) => i.to));
  const exploreNav = COMMUNITY_EXPLORE.filter((i) => !usedPaths.has(i.to));
  const allLinks = [...roleNav, ...exploreNav, ...COMMON_SIDEBAR_ITEMS];
  const avatarUrl = resolveMediaUrl(user?.avatar);

  return (
    <div className="flex h-full flex-col bg-surface">
      <div
        className={cn(
          'flex items-center border-b border-line py-4',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <BrandLogo compact={collapsed} showTagline={!collapsed} />
        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-ink-500 transition hover:bg-surface-2 hover:text-ink-900 lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {!collapsed ? (
        <div className="mx-3 mt-4 rounded-2xl border border-line bg-surface-2/70 p-3">
          <div className="flex items-center gap-2.5">
            <Avatar src={avatarUrl} name={user?.name} size="md" status="online" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-ink-900">
                {user?.name || 'Member'}
              </p>
              <Badge variant="brand" size="sm" className="mt-1">
                {ROLE_LABELS[user?.role] || user?.role}
              </Badge>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex justify-center">
          <Tooltip content={`${user?.name || 'Member'} (${ROLE_LABELS[user?.role] || user?.role})`} side="right">
            <div>
              <Avatar src={avatarUrl} name={user?.name} size="sm" status="online" />
            </div>
          </Tooltip>
        </div>
      )}

      <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        <div>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
              Core Care &amp; Role
            </p>
          )}
          <div className="space-y-1">
            {roleNav.map((item) => (
              <SidebarLink
                key={item.to}
                item={item}
                allLinks={allLinks}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>

        {exploreNav.length > 0 && (
          <div>
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
                Community &amp; Rescue
              </p>
            )}
            <div className="space-y-1">
              {exploreNav.map((item) => (
                <SidebarLink
                  key={item.to}
                  item={item}
                  allLinks={allLinks}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        )}

        <div>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
              Account
            </p>
          )}
          <div className="space-y-1">
            {COMMON_SIDEBAR_ITEMS.map((item) => (
              <SidebarLink
                key={item.to}
                item={item}
                allLinks={allLinks}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </nav>

      <div className="space-y-1.5 border-t border-line p-2.5">
        {onToggleCollapse && collapsed && (
          <Tooltip content="Expand sidebar" side="right">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl py-2.5 text-ink-500 transition hover:bg-surface-2 hover:text-ink-900"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </Tooltip>
        )}
        <Link
          to="/"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-2 hover:text-ink-900',
            collapsed && 'justify-center px-2'
          )}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Public Home</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold text-danger transition hover:bg-danger-50 dark:hover:bg-danger/15',
            collapsed && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );
};

const AppShell = ({ showFooter = false }) => {
  useScrollTop();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { notifications, unreadCount, overdueCount, markAsRead, markAllAsRead } =
    useNotifications();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('pawconnect_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('pawconnect_sidebar_collapsed', String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

   const handleLogout = () => {
    // Go to the Home page first (FR-AUTH-10), then clear the session.
    navigate('/', { replace: true });
    logout();
  };

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    const list = [{ label: 'Home', to: '/' }];
    let acc = '';
    parts.forEach((seg, idx) => {
      acc += `/${seg}`;
      const isId = /^[a-f\d]{24}$/i.test(seg);
      const label = isId
        ? 'Details'
        : SEGMENT_LABELS[seg] ||
          seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      list.push({
        label,
        to: acc,
        isLast: idx === parts.length - 1,
      });
    });
    return list;
  }, [location.pathname]);

  const badgeCount = unreadCount + overdueCount;
  const dashHome = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard';
  const avatarUrl = resolveMediaUrl(user?.avatar);

  return (
    <div className="flex min-h-screen bg-ivory text-ink-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'theme-pine hidden shrink-0 border-r border-line bg-gradient-to-b from-[#0B2B24] to-[#07201B] transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen',
          collapsed ? 'w-[72px]' : 'w-[240px]'
        )}
      >
        <SidebarContent
          user={user}
          collapsed={collapsed}
          onLogout={handleLogout}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-brand-900/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="theme-pine fixed inset-y-0 left-0 w-72 border-r border-line bg-gradient-to-b from-[#0B2B24] to-[#07201B] shadow-soft-lg"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-4 z-10 rounded-xl p-1.5 text-ink-500 hover:bg-surface-2"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent
                user={user}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
                onLogout={handleLogout}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-900 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/70 px-3 py-2 text-xs font-semibold text-ink-500 transition hover:border-brand-300 hover:bg-surface hover:text-ink-900 sm:w-64"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden truncate sm:inline">Search or jump to page...</span>
                <span className="sm:hidden">Search</span>
                <kbd className="ml-auto hidden rounded bg-surface px-1.5 py-0.5 text-[10px] font-extrabold text-ink-500 shadow-soft-xs sm:inline">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/emergency"
                className="inline-flex items-center gap-1.5 rounded-xl bg-danger-50 px-3 py-2 text-xs font-extrabold text-danger transition hover:bg-danger hover:text-white dark:bg-danger/15"
              >
                <Siren className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Emergency</span>
              </Link>

              <ThemeToggle />

              {/* Notification Bell Popover */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-700 shadow-soft-xs transition hover:border-brand-300 hover:text-ink-900"
                >
                  <Bell className="h-4 w-4" />
                  {badgeCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white">
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft-lg"
                    >
                      <div className="flex items-center justify-between border-b border-line bg-surface-2/60 px-4 py-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-ink-700">
                          Notifications ({badgeCount})
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAsRead}
                            className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-300"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 divide-y divide-line overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-ink-500">
                            All caught up! No recent alerts.
                          </p>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <button
                              key={n._id}
                              type="button"
                              onClick={() => {
                                if (!n.isRead) markAsRead(n._id);
                                setNotifOpen(false);
                                if (n.link) navigate(n.link);
                              }}
                              className={cn(
                                'flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-surface-2/60',
                                !n.isRead && 'bg-brand-50/50 dark:bg-brand-900/20'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-bold text-ink-900">
                                  {n.title}
                                </span>
                                <span className="shrink-0 text-[10px] text-ink-500">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="line-clamp-2 text-xs text-ink-500">
                                {n.message}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block border-t border-line bg-surface-2/40 py-2.5 text-center text-xs font-bold text-brand-600 hover:bg-surface-2 dark:text-brand-300"
                      >
                        Open Notification Center
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Menu Dropdown */}
              <DropdownMenu
                header={
                  <div>
                    <p className="truncate text-xs font-extrabold text-ink-900">
                      {user?.name}
                    </p>
                    <p className="truncate text-[11px] text-ink-500">{user?.email}</p>
                  </div>
                }
                trigger={
                  <button
                    type="button"
                    aria-label="User menu"
                    className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1 pr-2.5 shadow-soft-xs transition hover:border-brand-300"
                  >
                    <Avatar src={avatarUrl} name={user?.name} size="xs" />
                    <span className="hidden max-w-[140px] truncate text-xs font-bold text-ink-900 md:inline">
                      {/* Organisations show their full name ("Warm Paws Sanctuary"), people their first name. */}
                      {['shelter', 'admin'].includes(user?.role) ? user?.name : displayFirstName(user?.name, '')}
                    </span>
                  </button>
                }
                items={[
                  {
                    label: 'My Dashboard',
                    icon: LayoutDashboard,
                    onClick: () => navigate(dashHome),
                  },
                  {
                    label: 'My Pets',
                    icon: PawPrint,
                    onClick: () => navigate('/pets'),
                  },
                  {
                    label: 'Profile & Settings',
                    icon: Settings,
                    onClick: () => navigate('/dashboard/profile'),
                  },
                  {
                    label: 'Public Home',
                    icon: UserIcon,
                    onClick: () => navigate('/'),
                  },
                  { divider: true },
                  {
                    label: 'Log Out',
                    icon: LogOut,
                    danger: true,
                    onClick: handleLogout,
                  },
                ]}
              />
            </div>
          </div>
        </header>

        {/* Breadcrumbs */}
        <div className="border-b border-line/60 bg-ivory/80 px-4 py-2 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold">
            {breadcrumbs.map((crumb, idx) => (
              <Fragment key={crumb.to}>
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-ink-300" />}
                {crumb.isLast ? (
                  <span className="truncate font-bold text-ink-900">{crumb.label}</span>
                ) : (
                  <Link
                    to={crumb.to}
                    className="truncate text-ink-500 transition hover:text-brand-600 dark:hover:text-brand-300"
                  >
                    {crumb.label}
                  </Link>
                )}
              </Fragment>
            ))}
          </nav>
        </div>

        {/* Page Content */}
        <main className="bg-paw-pattern flex-1 pb-24 lg:pb-8">
          <Outlet />
        </main>

        {showFooter && <Footer />}
      </div>

      {/* Mobile Bottom Tab Bar with Floating Report Stray CTA */}
      <nav
        aria-label="Mobile quick actions"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-line bg-surface/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          <Link
            to={dashHome}
            className="flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold text-ink-700 hover:text-brand-600"
          >
            <Home className="h-5 w-5" />
            <span>Hub</span>
          </Link>
          <Link
            to="/pets"
            className="flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold text-ink-700 hover:text-brand-600"
          >
            <PawPrint className="h-5 w-5" />
            <span>Pets</span>
          </Link>

          <Link
            to="/rescue/report"
            aria-label="Report Stray"
            className="-mt-6 flex flex-col items-center justify-center"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow-brand ring-4 ring-ivory">
              <Plus className="h-6 w-6" />
            </span>
            <span className="mt-0.5 text-[10px] font-extrabold text-brand-700 dark:text-brand-300">
              Stray
            </span>
          </Link>

          <Link
            to="/vets"
            className="flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold text-ink-700 hover:text-brand-600"
          >
            <Stethoscope className="h-5 w-5" />
            <span>Vets</span>
          </Link>
          <Link
            to="/adoption"
            className="flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold text-ink-700 hover:text-brand-600"
          >
            <Heart className="h-5 w-5" />
            <span>Adopt</span>
          </Link>
        </div>
      </nav>

      <CommandPalette isOpen={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
};

export default AppShell;
