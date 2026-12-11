import { IMAGES } from '../../constants/images';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Bell, Check } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import {
  applyServerErrors,
  firstFormError,
  formatTime12h,
  getFriendlyErrorMessage,
  isValidDateInput,
  todayInput,
} from '../../utils/validators';

export const TASK_CATEGORY_OPTIONS = [
  { value: 'feeding', label: 'Feeding Time' },
  { value: 'water', label: 'Water Refill' },
  { value: 'walking', label: 'Walking / Exercise' },
  { value: 'grooming', label: 'Grooming' },
  { value: 'bathing', label: 'Bathing' },
  { value: 'nail-trimming', label: 'Nail Trimming' },
  { value: 'cleaning', label: 'Cage / Litter / Tank Clean' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'deworming', label: 'Deworming' },
  { value: 'medicine', label: 'Medicine Schedule' },
  { value: 'vet-checkup', label: 'Veterinary Checkup' },
  { value: 'special-care', label: 'Special Care' },
  { value: 'other', label: 'Other' },
];

export const TASK_FREQUENCY_OPTIONS = [
  { value: 'once', label: 'One-time' },
  { value: 'daily', label: 'Daily (auto-repeats)' },
  { value: 'weekly', label: 'Weekly (auto-repeats)' },
  { value: 'monthly', label: 'Monthly (auto-repeats)' },
];

const MAX_YEARS_AHEAD = 2;

const combineLocal = (dateStr, timeStr) => {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const [hh, mm] = String(timeStr || '00:00').split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
};

/**
 * New tasks must be scheduled in the future. When editing, the original
 * date/time may be kept as it is (an overdue task can still be renamed),
 * but moving it to a different past moment is not allowed.
 */
const buildTaskSchema = (original) =>
  z
    .object({
      pet: z.string().min(1, 'Please select a pet'),
      title: z
        .string()
        .trim()
        .min(2, 'Task title must be at least 2 characters')
        .max(120, 'Title cannot exceed 120 characters')
        .refine((v) => /[\p{L}\p{N}]/u.test(v), 'Title must contain letters or numbers'),
      category: z.string().min(1, 'Please select a category'),
      frequency: z.enum(['once', 'daily', 'weekly', 'monthly']),
      dueDate: z
        .string()
        .min(1, 'Due date is required')
        .refine((v) => isValidDateInput(v), 'Please enter a valid date'),
      time: z
        .string()
        .min(1, 'Reminder time is required')
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Please enter a valid time'),
      notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
      reminderEnabled: z.boolean(),
    })
    .superRefine((v, ctx) => {
      if (!isValidDateInput(v.dueDate) || !/^\d{2}:\d{2}$/.test(v.time)) return;
      const when = combineLocal(v.dueDate, v.time);
      const unchanged =
        original && original.dueDate === v.dueDate && original.time === v.time;
      if (!unchanged && when.getTime() <= Date.now()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: v.dueDate < todayInput() ? ['dueDate'] : ['time'],
          message:
            v.dueDate < todayInput()
              ? 'Due date cannot be in the past.'
              : `This time has already passed today. Choose a time after ${formatTime12h(
                  `${String(new Date().getHours()).padStart(2, '0')}:${String(
                    new Date().getMinutes()
                  ).padStart(2, '0')}`
                )}.`,
        });
      }
      const limit = new Date();
      limit.setFullYear(limit.getFullYear() + MAX_YEARS_AHEAD);
      if (when.getTime() > limit.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dueDate'],
          message: `Due date must be within the next ${MAX_YEARS_AHEAD} years.`,
        });
      }
    });

