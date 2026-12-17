import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Calendar, Clock, Eye, MapPin, Phone, Stethoscope, XCircle } from 'lucide-react';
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
        <div className="space-y-4">
          {appointments.map((appt) => {
            const st = getAppointmentStatus(appt.status);
            const petName = getAppointmentPetName(appt);
            const canCancel = ['pending', 'confirmed'].includes(appt.status);

            return (
              <Card key={appt._id} padding="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={st.variant} dot>
                        {st.label}
                      </Badge>
                      {petName && (
                        <Badge variant="brand" size="sm">
                          Pet: {petName}
                        </Badge>
                      )}
                    </div>

                    <Link
                      to={`/vets/${appt.clinic?._id}`}
                      className="block font-display text-xl font-bold text-ink-900 hover:bg-brand-500"
                    >
                      {appt.clinic?.name || 'Veterinary Clinic'}
                    </Link>

                    <div className="flex flex-wrap gap-4 text-xs font-bold text-ink-700">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 bg-brand-500" />
                        {formatDate(appt.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 bg-accent-500" />
                        {appt.time}
                      </span>
                      <span>Doctor: {appt.doctor}</span>
                    </div>

                    <p className="text-sm text-ink-900">
                      <strong>Reason:</strong> {appt.reason}
                    </p>

                    {appt.clinic?.address && (
                      <p className="flex items-center gap-1.5 text-xs text-ink-700">
                        <MapPin className="h-3.5 w-3.5 bg-brand-500" />
                        {appt.clinic.address}
                      </p>
                    )}

                    {appt.vetResponseNote && (
                      <div className="rounded-xl bg-surface-2/70 px-3 py-2 text-xs font-semibold text-ink-900">
                        Clinic Note: {appt.vetResponseNote}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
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
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Phone className="h-3.5 w-3.5" />}
                        >
                          Call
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
                  </div>
                </div>
              </Card>
            );
          })}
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
