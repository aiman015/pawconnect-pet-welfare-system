import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Ambulance,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Moon,
  PawPrint,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import useAuth from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

const CommandPalette = ({ isOpen, onOpenChange }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange?.(!isOpen);
      } else if (e.key === 'Escape' && isOpen) {
        onOpenChange?.(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const items = useMemo(() => {
    const base = [
      { id: 'home', label: 'Public Landing Home', group: 'Navigate', path: '/', icon: Home },
      ...(user
        ? [{ id: 'dashboard', label: 'My Role Dashboard', group: 'Navigate', path: '/dashboard', icon: LayoutDashboard }]
        : []),
      { id: 'pets', label: 'My Pets & ID Cards', group: 'Care', path: '/pets', icon: PawPrint },
      { id: 'planner', label: 'Care Planner & Routines', group: 'Care', path: '/care-planner', icon: CalendarCheck },
      { id: 'guides', label: 'Species Care Guides', group: 'Care', path: '/care-guide', icon: BookOpen },
      { id: 'vets', label: 'Vet Clinic Finder & Map', group: 'Medical', path: '/vets', icon: Stethoscope },
      { id: 'emergency', label: '24/7 Emergency Triage', group: 'Quick Action', path: '/emergency', icon: ShieldAlert },
      { id: 'rescue-report', label: 'Report a Stray / Rescue', group: 'Quick Action', path: '/rescue/report', icon: Ambulance },
      { id: 'rescues', label: 'Live Rescue Cases Map', group: 'Rescue', path: '/rescue', icon: Ambulance },
      { id: 'lostfound', label: 'Lost & Found Matcher', group: 'Community', path: '/lost-found', icon: Search },
      { id: 'adoption', label: 'Adoption & Foster Matchmaker', group: 'Community', path: '/adoption', icon: Sparkles },
      { id: 'donate', label: 'Donate & Sponsor Care', group: 'Support', path: '/donate', icon: HeartHandshake },
      { id: 'volunteer', label: 'Volunteer Shifts & Badges', group: 'Support', path: '/volunteer', icon: Users },
      ...(user?.role === 'admin'
        ? [{ id: 'admin', label: 'Admin Console & Moderation', group: 'Admin', path: '/dashboard/admin', icon: ShieldCheck }]
        : []),
      {
        id: 'theme',
        label: isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        group: 'Preferences',
        icon: isDark ? Sun : Moon,
        action: () => toggleTheme(),
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query, user, isDark, toggleTheme]);

  const executeItem = (item) => {
    if (!item) return;
    onOpenChange?.(false);
    if (item.action) {
      item.action();
    } else if (item.path) {
      navigate(item.path);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      executeItem(items[activeIdx]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-28"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onOpenChange?.(false)}
            className="fixed inset-0 bg-brand-900/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-soft-lg"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-5 w-5 text-ink-500" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Jump to pets, rescue cases, vets, donations, or toggle theme..."
                className="w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-500 focus:outline-none"
              />
              <kbd className="rounded-lg border border-line bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-ink-500">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-ink-500">
                  No matching pages or actions found.
                </p>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => executeItem(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors',
                        active
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200'
                          : 'text-ink-900 hover:bg-surface-2'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                          active
                            ? 'bg-brand-500 text-white'
                            : 'bg-surface-2 text-ink-500'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{item.label}</p>
                        <p className="text-[11px] font-medium text-ink-500">{item.group}</p>
                      </div>
                      <ArrowRight
                        className={cn(
                          'h-4 w-4 transition-opacity',
                          active ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
