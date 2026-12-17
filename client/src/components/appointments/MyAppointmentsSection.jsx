import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import api from '../../api/axios';
import { Badge } from '../ui';
import AppointmentDetailModal from './AppointmentDetailModal';
import usePolling from '../../hooks/usePolling';
import { formatDate } from '../../utils/formatters';
import {
  getAppointmentPetName,
  getAppointmentStatus,
} from '../../utils/appointmentStatus';

/**
 * Vet appointments of the logged-in adopter, shown inside "My Applications".
 * Re-reads the server every 30 s (and on tab focus) so a vet's approval or
 * rejection appears without a manual refresh.
 */
const MyAppointmentsSection = () => {
  const [appointments, setAppointments] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/appointments/my');
      setAppointments((res.data?.data?.appointments || [] || []).filter((a) => !['cancelled', 'rejected'].includes(a.status)));
    } catch {
      /* keep the last known list on a background failure */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  usePolling(load, 30000);

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
          <CalendarCheck className="h-4 w-4 text-brand-500" />
          Vet Appointments
        </h3>
        <Link to="/appointments" className="text-xs font-bold text-brand-600 hover:underline">
          View all
        </Link>
      </div>

      {loaded && appointments.length === 0 ? (
        <p className="text-xs text-ink-500">
          No upcoming vet visits.{' '}
          <Link to="/vets" className="font-bold text-brand-600 underline">
            Book a vet visit
          </Link>
        </p>
      ) : (
        <div className="space-y-2">
          {appointments.slice(0, 5).map((appt) => {
            const st = getAppointmentStatus(appt.status);
            const pet = getAppointmentPetName(appt);
            return (
              <button
                type="button"
                key={appt._id}
                onClick={() => setOpenId(appt._id)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5 text-left transition hover:border-brand-300"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink-900">
                    {pet ? `${pet} · ` : ''}
                    {appt.clinic?.name || 'Veterinary clinic'}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    {formatDate(appt.date)} · {appt.time}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant={st.variant} size="sm">
                    {st.label}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-ink-500" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AppointmentDetailModal
        appointmentId={openId}
        isOpen={Boolean(openId)}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
};

export default MyAppointmentsSection;