const toInputDate = (dateInput) => {
  if (!dateInput) return todayInput();
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return todayInput();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Default time for a new task: 09:00, or the next quarter hour if that has passed today.
const nextQuarterHour = (dateStr) => {
  if (dateStr !== todayInput()) return '09:00';
  const now = new Date();
  if (now.getHours() < 9) return '09:00';
  const mins = Math.ceil((now.getMinutes() + 1) / 15) * 15;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), mins);
  if (d.getDate() !== now.getDate()) return '23:59';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const TaskFormModal = ({
  isOpen,
  onClose,
  pets = [],
  initialTask = null,
  defaultDate = '',
  onSaved,
}) => {
  const isEditing = Boolean(initialTask?._id);

  const original = useMemo(
    () =>
      initialTask
        ? { dueDate: toInputDate(initialTask.dueDate), time: initialTask.time || '09:00' }
        : null,
    [initialTask]
  );
  const taskSchema = useMemo(() => buildTaskSchema(original), [original]);

  // A day picked in the past on the calendar should not prefill a past date.
  const safeDefaultDate =
    defaultDate && defaultDate >= todayInput() ? defaultDate : todayInput();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      pet: '',
      title: '',
      category: 'feeding',
      frequency: 'once',
      dueDate: safeDefaultDate,
      time: '09:00',
      notes: '',
      reminderEnabled: true,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      reset({
        pet: initialTask.pet?._id || initialTask.pet || pets[0]?._id || '',
        title: initialTask.title || '',
        category: initialTask.category || 'feeding',
        frequency: initialTask.frequency || 'once',
        dueDate: toInputDate(initialTask.dueDate),
        time: initialTask.time || '09:00',
        notes: initialTask.notes || '',
        reminderEnabled: initialTask.reminderEnabled ?? true,
      });
    } else {
      reset({
        pet: pets[0]?._id || '',
        title: '',
        category: 'feeding',
        frequency: 'daily',
        dueDate: safeDefaultDate,
        time: nextQuarterHour(safeDefaultDate),
        notes: '',
        reminderEnabled: true,
      });
    }
  }, [isOpen, initialTask, safeDefaultDate, pets, reset]);

  const onInvalid = (formErrors) => {
    toast.error(firstFormError(formErrors) || 'Please fix the highlighted fields.');
  };

  const notesValue = watch('notes');
  const timeValue = watch('time');

  const onSubmit = async (values) => {
    try {
      const res = isEditing
        ? await api.put(`/tasks/${initialTask._id}`, values)
        : await api.post('/tasks', values);

      toast.success(
        isEditing ? 'Care task updated!' : 'Care task scheduled!'
      );
      onSaved?.(res.data?.data?.task, isEditing);
      onClose?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <Modal
      image={IMAGES.RUN_WITH_DOG}
      eyebrow="Care planner"
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={isEditing ? 'Edit Care Task' : 'Schedule Care Task'}
      subtitle="Keep meals, walks, grooming, and vet visits right on time"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit(onSubmit, onInvalid)}
            loading={isSubmitting}
            leftIcon={<Check className="h-4 w-4" />}
          >
            {isSubmitting
              ? 'Saving…'
              : isEditing
              ? 'Save Changes'
              : 'Add Task'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4" noValidate>
        <Select
          label="Pet"
          required
          options={pets.map((p) => ({
            value: p._id,
            label: `${p.name} (${p.species})`,
          }))}
          error={errors.pet?.message}
          {...register('pet')}
        />

        <Input
          label="Task Title"
          required
          placeholder="e.g., Evening walk & water check"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            required
            options={TASK_CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />
          <Select
            label="Repeat Frequency"
            required
            options={TASK_FREQUENCY_OPTIONS}
            error={errors.frequency?.message}
            {...register('frequency')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Due Date"
            type="date"
            required
            min={isEditing ? undefined : todayInput()}
            error={errors.dueDate?.message}
            {...register('dueDate')}
          />
          <Input
            label="Reminder Time"
            type="time"
            required
            error={errors.time?.message}
            helperText={
              timeValue && !errors.time
                ? `Reminder at ${formatTime12h(timeValue)}`
                : undefined
            }
            {...register('time')}
          />
        </div>

        <Textarea
          label="Care Notes"
          rows={2}
          maxLength={500}
          value={notesValue}
          placeholder="Dosage, food brand, clinic details..."
          error={errors.notes?.message}
          {...register('notes')}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ink-700/10 bg-surface-2/50 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-brand-500" />
            <div>
              <p className="text-xs font-extrabold text-ink-900">
                Enable Due &amp; Overdue Alerts
              </p>
              <p className="text-[11px] text-ink-700">
                Notify in the Navbar bell when due or overdue
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-500"
            {...register('reminderEnabled')}
          />
        </label>
      </form>
    </Modal>
  );
};

export default TaskFormModal;

