import { IMAGES } from '../../constants/images';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Bell, Check } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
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

const taskSchema = z.object({
  pet: z.string().min(1, 'Please select a pet'),
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(120, 'Title cannot exceed 120 characters'),
  category: z.string().min(1, 'Please select a category'),
  frequency: z.enum(['once', 'daily', 'weekly', 'monthly']),
  dueDate: z.string().min(1, 'Due date is required'),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be HH:mm'),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  reminderEnabled: z.boolean(),
});

const toInputDate = (dateInput) => {
  if (!dateInput) return new Date().toISOString().slice(0, 10);
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
      dueDate: defaultDate || toInputDate(),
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
        dueDate: defaultDate || toInputDate(),
        time: '09:00',
        notes: '',
        reminderEnabled: true,
      });
    }
  }, [isOpen, initialTask, defaultDate, pets, reset]);

  const notesValue = watch('notes');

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
            onClick={handleSubmit(onSubmit)}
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
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
            error={errors.dueDate?.message}
            {...register('dueDate')}
          />
          <Input
            label="Reminder Time"
            type="time"
            required
            error={errors.time?.message}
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

