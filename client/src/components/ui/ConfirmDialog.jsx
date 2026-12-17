import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, HelpCircle, Trash2 } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { cn } from '../../utils/cn';

const TONES = {
  danger: { icon: Trash2, chip: 'bg-danger text-white', halo: 'bg-danger/25', btn: 'danger' },
  warning: { icon: AlertTriangle, chip: 'bg-accent-500 text-brand-900', halo: 'bg-accent-500/30', btn: 'primary' },
  success: { icon: CheckCircle2, chip: 'bg-success text-white', halo: 'bg-success/25', btn: 'primary' },
  info: { icon: HelpCircle, chip: 'bg-brand-500 text-white', halo: 'bg-brand-400/30', btn: 'primary' },
};

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  icon,
  loading = false,
}) => {
  const reduced = useReducedMotion();
  const tone = TONES[variant] || TONES.info;
  const Icon = icon || tone.icon;

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      size="sm"
      bare
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading} className="sm:min-w-[110px]">
            {cancelLabel}
          </Button>
          <Button variant={tone.btn} onClick={onConfirm} loading={loading} className="sm:min-w-[130px]">
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center pb-4 text-center">
        <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
          {!reduced && (
            <motion.span
              aria-hidden="true"
              className={cn('absolute inset-0 rounded-full', tone.halo)}
              animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <motion.span
            initial={reduced ? false : { scale: 0.4, rotate: -20, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 14, stiffness: 260, delay: 0.1 }}
            className={cn('relative flex h-16 w-16 items-center justify-center rounded-2xl shadow-soft-md', tone.chip)}
          >
            <Icon className="h-8 w-8" aria-hidden="true" />
          </motion.span>
        </div>
        <h3 className="font-display text-2xl font-semibold text-ink-900">{title}</h3>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">{message}</p>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
