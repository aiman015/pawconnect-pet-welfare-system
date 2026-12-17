import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, Menu, Search, Siren, X } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import ThemeToggle from '../common/ThemeToggle';
import Button from '../ui/Button';
import CommandPalette from '../ui/CommandPalette';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

const PUBLIC_LINKS = [
  { to: '/vets', label: 'Find Vets' },
  { to: '/rescue', label: 'Rescues' },
  { to: '/lost-found', label: 'Lost & Found' },
  { to: '/adoption', label: 'Adopt' },
  { to: '/donate', label: 'Donate' },
  { to: '/care-guide', label: 'Care Guide' },
];

const PublicNavbar = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dashTarget = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard';

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 transition-all duration-200',
          scrolled
            ? 'border-b border-line bg-surface/90 shadow-soft-sm backdrop-blur-md'
            : 'border-b border-transparent bg-ivory/75 backdrop-blur-sm'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo showTagline />

          <nav aria-label="Public navigation" className="hidden items-center gap-1 lg:flex">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold transition-colors',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200'
                      : 'text-ink-700 hover:bg-surface-2 hover:text-ink-900'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search commands"
              className="hidden items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-500 shadow-soft-xs transition hover:border-brand-300 hover:text-ink-900 sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick jump</span>
              <kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-500">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle />

            <Link
              to="/emergency"
              className="hidden items-center gap-1.5 rounded-xl bg-danger-50 px-3 py-2 text-xs font-extrabold text-danger transition hover:bg-danger hover:text-white dark:bg-danger/15 sm:inline-flex"
            >
              <Siren className="h-3.5 w-3.5" />
              <span>Emergency</span>
            </Link>

            {isAuthenticated ? (
              <Button
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => navigate(dashTarget)}
                leftIcon={<LayoutDashboard className="h-4 w-4" />}
              >
                Dashboard
              </Button>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold text-ink-700 transition hover:bg-surface-2 hover:text-ink-900"
                >
                  Log In
                </Link>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Get Started
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-brand-900/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 right-0 flex w-80 max-w-[85vw] flex-col border-l border-line bg-surface p-5 shadow-soft-lg"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="rounded-xl p-1.5 text-ink-500 hover:bg-surface-2 hover:text-ink-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 flex-1 space-y-1.5 overflow-y-auto">
                {PUBLIC_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-xl px-4 py-2.5 text-sm font-bold',
                        isActive
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200'
                          : 'text-ink-900 hover:bg-surface-2'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <Link
                  to="/emergency"
                  onClick={() => setDrawerOpen(false)}
                  className="mt-3 flex items-center gap-2 rounded-xl bg-danger-50 px-4 py-2.5 text-sm font-extrabold text-danger dark:bg-danger/15"
                >
                  <Siren className="h-4 w-4" />
                  <span>Emergency Pet Help</span>
                </Link>
              </div>

              <div className="border-t border-line pt-4">
                {isAuthenticated ? (
                  <Button
                    fullWidth
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(dashTarget);
                    }}
                  >
                    Open Dashboard
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate('/login');
                      }}
                    >
                      Log In
                    </Button>
                    <Button
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate('/register');
                      }}
                    >
                      Sign Up
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CommandPalette isOpen={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
};

export default PublicNavbar;

