import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Hourglass,
  MapPin,
  PawPrint,
  Phone,
  Stethoscope,
  UserRound,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '../components/ui';
import AppointmentDetailModal from '../components/appointments/AppointmentDetailModal';
import usePolling from '../hooks/usePolling';
import { getAppointmentPetName, getAppointmentStatus } from '../utils/appointmentStatus';
import { formatDate } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const MyAppointmentsPage = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cancellingItem, setCancellingItem] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'past'

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/appointments/my');
      setAppointments(res.data?.data?.appointments || []);
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Pick up a clinic's approval / rejection without a manual refresh
  const refreshSilently = useCallback(async () => {
    try {
      const res = await api.get('/appointments/my');
      setAppointments(res.data?.data?.appointments || []);
    } catch {
      /* keep what is on screen */
    }
  }, []);
  usePolling(refreshSilently, 30000);

  const handleCancel = async () => {
    if (!cancellingItem) return;
    setCancelling(true);
    try {
      const res = await api.patch(`/appointments/${cancellingItem._id}/status`, {
        status: 'cancelled',
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === cancellingItem._id ? res.data.data.appointment : a
        )
      );
      toast.success('Appointment cancelled.');
      setCancellingItem(null);
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  // Upcoming = still open (pending / approved) and not in the past.
  const { upcoming, past, counts } = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const when = (a) => new Date(`${String(a.date).slice(0, 10)}T${a.time || '00:00'}`).getTime() || 0;
    const up = [];
    const old = [];
    appointments.forEach((a) => {
      const open = ['pending', 'confirmed'].includes(a.status);
      if (open && new Date(a.date) >= todayStart) up.push(a);
      else old.push(a);
    });
    up.sort((a, b) => when(a) - when(b));
    old.sort((a, b) => when(b) - when(a));
    return {
      upcoming: up,
      past: old,
      counts: {
        upcoming: up.filter((a) => a.status === 'confirmed').length,
        waiting: up.filter((a) => a.status === 'pending').length,
        completed: appointments.filter((a) => a.status === 'completed').length,
        closed: appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status)).length,
      },
    };
  }, [appointments]);

  const list = tab === 'upcoming' ? upcoming : past;

  const DATE_TONE = {
    confirmed: 'bg-brand-500 text-white',
    pending: 'bg-accent-50 text-accent-700',
    completed: 'bg-success-50 text-success-700',
    rejected: 'bg-danger-50 text-danger-700',
    cancelled: 'bg-surface-2 text-ink-500',
  };

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <PageBanner
        image={IMAGES.HOSPITAL}
        imagePos="50% 30%"
        badge="Veterinary Visits"
        title="My Appointments"
        subtitle="Track confirmation updates from veterinary clinics and doctors."
        actions={
          <>
        <Link to="/vets">
          <Button leftIcon={<Stethoscope className="h-4 w-4" />}>
            Find a Vet Clinic
          </Button>
        </Link>
          </>
        }
      />

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchAppointments} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No appointments requested yet"
          description="Browse nearby veterinary clinics and request an appointment for your pet."
          actionLabel="Explore Vet Finder"
          onAction={() => navigate('/vets')}
        />
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Approved & upcoming', value: counts.upcoming, icon: CalendarClock, tone: 'bg-brand-50 text-brand-700' },
              { label: 'Waiting for clinic', value: counts.waiting, icon: Hourglass, tone: 'bg-accent-50 text-accent-700' },
              { label: 'Completed visits', value: counts.completed, icon: CheckCircle2, tone: 'bg-success-50 text-success-700' },
              { label: 'Cancelled / rejected', value: counts.closed, icon: XCircle, tone: 'bg-surface-2 text-ink-700' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <Card key={label} padding="p-4" className="flex items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-2xl font-extrabold leading-none text-ink-900">{value}</p>
                  <p className="mt-1 text-[11px] font-bold text-ink-700">{label}</p>
                </div>
              </Card>
            ))}
          </div>

          {/* Tabs */}
          <div className="inline-flex rounded-2xl border border-line bg-surface-2/60 p-1">
            {[
              { id: 'upcoming', label: `Upcoming (${upcoming.length})` },
              { id: 'past', label: `Past & closed (${past.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  tab === t.id ? 'bg-ivory text-ink-900 shadow-soft-sm' : 'text-ink-700 hover:text-ink-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {list.length === 0 ? (
            <EmptyState
              icon={tab === 'upcoming' ? CalendarClock : CheckCircle2}
              title={tab === 'upcoming' ? 'No upcoming visits' : 'No past visits yet'}
              description={
                tab === 'upcoming'
                  ? 'Book a vet visit and it will show here until the day of the appointment.'
                  : 'Completed, cancelled and expired visits will be listed here.'
              }
              actionLabel={tab === 'upcoming' ? 'Book a vet visit' : undefined}
              onAction={tab === 'upcoming' ? () => navigate('/vets') : undefined}
            />
          ) : (
            <div className="space-y-4">
              {list.map((appt) => {
                const st = getAppointmentStatus(appt.status);
                const petName = getAppointmentPetName(appt);
                const canCancel =
                  tab === 'upcoming' && ['pending', 'confirmed'].includes(appt.status);
                const d = new Date(appt.date);
                const expired = String(appt.vetResponseNote || '').startsWith('Expired');

                return (
                  <Card key={appt._id} padding="p-0" className="overflow-hidden">
                    <div className="flex flex-col sm:flex-row">
                      {/* Date block */}
                      <div
                        className={`flex shrink-0 flex-row items-center justify-center gap-3 px-5 py-4 sm:w-32 sm:flex-col sm:gap-0 ${
                          DATE_TONE[appt.status] || DATE_TONE.pending
                        }`}
                      >
                        <span className="text-xs font-extrabold uppercase tracking-wider">
                          {d.toLocaleDateString('en-GB', { month: 'short' })}
                        </span>
                        <span className="font-display text-4xl font-extrabold leading-none">
                          {d.getDate()}
                        </span>
                        <span className="text-xs font-bold opacity-80">
                          {d.toLocaleDateString('en-GB', { weekday: 'short' })} · {appt.time}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={st.variant} dot>
                              {expired ? 'Expired' : st.label}
                            </Badge>
                            {petName && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                                <PawPrint className="h-3 w-3" />
                                {petName}
                              </span>
                            )}
                          </div>

                          <Link
                            to={`/vets/${appt.clinic?._id}`}
                            className="block font-display text-xl font-bold text-ink-900 hover:text-brand-600"
                          >
                            {appt.clinic?.name || 'Veterinary Clinic'}
                          </Link>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-ink-700">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-accent-600" />
                              {formatDate(appt.date)} at {appt.time}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <UserRound className="h-3.5 w-3.5 text-brand-500" />
                              {appt.doctor}
                            </span>
                          </div>

                          <p className="text-sm text-ink-900">
                            <span className="font-bold">Reason:</span> {appt.reason}
                          </p>

                          {appt.clinic?.address && (
                            <p className="flex items-start gap-1.5 text-xs text-ink-700">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                              {appt.clinic.address}
                            </p>
                          )}

                          <p className="text-[11px] text-ink-500">
                            {expired ? 'The date passed before the clinic confirmed.' : st.hint}
                          </p>

                          {appt.vetResponseNote && !expired && (
                            <div className="rounded-xl border-l-4 border-brand-500/50 bg-surface-2/70 px-3 py-2 text-xs text-ink-900">
                              <span className="font-bold">Clinic note:</span> {appt.vetResponseNote}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setDetailId(appt._id)}
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                          >
                            View details
                          </Button>
                          {appt.clinic?.phone && (
                            <a href={`tel:${appt.clinic.phone}`}>
                              <Button variant="outline" size="sm" fullWidth leftIcon={<Phone className="h-3.5 w-3.5" />}>
                                Call clinic
                              </Button>
                            </a>
                          )}
                          {canCancel && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setCancellingItem(appt)}
                              className="text-danger hover:bg-danger-50"
                              leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            >
                              Cancel
                            </Button>
                          )}
                          {!canCancel && appt.clinic?._id && ['cancelled', 'rejected'].includes(appt.status) && (
                            <Link to={`/vets/${appt.clinic._id}`}>
                              <Button variant="ghost" size="sm" fullWidth leftIcon={<CalendarClock className="h-3.5 w-3.5" />}>
                                Book again
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      <AppointmentDetailModal
        appointmentId={detailId}
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(cancellingItem)}
        onClose={() => setCancellingItem(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel Appointment?"
        message="Are you sure you want to cancel this veterinary appointment request?"
        confirmLabel="Cancel Appointment"
      />
    </PageTransition>
  );
};

export default MyAppointmentsPage;
