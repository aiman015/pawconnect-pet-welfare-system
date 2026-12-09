import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  variant = 'pill',
  className = '',
}) => {
  const layoutGroup = useId();

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        className={cn(
          'flex flex-wrap items-center gap-6 border-b border-line',
          className
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(tab.id)}
              className={cn(
                'relative inline-flex items-center gap-2 pb-3 text-sm font-bold transition-colors focus:outline-none',
                isActive
                  ? 'text-brand-600 dark:text-brand-300'
                  : 'text-ink-500 hover:text-ink-900'
              )}
            >
              {Icon && <Icon className="h-4 w-4" />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-extrabold text-ink-700">
                  {tab.count}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${layoutGroup}`}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.38 }}
                  className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-brand-500"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface-2/85 p-1.5',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.id)}
            className={cn(
              'relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus:outline-none',
              isActive ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${layoutGroup}`}
                transition={{ type: 'spring', bounce: 0.2, duration: 0.38 }}
                className="absolute inset-0 rounded-xl bg-surface shadow-soft-sm border border-line/60"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {Icon && <Icon className="h-4 w-4" />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-ink-700">
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
