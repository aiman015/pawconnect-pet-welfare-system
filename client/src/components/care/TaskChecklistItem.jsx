import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Badge } from '../ui';
import { formatDate } from '../../utils/formatters';
import { formatTime12h } from '../../utils/validators';
import { cn } from '../../utils/cn';

const STATUS_BADGE = {
  completed: { label: 'Done', variant: 'done' },
  pending: { label: 'Upcoming', variant: 'upcoming' },
  overdue: { label: 'Overdue', variant: 'overdue' },
};

/**
 * One care task.
 * compact=true is used inside the Done / Upcoming / Overdue columns, where
 * the card is narrow, so details wrap under the title instead of beside it.
 */
const TaskChecklistItem = ({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
  compact = false,
}) => {
  const status = task.displayStatus || task.status;
  const isCompleted = status === 'completed';
  const isOverdue = status === 'overdue';
  const badge = STATUS_BADGE[status] || STATUS_BADGE.pending;
  const timeLabel = task.time ? formatTime12h(task.time) : '';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className={cn(
        'flex items-start rounded-2xl border transition-colors',
        compact ? 'gap-2.5 p-3' : 'gap-3.5 p-4',
        isOverdue
          ? 'border-danger/40 bg-danger-50/60'
          : isCompleted
          ? 'border-success/30 bg-success-50/45'
          : 'border-ink-700/10 bg-ivory hover:border-brand-500/30'
      )}
    >
      {/* Animated Checkbox */}
      <button
        type="button"
        disabled={isCompleted}
        onClick={() => onToggleComplete?.(task)}
        aria-label={
          isCompleted
            ? `${task.title} completed`
            : `Mark ${task.title} as complete`
        }
        className={cn(
          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition',
          isCompleted
            ? 'cursor-default border-success-700 bg-success-700 text-ivory'
            : isOverdue
            ? 'border-danger bg-ivory text-transparent hover:bg-danger-50'
            : 'border-brand-500/50 bg-ivory text-transparent hover:border-brand-500 hover:bg-brand-50'
        )}
      >
        <motion.span
          initial={false}
          animate={{ scale: isCompleted ? 1 : 0, opacity: isCompleted ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        >
          <Check className="h-4 w-4 stroke-[3]" />
        </motion.span>
      </button>

      {/* Details */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p
            className={cn(
              'break-words font-extrabold',
              compact ? 'text-[13px] leading-snug' : 'text-sm',
              isCompleted
                ? 'text-ink-700 line-through'
                : isOverdue
                ? 'text-danger'
                : 'text-ink-900'
            )}
          >
            {task.title}
          </p>
          {!compact && (
            <Badge variant={badge.variant} size="sm" dot>
              {badge.label}
            </Badge>
          )}
          {task.pet?.name && (
            <Badge variant="subtle" size="sm">
              {task.pet.name}
            </Badge>
          )}
        </div>

        <div
          className={cn(
            'mt-1.5 flex flex-wrap items-center font-semibold text-ink-700',
            compact ? 'gap-x-2.5 gap-y-1 text-[11px]' : 'gap-3 text-xs'
          )}
        >
          <span className="capitalize">{String(task.category || '').replace(/-/g, ' ')}</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-brand-500" />
            {formatDate(task.dueDate)}
          </span>
          {timeLabel && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 text-accent-500" />
              {timeLabel}
            </span>
          )}
          {task.frequency && task.frequency !== 'once' && (
            <span className="inline-flex items-center gap-1 capitalize text-success-700">
              <Repeat className="h-3.5 w-3.5" />
              {task.frequency}
            </span>
          )}
        </div>

        {task.notes && (
          <p
            className={cn(
              'mt-1.5 text-ink-700',
              compact ? 'line-clamp-2 text-[11px]' : 'text-xs'
            )}
          >
            {task.notes}
          </p>
        )}
      </div>

      {/* Actions */}
      <div
        className={cn(
          'flex shrink-0 items-center',
          compact ? 'flex-col gap-0.5' : 'gap-1'
        )}
      >
        <button
          type="button"
          onClick={() => onEdit?.(task)}
          aria-label={`Edit ${task.title}`}
          className={cn(
            'rounded-xl text-ink-700 transition hover:bg-surface-2 hover:text-ink-900',
            compact ? 'p-1.5' : 'p-2'
          )}
        >
          <Edit3 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete?.(task)}
          aria-label={`Delete ${task.title}`}
          className={cn(
            'rounded-xl text-danger transition hover:bg-danger-50',
            compact ? 'p-1.5' : 'p-2'
          )}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
};

export default TaskChecklistItem;
