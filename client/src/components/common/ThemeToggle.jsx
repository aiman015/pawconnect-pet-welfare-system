import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import Tooltip from '../ui/Tooltip';
import { cn } from '../../utils/cn';

const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <Tooltip content={isDark ? 'Switch to light mode' : 'Switch to dark mode'} side="bottom">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-bold text-ink-700 shadow-soft-xs transition hover:border-brand-300 hover:bg-surface-2 hover:text-ink-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
          className
        )}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-accent-500" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-brand-600" aria-hidden="true" />
        )}
        {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
      </button>
    </Tooltip>
  );
};

export default ThemeToggle;

