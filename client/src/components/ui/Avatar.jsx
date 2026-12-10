import { useState } from 'react';
import { cn } from '../../utils/cn';

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const Avatar = ({
  src,
  name = '',
  size = 'md',
  status,
  ring = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={cn(
            'rounded-full object-cover',
            SIZE_CLASSES[size] || SIZE_CLASSES.md,
            ring && 'ring-2 ring-surface'
          )}
        />
      ) : (
        <div
          aria-label={name || 'Avatar'}
          className={cn(
            'flex items-center justify-center rounded-full bg-brand-gradient font-bold text-white shadow-soft-xs',
            SIZE_CLASSES[size] || SIZE_CLASSES.md,
            ring && 'ring-2 ring-surface'
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {status && (
        <span
          aria-label={`Status: ${status}`}
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-surface',
            status === 'online'
              ? 'bg-success'
              : status === 'busy'
              ? 'bg-danger'
              : 'bg-accent-500'
          )}
        />
      )}
    </div>
  );
};

export const AvatarStack = ({ items = [], max = 4, size = 'sm', className = '' }) => {
  const visible = items.slice(0, max);
  const overflow = items.length - visible.length;

  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {visible.map((item, idx) => (
        <Avatar
          key={item.id || item.name || idx}
          src={item.avatar || item.photo || item.src}
          name={item.name || ''}
          size={size}
          ring
        />
      ))}
      {overflow > 0 && (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-surface-2 font-extrabold text-ink-700 ring-2 ring-surface',
            SIZE_CLASSES[size] || SIZE_CLASSES.sm
          )}
        >
          +{overflow}
        </div>
      )}
    </div>
  );
};

export default Avatar;

