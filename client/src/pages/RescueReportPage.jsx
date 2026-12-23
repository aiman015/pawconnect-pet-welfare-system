import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  LocateFixed,
  MapPin,
  Send,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import RescueMap from '../components/rescue/RescueMap';
import {
  RESCUE_CONDITION_OPTIONS,
  RESCUE_URGENCY_OPTIONS,
} from '../components/rescue/rescueConstants';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Select,
  Stepper,
  Textarea,
} from '../components/ui';
import { PET_SPECIES } from '../constants/theme';
import { shrinkImage } from '../components/ui/FileUpload';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../context/NotificationContext';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
  isValidImageFile,
} from '../utils/validators';
import { cn } from '../utils/cn';

const reportSchema = z.object({
  animalType: z.string().min(1, 'Please choose an animal type'),
  estimatedAge: z.string().trim().max(50).optional(),
  gender: z.enum(['male', 'female', 'unknown']),
  condition: z.string().min(1, 'Condition is required'),
  urgency: z.enum(['low', 'medium', 'high', 'critical']),
  city: z.string().trim().min(2, 'City is required').max(60),
  address: z.string().trim().min(4, 'Location address is required').max(250),
  dateTime: z.string().min(1, 'Date & time is required'),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe the animal and situation (at least 10 chars)')
    .max(1500),
  contactName: z.string().trim().min(2, 'Contact name is required'),
  contactPhone: z.string().trim().min(6, 'Contact phone is required'),
  contactEmail: z.string().trim().optional(),
});

// "Now" in the person's own time zone, in the format a datetime-local box needs.
// (toISOString() would give UTC, 5 hours behind Pakistan time.)
const localDateTimeInputValue = (date = new Date()) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

const RescueReportPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [pin, setPin] = useState({ lat: 33.6844, lng: 73.0479 });
  const [locating, setLocating] = useState(false);
  const [photos, setPhotos] = useState([]); // { file, preview }
  const [photoError, setPhotoError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      animalType: 'dog',
      estimatedAge: '',
      gender: 'unknown',
      condition: 'injured',
      urgency: 'high',
      city: user?.city || 'Islamabad',
      address: '',
      dateTime: localDateTimeInputValue(),
      description: '',
      contactName: user?.name || '',
      contactPhone: user?.phone || '',
      contactEmail: user?.email || '',
    },
  });

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
    };
  }, [photos]);

  const selectedUrgency = watch('urgency');
  const descriptionValue = watch('description');

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation unavailable. Tap the map to drop your pin.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setPin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('GPS pin placed! Confirm your street address below.');
      },
      () => {
        setLocating(false);
        toast.error('Location permission denied. Tap anywhere on the map to place a pin.');
      },
      { timeout: 7000 }
    );
  };

  // Big phone photos (often 6–12 MB) are made smaller here instead of being
  // refused, the same way the pet photo upload works.
  const handleAddPhotos = async (e) => {
    const input = e.target;
    const files = Array.from(input.files || []);
    input.value = '';
    if (files.length === 0) return;

    setPhotoError('');
    if (photos.length + files.length > 5) {
      setPhotoError('You can attach up to 5 photos maximum.');
      return;
    }

    const validEntries = [];
    for (const original of files) {
      let file = original;
      if (
        file.size > 5 * 1024 * 1024 &&
        file.type.startsWith('image/') &&
        file.type !== 'image/gif'
      ) {
        try {
          file = await shrinkImage(file, 5);
        } catch {
          // keep the original; the check below explains the problem
        }
      }
      const check = isValidImageFile(file, 5);
      if (!check.valid) {
        setPhotoError(
          original.type === '' || /heic|heif/i.test(original.type || original.name)
            ? 'This photo format is not supported. Please choose a JPG or PNG photo.'
            : check.error
        );
        return;
      }
      validEntries.push({ file, preview: URL.createObjectURL(file) });
    }

    setPhotos((prev) => [...prev, ...validEntries]);
  };

  const removePhoto = (index) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('animalType', values.animalType);
      formData.append('estimatedAge', values.estimatedAge || 'Unknown');
      formData.append('gender', values.gender);
      formData.append('condition', values.condition);
      formData.append('urgency', values.urgency);
      formData.append('dateTime', values.dateTime);
      formData.append('description', values.description);
      formData.append(
        'location',
        JSON.stringify({
          lat: pin.lat,
          lng: pin.lng,
          address: values.address,
          city: values.city,
        })
      );
      formData.append(
        'reporterContact',
        JSON.stringify({
          name: values.contactName,
          phone: values.contactPhone,
          email: values.contactEmail,
        })
      );
      photos.forEach((p) => {
        formData.append('photos', p.file);
      });

      const res = await api.post('/rescues', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const created = res.data?.data?.rescue;
      toast.success('Rescue report submitted! Rescuers have been notified.');
      if (user) refreshNotifications();
      navigate(`/rescue/${created._id}`, { replace: true });
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/rescue"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Rescue Cases
        </Link>
      </div>

      <PageBanner
        image={IMAGES.STRAY_DRAIN}
        imagePos="50% 45%"
        badge="Stray &amp; Rescue Reporting"
        title="Report a Stray or Injured Animal"
        subtitle="Drop a map pin, attach photos, and alert nearby rescuers and shelters."
      />

      {/* Prominent Shelter Guidance Notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-accent-500/60 bg-accent-50 p-4 text-xs text-ink-900 shadow-soft-sm dark:bg-accent-700/20 sm:text-sm"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
        <p>
          For real-world situations, please also contact your nearest local
          shelter or rescue organization for guidance on found or stray animals.
        </p>
      </div>

      <Card variant="subtle" padding="p-4">
        <Stepper
          currentStep={0}
          steps={[
            { label: 'Animal & Condition', description: 'Species, urgency & notes' },
            { label: 'Drop Map Pin', description: 'Exact location & photos' },
            { label: 'Alert Dispatch', description: 'Notify rescuers & shelters' },
          ]}
        />
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Section 1: Animal Details */}
        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-bold text-ink-900">
              1. Animal Details
            </h2>
          </CardHeader>
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Animal Type"
              required
              options={PET_SPECIES}
              error={errors.animalType?.message}
              {...register('animalType')}
            />
            <Input
              label="Estimated Age"
              placeholder="e.g., 6 months, Adult"
              error={errors.estimatedAge?.message}
              {...register('estimatedAge')}
            />
            <Select
              label="Gender (if known)"
              options={[
                { value: 'unknown', label: 'Unknown' },
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
              {...register('gender')}
            />
          </CardBody>
        </Card>

        {/* Section 2: Condition & Urgency */}
        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-bold text-ink-900">
              2. Condition &amp; Urgency
            </h2>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Animal Condition"
                required
                options={RESCUE_CONDITION_OPTIONS}
                error={errors.condition?.message}
                {...register('condition')}
              />
              <Input
                label="Date & Time Spotted"
                type="datetime-local"
                required
                error={errors.dateTime?.message}
                {...register('dateTime')}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-ink-900">
                Urgency Level <span className="text-danger">*</span>
              </label>
              <div className="grid gap-2.5 sm:grid-cols-4">
                {RESCUE_URGENCY_OPTIONS.map((opt) => {
                  const active = selectedUrgency === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setValue('urgency', opt.value, { shouldValidate: true })
                      }
                      className={cn(
                        'rounded-2xl border-2 p-3 text-left transition',
                        active
                          ? `${opt.ringClass} shadow-soft-sm`
                          : 'text-ink-700/15 bg-surface-2/35 text-ink-900 hover:bg-surface-2/70'
                      )}
                    >
                      <p className="text-sm font-extrabold">{opt.label}</p>
                      <p className="mt-0.5 text-[11px] opacity-85">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <Textarea
              label="Situation Description"
              required
              rows={3}
              maxLength={1500}
              value={descriptionValue}
              placeholder="Describe injuries, behavior, landmarks, collar/tag details..."
              error={errors.description?.message}
              {...register('description')}
            />
          </CardBody>
        </Card>

        {/* Section 3: Location Map Pin */}
        <Card>
          <CardHeader>
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900">
                <MapPin className="h-5 w-5 text-brand-500" />
                3. Exact Rescue Location
              </h2>
              <p className="text-xs text-ink-700">
                Click anywhere on the map to drop the pin, or tap &ldquo;Use My
                Current Location&rdquo;.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={locating}
              onClick={handleUseGps}
              leftIcon={<LocateFixed className="h-4 w-4 text-brand-500" />}
            >
              Use Current Location
            </Button>
          </CardHeader>
          <CardBody className="space-y-4">
            <RescueMap
              selectable
              selectedPin={pin}
              center={[pin.lat, pin.lng]}
              zoom={13}
              heightClass="h-72"
              showLegend={false}
              onSelectLocation={(coords) => {
                setPin(coords);
                toast.success('Rescue pin moved!');
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="City"
                required
                placeholder="e.g., Islamabad"
                error={errors.city?.message}
                {...register('city')}
              />
              <Input
                label="Street / Landmark Address"
                required
                placeholder="e.g., Near F-10 Markaz Gate"
                error={errors.address?.message}
                {...register('address')}
              />
            </div>
          </CardBody>
        </Card>

        {/* Section 4: Multi-Photo Upload */}
        <Card>
          <CardHeader>
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900">
                <Camera className="h-5 w-5 text-brand-500" />
                4. Animal Photos (up to 5)
              </h2>
              <p className="text-xs text-ink-700">
                Clear photos help rescuers assess injuries and spot the animal
                quickly.
              </p>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink-700/25 bg-surface-2/40 p-6 text-center transition hover:border-brand-500">
              <Camera className="mb-2 h-7 w-7 text-brand-500" />
              <span className="text-sm font-bold text-ink-900">
                Click to select up to 5 photos (JPEG, PNG, WEBP, GIF · max 5MB each)
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={handleAddPhotos}
                className="hidden"
              />
            </label>

            {photoError && (
              <p className="text-xs font-bold text-danger">{photoError}</p>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {photos.map((p, idx) => (
                  <div
                    key={p.preview}
                    className="relative overflow-hidden rounded-xl border border-ink-700/15 bg-surface-2"
                  >
                    <img
                      src={p.preview}
                      alt={`Upload preview ${idx + 1}`}
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Remove photo"
                      className="absolute right-1.5 top-1.5 rounded-lg bg-ink-900/80 p-1 bg-ivory hover:bg-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Section 5: Reporter Contact */}
        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-bold text-ink-900">
              5. Reporter Contact Details
            </h2>
          </CardHeader>
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Your Name"
              required
              error={errors.contactName?.message}
              {...register('contactName')}
            />
            <Input
              label="Phone Number"
              required
              placeholder="+92 300 ..."
              error={errors.contactPhone?.message}
              {...register('contactPhone')}
            />
            <Input
              label="Email (optional)"
              type="email"
              error={errors.contactEmail?.message}
              {...register('contactEmail')}
            />
          </CardBody>
        </Card>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          leftIcon={<Send className="h-4 w-4" />}
        >
          {isSubmitting ? 'Submitting Rescue Report…' : 'Submit Rescue Report'}
        </Button>
      </form>
    </PageTransition>
  );
};

export default RescueReportPage;

