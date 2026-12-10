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
import { cn } from '../../utils/cn';

const STATUS_BADGE = {
  completed: { label: 'Done', variant: 'done' },
  pending: { label: 'Upcoming', variant: 'upcoming' },
  overdue: { label: 'Overdue', variant: 'overdue' },
};

const TaskChecklistItem = ({ task, onToggleComplete, onEdit, onDelete }) => {
  const isCompleted = task.status === 'completed';
  const isOverdue = task.status === 'overdue';
  const badge = STATUS_BADGE[task.status] || STATUS_BADGE.pending;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className={cn(
        'flex items-start gap-3.5 rounded-2xl border p-4 transition-colors',
        isOverdue
          ? 'border-danger/40 bg-danger-50/60'
          : isCompleted
          ? 'border-success/30 bg-success-50/45'
          : 'text-ink-700/12 bg-ivory hover:border-brand-500/30'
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
            : 'text-brand-500/50 bg-ivory text-transparent hover:bg-brand-500 hover:bg-brand-50'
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
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={cn(
              'text-sm font-extrabold',
              isCompleted
                ? 'text-ink-700 line-through'
                : isOverdue
                ? 'text-danger'
                : 'text-ink-900'
            )}
          >
            {task.title}
          </p>
          <Badge variant={badge.variant} size="sm" dot>
            {badge.label}
          </Badge>
          {task.pet?.name && (
            <Badge variant="subtle" size="sm">
              {task.pet.name}
            </Badge>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-700">
          <span className="capitalize">{task.category.replace('-', ' ')}</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 bg-brand-500" />
            {formatDate(task.dueDate)}
          </span>
          {task.time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 bg-accent-500" />
              {task.time}
            </span>
          )}
          {task.frequency !== 'once' && (
            <span className="inline-flex items-center gap-1 capitalize text-success-700">
              <Repeat className="h-3.5 w-3.5" />
              {task.frequency}
            </span>
          )}
        </div>

        {task.notes && (
          <p className="mt-1.5 text-xs text-ink-700">{task.notes}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onEdit?.(task)}
          aria-label={`Edit ${task.title}`}
          className="rounded-xl p-2 text-ink-700 transition hover:bg-surface-2 hover:text-ink-900"
        >
          <Edit3 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete?.(task)}
          aria-label={`Delete ${task.title}`}
          className="rounded-xl p-2 text-danger transition hover:bg-danger-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
};

export default TaskChecklistItem;

