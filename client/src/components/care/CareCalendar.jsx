import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card } from '../ui';
import { cn } from '../../utils/cn';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CareCalendar = ({
  currentMonth,
  onMonthChange,
  selectedDate,
  onSelectDate,
  calendarDays = {},
}) => {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  return (
    <Card padding="p-5">
      {/* Calendar Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
          <p className="text-xs text-ink-700">
            Click a day to inspect its care checklist
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const now = new Date();
              onMonthChange?.(now);
              onSelectDate?.(format(now, 'yyyy-MM-dd'));
            }}
          >
            Today
          </Button>
          <button
            type="button"
            onClick={() => onMonthChange?.(subMonths(currentMonth, 1))}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-ink-700/15 bg-surface-2/60 text-ink-900 hover:bg-surface-2"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange?.(addMonths(currentMonth, 1))}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-ink-700/15 bg-surface-2/60 text-ink-900 hover:bg-surface-2"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-extrabold uppercase tracking-wider text-ink-700">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const dayKey = format(day, 'yyyy-MM-dd');
          const summary = calendarDays[dayKey];
          const inMonth = isSameMonth(day, currentMonth);
          const selected = selectedDate
            ? isSameDay(day, new Date(`${selectedDate}T12:00:00`))
            : false;
          const today = isToday(day);

          const completed = summary?.completed || 0;
          const upcoming = summary?.upcoming || 0;
          const overdue = summary?.overdue || 0;
          const total = completed + upcoming + overdue;
          const allDone = total > 0 && completed === total;
          const titleParts = [
            completed && `${completed} done`,
            upcoming && `${upcoming} upcoming`,
            overdue && `${overdue} overdue`,
          ].filter(Boolean);

          return (
            <button
              key={dayKey}
              type="button"
              title={
                titleParts.length
                  ? `${format(day, 'EEE, MMM d')}: ${titleParts.join(', ')}`
                  : format(day, 'EEE, MMM d')
              }
              aria-label={`${format(day, 'EEEE, MMMM d')}${
                titleParts.length ? `, ${titleParts.join(', ')}` : ', no tasks'
              }`}
              aria-pressed={selected}
              onClick={() => onSelectDate?.(selected ? '' : dayKey)}
              className={cn(
                'flex min-h-[3.3rem] flex-col items-center justify-between rounded-xl border p-1 text-xs transition sm:p-1.5',
                !inMonth && 'opacity-40',
                selected
                  ? 'border-brand-500 bg-brand-500 text-white shadow-soft-sm'
                  : allDone
                  ? 'border-success/50 bg-success-50 text-ink-900 hover:bg-success-100'
                  : today
                  ? 'border-accent-500 bg-accent-50/70 text-ink-900 hover:bg-accent-50'
                  : 'border-ink-700/10 bg-surface-2/30 text-ink-900 hover:bg-surface-2/75'
              )}
            >
              <span
                className={cn(
                  'font-bold',
                  selected ? 'text-white' : 'text-ink-900'
                )}
              >
                {format(day, 'd')}
              </span>

              {/* Bottom row: ✓ done chip, yellow upcoming dot, red overdue dot */}
              <div className="flex items-center gap-1">
                {completed > 0 && (
                  <span
                    className={cn(
                      'inline-flex h-4 items-center gap-px rounded-full px-1 text-[9px] font-extrabold leading-none',
                      selected ? 'bg-white text-brand-500' : 'bg-success-700 text-white'
                    )}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3.5]" />
                    {completed > 1 ? completed : ''}
                  </span>
                )}
                {upcoming > 0 && (
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      selected ? 'bg-accent-100' : 'bg-accent-500'
                    )}
                  />
                )}
                {overdue > 0 && (
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      selected ? 'bg-danger-100' : 'bg-danger'
                    )}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink-700/10 pt-3 text-[11px] font-bold text-ink-700">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-success-700 text-white">
              <Check className="h-2.5 w-2.5 stroke-[3.5]" />
            </span>
            Done
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent-500" />
            Upcoming
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-danger" />
            Overdue
          </span>
        </div>
        {selectedDate && (
          <button
            type="button"
            onClick={() => onSelectDate?.('')}
            className="text-brand-500 hover:underline"
          >
            Clear day filter
          </button>
        )}
      </div>
    </Card>
  );
};

export default CareCalendar;

