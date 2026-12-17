import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Phone, Stethoscope } from 'lucide-react';
import api from '../../api/axios';
import { Badge, Button, ErrorState, Modal, Skeleton } from '../ui';
import { formatDate } from '../../utils/formatters';
import {
  getAppointmentPetName,
  getAppointmentStatus,
} from '../../utils/appointmentStatus';
import { getFriendlyErrorMessage } from '../../utils/validators';

const Row = ({ label, children }) => (
  <div className="flex flex-col gap-0.5 border-b border-line/60 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:gap-4">
    <dt className="w-36 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-ink-500">
      {label}
    </dt>
    <dd className="min-w-0 text-sm font-semibold text-ink-900">{children}</dd>
  </div>
);

/**
 * Full appointment details. It loads the appointment fresh from the server every
 * time it opens, so the status and clinic note are never stale, and it works for
 * every status (pending, approved, rejected, completed, cancelled).
 */
const AppointmentDetailModal = ({ appointmentId, isOpen, onClose }) => {
  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !appointmentId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/appointments/${appointmentId}`)
      .then((res) => {
        if (active) setAppt(res.data?.data?.appointment || null);
      })
      .catch((err) => {
        if (active) setError(getFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, appointmentId]);

  const status = getAppointmentStatus(appt?.status);
  const petName = getAppointmentPetName(appt);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Appointment details"
      subtitle={appt ? status.hint : undefined}
      footer={
        <>
          {appt?.clinic?.phone && (
            <a href={`tel:${appt.clinic.phone}`}>
              <Button variant="outline" leftIcon={<Phone className="h-4 w-4" />}>
                Call clinic
              </Button>
            </a>
          )}
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : appt ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant={status.variant} dot>
              {status.label}
            </Badge>
            {petName && (
              <Badge variant="brand" size="sm">
                Pet: {petName}
              </Badge>
            )}
          </div>
          <dl>
            <Row label="Pet">{petName || 'Not specified'}</Row>
            <Row label="Veterinary clinic">
              <Link
                to={`/vets/${appt.clinic?._id}`}
                className="inline-flex items-center gap-1.5 text-brand-600 hover:underline"
              >
                <Stethoscope className="h-3.5 w-3.5" />
                {appt.clinic?.name || 'Veterinary Clinic'}
              </Link>
            </Row>
            <Row label="Doctor">{appt.doctor || 'Any Available Doctor'}</Row>
            <Row label="Date">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(appt.date)}
              </span>
            </Row>
            <Row label="Time">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {appt.time}
              </span>
            </Row>
            <Row label="Status">{status.label}</Row>
            <Row label="Reason for visit">{appt.reason}</Row>
            {(appt.clinic?.address || appt.clinic?.city) && (
              <Row label="Address">
                <span className="inline-flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {[appt.clinic.address, appt.clinic.area, appt.clinic.city]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </Row>
            )}
            <Row label="Notes from clinic">
              {appt.vetResponseNote ? (
                appt.vetResponseNote
              ) : (
                <span className="font-normal text-ink-500">
                  No notes or instructions from the clinic yet.
                </span>
              )}
            </Row>
            <Row label="Requested on">{formatDate(appt.createdAt)}</Row>
            <Row label="Last updated">{formatDate(appt.updatedAt)}</Row>
          </dl>
        </div>
      ) : null}
    </Modal>
  );
};

export default AppointmentDetailModal;
