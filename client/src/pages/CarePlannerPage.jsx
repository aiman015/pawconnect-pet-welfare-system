import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import PageHeader from '../components/layout/PageHeader';
import CareCalendar from '../components/care/CareCalendar';
import TaskChecklistItem from '../components/care/TaskChecklistItem';
import TaskFormModal, {
  TASK_CATEGORY_OPTIONS,
} from '../components/care/TaskFormModal';
import WellnessRing from '../components/pets/WellnessRing';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ProgressBar,
  Select,
  SkeletonCard,
  StatCard,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useNotifications } from '../context/NotificationContext';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const CarePlannerPage = () => {
  const navigate = useNavigate();
  const { refreshNotifications } = useNotifications();

  const [pets, setPets] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    pending: 0,
    completed: 0,
    overdue: 0,
    upcoming: 0,
    completionPercent: 0,
  });
  const [calendarDays, setCalendarDays] = useState({});
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState('');

  const [petFilter, setPetFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [applyingRoutineId, setApplyingRoutineId] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPlannerData = useCallback(async () => {
    setErrorMsg('');
    try {
      const month = currentMonth.getMonth() + 1;
      const year = currentMonth.getFullYear();

      const taskParams = {};
      if (petFilter !== 'all') taskParams.pet = petFilter;
      if (categoryFilter !== 'all') taskParams.category = categoryFilter;
      if (statusFilter !== 'all') taskParams.status = statusFilter;
      if (selectedDate) taskParams.date = selectedDate;

      const calParams = { month, year };
      if (petFilter !== 'all') calParams.pet = petFilter;

      const [statsRes, tasksRes, calRes] = await Promise.all([
        api.get('/tasks/stats'),
        api.get('/tasks', { params: taskParams }),
        api.get('/tasks/calendar', { params: calParams }),
      ]);

      setStats(statsRes.data?.data?.stats || {});
      setPets(statsRes.data?.data?.pets || []);
      setTasks(tasksRes.data?.data?.tasks || []);
      setCalendarDays(calRes.data?.data?.days || {});
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [currentMonth, petFilter, categoryFilter, statusFilter, selectedDate]);

  useEffect(() => {
    loadPlannerData();
  }, [loadPlannerData]);

  // Optimistic complete with rollback on error
  const handleToggleComplete = async (task) => {
    const prevTasks = tasks;
    const prevStats = stats;

    setTasks((current) =>
      current.map((t) =>
        t._id === task._id ? { ...t, status: 'completed' } : t
      )
    );
    setStats((s) => {
      const nextCompleted = (s.completed || 0) + 1;
      const nextPending =
        task.status === 'pending' ? Math.max(0, (s.pending || 0) - 1) : s.pending;
      const nextOverdue =
        task.status === 'overdue' ? Math.max(0, (s.overdue || 0) - 1) : s.overdue;
      const total = nextCompleted + nextPending + nextOverdue;
      return {
        ...s,
        completed: nextCompleted,
        pending: nextPending,
        overdue: nextOverdue,
        completionPercent: total > 0 ? Math.round((nextCompleted / total) * 100) : 0,
      };
    });

    try {
      const res = await api.patch(`/tasks/${task._id}/complete`);
      toast.success(res.data?.message || 'Task completed!');
      await loadPlannerData();
      refreshNotifications();
    } catch (error) {
      setTasks(prevTasks);
      setStats(prevStats);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const handleApplyDefaultRoutine = async (pet) => {
    setApplyingRoutineId(pet._id);
    try {
      const res = await api.post(`/tasks/apply-default/${pet._id}`);
      toast.success(res.data?.message || `Default routine applied for ${pet.name}!`);
      await loadPlannerData();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setApplyingRoutineId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deletingTask._id}`);
      toast.success('Care task deleted.');
      setDeletingTask(null);
      await loadPlannerData();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={errorMsg} onRetry={loadPlannerData} />
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <PageTransition className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          illustration="pets"
          title="Add your first pet to start care planning"
          description="Once you create a pet profile, you can schedule custom routines, apply species-specific templates, and track wellness scores."
          actionLabel="Add Your First Pet"
          onAction={() => navigate('/pets')}
        />
      </PageTransition>
    );
  }

  const statCards = [
    {
      label: 'Pending',
      value: stats.pending || 0,
      icon: Clock,
      tone: 'accent',
    },
    {
      label: 'Completed',
      value: stats.completed || 0,
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      label: 'Overdue',
      value: stats.overdue || 0,
      icon: AlertTriangle,
      tone: 'danger',
    },
    {
      label: 'Upcoming (7d)',
      value: stats.upcoming || 0,
      icon: CalendarClock,
      tone: 'brand',
    },
  ];

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        image={IMAGES.CAT_WHITE}
        imagePos="50% 55%"
        badge="Daily Routines & Reminders"
        badgeVariant="success"
        title="Care Planner & Calendar"
        subtitle="Stay on top of meals, walks, grooming, deworming, and veterinary checkups."
        actions={
          <Button
            size="md"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Schedule Task
          </Button>
        }
      />

      {/* Stats Row + Completion Progress */}
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((item) => (
            <StatCard
              key={item.label}
              label={item.label}
              value={item.value}
              icon={item.icon}
              tone={item.tone}
            />
          ))}
        </div>

        <Card variant="subtle" padding="p-4">
          <ProgressBar
            value={stats.completionPercent || 0}
            label="Overall Care Routine Completion"
            variant="success"
            size="md"
          />
        </Card>
      </div>

      {/* Per-Pet Wellness & Default Routine Strip */}
      <div>
        <h2 className="mb-3 font-display text-xl font-bold text-ink-900">
          Pet Wellness &amp; Quick Routine Templates
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => (
            <Card key={pet._id} padding="p-4">
              <div className="flex items-center justify-between gap-3">
                <Link
                  to={`/pets/${pet._id}`}
                  className="flex min-w-0 items-center gap-3"
                >
                  <SafeImage
                    src={resolveMediaUrl(pet.photo) || IMAGES.PLACEHOLDER}
                    alt={pet.name}
                    wrapperClassName="h-12 w-12 shrink-0 rounded-2xl border border-surface-2"
                    className="h-full w-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold text-ink-900 hover:bg-brand-500">
                      {pet.name}
                    </p>
                    <p className="text-xs font-semibold capitalize text-ink-700">
                      {pet.species}
                    </p>
                  </div>
                </Link>

                <WellnessRing
                  score={pet.wellnessScore}
                  label={pet.wellnessLabel}
                  size={58}
                  strokeWidth={5}
                  showLabel={false}
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-3">
                <span className="text-[11px] font-bold text-ink-700">
                  {pet.wellnessLabel} ({pet.wellnessScore}/100)
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  loading={applyingRoutineId === pet._id}
                  onClick={() => handleApplyDefaultRoutine(pet)}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                >
                  Apply Default Routine
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Main Calendar + Checklist Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Monthly Calendar */}
        <div className="lg:col-span-5">
          <CareCalendar
            currentMonth={currentMonth}
            onMonthChange={setCurrentMonth}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            calendarDays={calendarDays}
          />
        </div>

        {/* Checklist & Filters */}
        <div className="space-y-4 lg:col-span-7">
          <Card padding="p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                value={petFilter}
                onChange={(e) => setPetFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Pets' },
                  ...pets.map((p) => ({ value: p._id, label: p.name })),
                ]}
              />
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...TASK_CATEGORY_OPTIONS,
                ]}
              />
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'pending', label: 'Pending / Upcoming' },
                  { value: 'overdue', label: 'Overdue' },
                  { value: 'completed', label: 'Completed' },
                ]}
              />
            </div>

            {selectedDate && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-500">
                <span>
                  Showing tasks for{' '}
                  {format(new Date(`${selectedDate}T12:00:00`), 'EEE, MMM d, yyyy')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDate('')}
                  className="underline"
                >
                  Show all dates
                </button>
              </div>
            )}
          </Card>

          {tasks.length === 0 ? (
            <EmptyState
              title="No care tasks match this view"
              description="Schedule a new task or click 'Apply Default Routine' on any pet card above."
              actionLabel="Add Care Task"
              onAction={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            />
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {tasks.map((task) => (
                  <TaskChecklistItem
                    key={task._id}
                    task={task}
                    onToggleComplete={handleToggleComplete}
                    onEdit={(t) => {
                      setEditingTask(t);
                      setTaskModalOpen(true);
                    }}
                    onDelete={setDeletingTask}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Task Modal */}
      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        pets={pets}
        initialTask={editingTask}
        defaultDate={selectedDate}
        onSaved={() => {
          loadPlannerData();
          refreshNotifications();
        }}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Care Task?"
        message={`Are you sure you want to delete "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
      />
    </PageTransition>
  );
};

export default CarePlannerPage;

