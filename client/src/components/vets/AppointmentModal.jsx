import { IMAGES } from '../../constants/images';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { CalendarCheck, Check } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
} from '../../utils/validators';

// Dates use the user's local time (toISOString would use UTC and can be a day off)
const pad = (n) => String(n).padStart(2, '0');
const toLocalDate = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const tomorrow = () => toLocalDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

// FR-VET-11: a slot is unavailable if its date and time are not in the future
const isPastSlot = (date, time) => {
  if (!date || !time) return false;
  const when = new Date(`${date}T${time}:00`);
  return !Number.isNaN(when.getTime()) && when <= new Date();
};

const appointmentSchema = z.object({
  pet: z.string().optional(),
  adoptablePet: z.string().optional(),
  doctor: z.string().optional(),
  date: z.string().min(1, 'Please choose an appointment date'),
  time: z.string().min(1, 'Please select a preferred time'),
  reason: z
    .string()
    .trim()
    .min(5, 'Please describe the reason for your visit (at least 5 chars)')
    .max(500, 'Reason cannot exceed 500 characters'),
}).refine((v) => !isPastSlot(v.date, v.time), {
  path: ['time'],
  message: 'Please choose a future date and time.',
});

const AppointmentModal = ({ isOpen, onClose, clinic, onBooked }) => {
  const { isAuthenticated } = useAuth();
  const [pets, setPets] = useState([]);
  // Pets the user has applied to adopt/foster: lets adopters book a vet visit for them
  const [appliedPets, setAppliedPets] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [isClinicClosedDay, setIsClinicClosedDay] = useState(false);
  const [hoursKnown, setHoursKnown] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      pet: '',
      adoptablePet: '',
      doctor: 'Any Available Doctor',
      date: tomorrow(),
      time: '11:00',
      reason: '',
    },
  });

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    api
      .get('/pets')
      .then((res) => {
        const list = res.data?.data?.pets || [];
        setPets(list);
        reset({
          pet: list[0]?._id || '',
          doctor: clinic?.doctors?.[0]?.name || 'Any Available Doctor',
          date: tomorrow(),
          time: '11:00',
          reason: '',
        });
      })
      .catch(() => {});
  }, [isOpen, isAuthenticated, clinic, reset]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    api
      .get('/adoptions/requests/mine')
      .then((res) => {
        const seen = new Set();
        const list = [];
        (res.data?.data?.requests || [])
          .filter((r) => ['pending', 'approved'].includes(r.status) && r.pet?._id)
          .forEach((r) => {
            if (!seen.has(r.pet._id)) {
              seen.add(r.pet._id);
              list.push({ _id: r.pet._id, name: r.pet.name, species: r.pet.species });
            }
          });
        setAppliedPets(list);
      })
      .catch(() => setAppliedPets([]));
  }, [isOpen, isAuthenticated]);

  const selectedDoctor = watch('doctor');
  const selectedDate = watch('date');
  const selectedTime = watch('time');
  const reasonValue = watch('reason');

  useEffect(() => {
    if (!isOpen || !clinic?._id || !selectedDate) return;
    setSlotsLoading(true);
    api
      .get('/appointments/slots', {
        params: {
          clinicId: clinic._id,
          date: selectedDate,
          doctor: selectedDoctor || 'Any Available Doctor',
        },
      })
      .then((res) => {
        const list = res.data?.data?.slots || [];
        const closed = Boolean(res.data?.data?.isClosed);
        setHoursKnown(res.data?.data?.hoursKnown !== false);
        setSlots(list);
        setIsClinicClosedDay(closed);
        const firstFree = list.find(
          (s) => !s.isBooked && !isPastSlot(selectedDate, s.time)
        );
        if (firstFree) {
          setValue('time', firstFree.time, { shouldValidate: true });
        } else {
          setValue('time', '', { shouldValidate: false });
        }
      })
      .catch(() => {
        setSlots([]);
      })
      .finally(() => setSlotsLoading(false));
  }, [isOpen, clinic?._id, selectedDate, selectedDoctor, setValue]);

  const onSubmit = async (values) => {
    try {
      const payload = {
        clinic: clinic._id,
        doctor: values.doctor || 'Any Available Doctor',
        pet: values.pet || undefined,
        adoptablePet: values.adoptablePet || undefined,
        date: values.date,
        time: values.time,
        reason: values.reason,
      };
      const res = await api.post('/appointments', payload);
      toast.success(
        res.data?.message || 'Appointment request submitted!'
      );
      onBooked?.(res.data?.data?.appointment);
      onClose?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  if (!isAuthenticated) {
    return (
      <Modal
        image={IMAGES.HOSPITAL}
        eyebrow="Veterinary visit"
        isOpen={isOpen}
        onClose={onClose}
        size="sm"
        title="Sign In to Book Appointment"
        subtitle={clinic?.name}
      >
        <div className="space-y-4 text-center">
          <p className="text-sm text-ink-700">
            Please sign in to request a veterinary appointment and link your pet&apos;s
            medical summary.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Link to="/login">
              <Button>Sign In Now</Button>
            </Link>
          </div>
        </div>
      </Modal>
    );
  }

  const doctorOptions = [
    { value: 'Any Available Doctor', label: 'Any Available Doctor' },
    ...(clinic?.doctors || []).map((d) => ({
      value: d.name,
      label: `${d.name} (${d.specialization})`,
    })),
  ];

  return (
    <Modal
      image={IMAGES.VET_PUPPY}
      eyebrow="Veterinary visit"
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Request Appointment"
      subtitle={clinic?.name}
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
            {isSubmitting ? 'Submitting…' : 'Send Request'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {pets.length > 0 && (
          <Select
            label="Select Pet"
            options={[
              { value: '', label: 'General Consultation / Unlisted Pet' },
              ...pets.map((p) => ({
                value: p._id,
                label: `${p.name} (${p.species})`,
              })),
            ]}
            {...register('pet')}
          />
        )}

        {appliedPets.length > 0 && (
          <Select
            label="Pet you are adopting / fostering"
            options={[
              { value: '', label: 'Not for a specific listing' },
              ...appliedPets.map((p) => ({
                value: p._id,
                label: `${p.name}${p.species ? ` (${p.species})` : ''}`,
              })),
            ]}
            {...register('adoptablePet')}
          />
        )}

        <Select
          label="Preferred Veterinarian"
          options={doctorOptions}
          {...register('doctor')}
        />

        <div className="space-y-3">
          <Input
            label="Preferred Date"
            type="date"
            min={toLocalDate(new Date())}
            required
            error={errors.date?.message}
            {...register('date')}
          />

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-ink-700">
              Available Time Slots
            </label>
            {!hoursKnown && !isClinicClosedDay && (
              <p className="mb-2 rounded-xl bg-accent-50 p-3 text-xs font-bold text-ink-900">
                This clinic has not listed its opening hours. Pick a time that suits you; the clinic
                will confirm it or suggest another time.
              </p>
            )}
            {slotsLoading ? (
              <p className="text-xs text-ink-700">Checking free slots…</p>
            ) : isClinicClosedDay ? (
              <p className="rounded-xl bg-danger-50 p-3 text-xs font-bold text-danger">
                The clinic is closed on this day of the week. Please pick another date.
              </p>
            ) : slots.length === 0 ? (
              <p className="text-xs text-ink-700">No slots available for this date.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {slots.map((slot) => {
                  const isSelected = selectedTime === slot.time;
                  const unavailable =
                    slot.isBooked || isPastSlot(selectedDate, slot.time);
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={unavailable}
                      title={slot.isBooked ? 'Already booked' : unavailable ? 'This time has passed' : undefined}
                      onClick={() =>
                        setValue('time', slot.time, { shouldValidate: true })
                      }
                      className={`rounded-xl border px-2 py-2 text-xs font-extrabold transition ${
                        unavailable
                                                    ? 'cursor-not-allowed border-ink-700/10 bg-surface-2/50 text-ink-700/45 line-through'
                          : isSelected
                          ? 'border-brand-500 bg-brand-500 text-white shadow-xs'
                          : 'border-ink-700/15 bg-white text-ink-900 hover:border-brand-500 hover:bg-brand-50'
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.time?.message && (
              <p className="mt-1 text-xs font-bold text-danger">
                {errors.time.message}
              </p>
            )}
          </div>
        </div>

        <Textarea
          label="Reason for Visit"
          required
          rows={3}
          maxLength={500}
          value={reasonValue}
          placeholder="e.g., Annual Rabies booster, ear itching checkup, dental exam..."
          error={errors.reason?.message}
          {...register('reason')}
        />

        <div className="flex items-center gap-2 rounded-xl bg-surface-2/60 px-3.5 py-2.5 text-xs text-ink-700">
          <CalendarCheck className="h-4 w-4 shrink-0 text-brand-500" />
          <span>
            Track confirmation updates under &ldquo;My Appointments&rdquo; and in
            your notification bell.
          </span>
        </div>
      </form>
    </Modal>
  );
};

export default AppointmentModal;

