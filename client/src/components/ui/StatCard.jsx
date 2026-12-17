import { useEffect, useId, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useSpotlight } from '../../hooks/useSpotlight';

const TONE_MAP = {
  brand: {
    iconBg: 'bg-brand-50 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200',
    stroke: '#1F6F5C',
    fill: '#1F6F5C',
  },
  accent: {
    iconBg: 'bg-accent-50 text-accent-700 dark:bg-accent-700/20 dark:text-accent-300',
    stroke: '#D4A04A',
    fill: '#E3B866',
  },
  warmth: {
    iconBg: 'bg-warmth-50 text-warmth-700 dark:bg-warmth-700/20 dark:text-warmth-300',
    stroke: '#E36F4F',
    fill: '#F08A6C',
  },
  success: {
    iconBg: 'bg-success-50 text-success-700 dark:bg-success/20 dark:text-success-100',
    stroke: '#1F9D69',
    fill: '#1F9D69',
  },
  danger: {
    iconBg: 'bg-danger-50 text-danger-700 dark:bg-danger/20 dark:text-danger-100',
    stroke: '#D64545',
    fill: '#D64545',
  },
  info: {
    iconBg: 'bg-info-50 text-info-700 dark:bg-info/20 dark:text-info-100',
    stroke: '#2F80ED',
    fill: '#2F80ED',
  },
};

const MiniSparkline = ({ data = [], stroke = '#1F6F5C', fill = '#1F6F5C' }) => {
  const gradId = useId();
  if (!Array.isArray(data) || data.length < 2) return null;

  const width = 96;
  const height = 34;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;

  const pts = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - 4 - ((val - min) / span) * (height - 8);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="0.28" />
          <stop offset="100%" stopColor={fill} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const StatCard = ({
  label,
  value = 0,
  prefix = '',
  suffix = '',
  icon: Icon,
  trend = null,
  trendLabel = '',
  sparklineData = null,
  tone = 'brand',
  helperText = '',
  className = '',
  onClick,
}) => {
  const prefersReduced = useReducedMotion();
  const onMove = useSpotlight();
  const numericVal = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [displayNum, setDisplayNum] = useState(numericVal ?? 0);

  useEffect(() => {
    if (numericVal === null) return undefined;
    if (prefersReduced || numericVal === 0) {
      setDisplayNum(numericVal);
      return undefined;
    }
    let rafId;
    const duration = 550;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(Math.round(numericVal * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [numericVal, prefersReduced]);

  const palette = TONE_MAP[tone] || TONE_MAP.brand;
  const formatted = numericVal !== null ? `${prefix}${displayNum.toLocaleString()}${suffix}` : `${prefix}${value}${suffix}`;
  const trendNum = typeof trend === 'number' ? trend : null;
  const isUp = trendNum !== null && trendNum >= 0;

  return (
    <div
      onMouseMove={onMove}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        'spotlight group rounded-2xl border border-line bg-surface p-5 shadow-soft-sm transition-all duration-200',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-ink-500">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900">
            {formatted}
          </p>
        </div>
        {Icon && (
          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', palette.iconBg)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="min-w-0">
          {trendNum !== null && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold',
                isUp
                  ? 'bg-success-50 text-success-700 dark:bg-success/15 dark:text-success-100'
                  : 'bg-danger-50 text-danger-700 dark:bg-danger/15 dark:text-danger-100'
              )}
            >
              {isUp ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {isUp ? '+' : ''}
              {trendNum}%
            </span>
          )}
          {(trendLabel || helperText) && (
            <p className="mt-1 truncate text-xs font-medium text-ink-500">
              {trendLabel || helperText}
            </p>
          )}
        </div>
        {sparklineData && (
          <MiniSparkline data={sparklineData} stroke={palette.stroke} fill={palette.fill} />
        )}
      </div>
    </div>
  );
};

export default StatCard;

