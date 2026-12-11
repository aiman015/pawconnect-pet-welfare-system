import { IMAGES } from '../../constants/images';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Camera, Check, LocateFixed, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import { PET_SPECIES } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  applyServerErrors,
  dateTimeField,
  emailField,
  firstFormError,
  getFriendlyErrorMessage,
  isValidImageFile,
  nowDateTimeInput,
  personNameField,
  phoneField,
} from '../../utils/validators';

const postSchema = z.object({
  type: z.enum(['lost', 'found']),
  petName: z.string().trim().max(60).optional(),
  species: z.string().min(1, 'Species is required'),
  breed: z.string().trim().max(80).optional(),
  color: z.string().trim().min(2, 'Color description is required').max(80),
  size: z.enum(['small', 'medium', 'large']),
  gender: z.enum(['male', 'female', 'unknown']),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(60, 'City cannot exceed 60 characters')
    .refine((v) => /^[\p{L}][\p{L}\s.'-]*$/u.test(v), 'City can only contain letters and spaces'),
  area: z.string().trim().max(80).optional(),
  address: z.string().trim().min(3, 'Address / landmark is required'),
  dateTime: dateTimeField('Date & time', { when: 'past', maxDaysBack: 365 }),
  collarTagInfo: z.string().trim().max(160).optional(),
  microchipInfo: z.string().trim().max(100).optional(),
  specialMarks: z.string().trim().max(250).optional(),
  condition: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1200).optional(),
  contactName: personNameField('Contact name'),
  contactPhone: phoneField({ required: true, label: 'Contact phone' }),
  contactEmail: emailField(),
});

const LostFoundFormModal = ({
  isOpen,
  onClose,
  defaultType = 'lost',
  onCreated,
}) => {
  const { user } = useAuth();
  const [coords, setCoords] = useState({ lat: 33.6844, lng: 73.0479 });
  const [locating, setLocating] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(postSchema),
    defaultValues: {
      type: defaultType,
      petName: '',
      species: 'dog',
      breed: '',
      color: '',
      size: 'medium',
      gender: 'unknown',
      city: user?.city || 'Islamabad',
      area: user?.area || '',
      address: '',
      dateTime: nowDateTimeInput(),
      collarTagInfo: '',
      microchipInfo: '',
      specialMarks: '',
      condition: '',
      description: '',
      contactName: user?.name || '',
      contactPhone: user?.phone || '',
      contactEmail: user?.email || '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setPhotoError('');
    setPhotos([]);
    reset({
      type: defaultType,
      petName: '',
      species: 'dog',
      breed: '',
      color: '',
      size: 'medium',
      gender: 'unknown',
      city: user?.city || 'Islamabad',
      area: user?.area || '',
      address: '',
      dateTime: nowDateTimeInput(),
      collarTagInfo: '',
      microchipInfo: '',
      specialMarks: '',
      condition: '',
      description: '',
      contactName: user?.name || '',
      contactPhone: user?.phone || '',
      contactEmail: user?.email || '',
    });
  }, [isOpen, defaultType, user, reset]);

  const currentType = watch('type');

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('Coordinates captured!');
      },
      () => {
        setLocating(false);
        toast.error('Location permission denied. Enter city & address manually.');
      },
      { timeout: 6000 }
    );
  };

  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setPhotoError('');
    if (photos.length + files.length > 5) {
      setPhotoError('Maximum 5 photos allowed.');
      return;
    }
    const next = [];
    for (const file of files) {
      const check = isValidImageFile(file, 5);
      if (!check.valid) {
        setPhotoError(check.error);
        return;
      }
      next.push({ file, preview: URL.createObjectURL(file) });
    }
    setPhotos((prev) => [...prev, ...next]);
    e.target.value = '';
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('type', values.type);
      if (values.type === 'lost' && values.petName) {
        formData.append('petName', values.petName);
      }
      formData.append('species', values.species);
      formData.append('breed', values.breed || '');
      formData.append('color', values.color);
      formData.append('size', values.size);
      formData.append('gender', values.gender);
      formData.append('dateTime', new Date(values.dateTime).toISOString());
      formData.append('collarTagInfo', values.collarTagInfo || '');
      formData.append('microchipInfo', values.microchipInfo || '');
      formData.append('specialMarks', values.specialMarks || '');
      if (values.type === 'found' && values.condition) {
        formData.append('condition', values.condition);
      }
      formData.append('description', values.description || '');
      formData.append(
        'lastSeenOrFoundLocation',
        JSON.stringify({
          city: values.city,
          area: values.area || '',
          address: values.address,
          lat: coords.lat,
          lng: coords.lng,
        })
      );
      formData.append(
        'contact',
        JSON.stringify({
          name: values.contactName,
          phone: values.contactPhone,
          email: values.contactEmail || '',
        })
      );
      photos.forEach((p) => formData.append('photos', p.file));

      const res = await api.post('/lostfound', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const matchesCount = res.data?.data?.matchesFound || 0;
      toast.success(
        matchesCount > 0
          ? `Posted! ${matchesCount} possible high-confidence match(es) detected!`
          : 'Post published!'
      );
      onCreated?.(res.data?.data?.post);
      onClose?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const onInvalid = (formErrors) => {
    toast.error(firstFormError(formErrors) || 'Please fix the highlighted fields.');
  };

  return (
    <Modal
      image={IMAGES.LOST_POSTER_ALT}
      eyebrow="Lost & found"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        currentType === 'lost'
          ? 'Report a Lost Pet'
          : 'Report a Found Animal'
      }
      subtitle="Our smart matcher checks opposite posts for breed, color, marks, and location"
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
            {isSubmitting ? 'Publishing…' : 'Publish Post'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Post Type"
            required
            options={[
              { value: 'lost', label: 'Lost Pet' },
              { value: 'found', label: 'Found Pet' },
            ]}
            {...register('type')}
          />
          {currentType === 'lost' ? (
            <Input
              label="Pet Name"
              placeholder="e.g., Bruno"
              error={errors.petName?.message}
              {...register('petName')}
            />
          ) : (
            <Input
              label="Observed Condition"
              placeholder="e.g., Healthy, Scared, Injured"
              error={errors.condition?.message}
              {...register('condition')}
            />
          )}
          <Select
            label="Species"
            required
            options={PET_SPECIES}
            {...register('species')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label="Breed"
            placeholder="e.g., Beagle"
            {...register('breed')}
          />
          <Input
            label="Color"
            required
            placeholder="e.g., Brown & White"
            error={errors.color?.message}
            {...register('color')}
          />
          <Select
            label="Size"
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
            {...register('size')}
          />
          <Select
            label="Gender"
            options={[
              { value: 'unknown', label: 'Unknown' },
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
            ]}
            {...register('gender')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="City"
            required
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="Area / Sector"
            placeholder="e.g., F-7 Markaz"
            error={errors.area?.message}
            {...register('area')}
          />
          <Input
            label={currentType === 'lost' ? 'Last Seen Date/Time' : 'Found Date/Time'}
            type="datetime-local"
            required
            max={nowDateTimeInput()}
            error={errors.dateTime?.message}
            {...register('dateTime')}
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <Input
            label="Street / Landmark Address"
            required
            placeholder="e.g., Near Street 14 Park Gate"
            wrapperClassName="flex-1"
            error={errors.address?.message}
            {...register('address')}
          />
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={locating}
            onClick={handleUseGps}
            leftIcon={<LocateFixed className="h-4 w-4 text-brand-500" />}
          >
            Capture GPS
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Collar / Tag Details"
            placeholder="e.g., Blue nylon collar"
            error={errors.collarTagInfo?.message}
            {...register('collarTagInfo')}
          />
          <Input
            label="Microchip Info"
            placeholder="If available"
            error={errors.microchipInfo?.message}
            {...register('microchipInfo')}
          />
          <Input
            label="Special Marks"
            placeholder="e.g., White star on chest"
            error={errors.specialMarks?.message}
            {...register('specialMarks')}
          />
        </div>

        <Textarea
          label="Description"
          rows={2}
          placeholder="Temperament, how lost/found, distinguishing behaviors..."
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Contact Name"
            required
            error={errors.contactName?.message}
            {...register('contactName')}
          />
          <Input
            label="Phone"
            required
            type="tel"
            inputMode="tel"
            placeholder="0300 1234567"
            error={errors.contactPhone?.message}
            {...register('contactPhone')}
          />
          <Input
            label="Email (optional)"
            type="email"
            {...register('contactEmail')}
          />
        </div>

        {/* Multi-photo */}
        <div>
          <label className="mb-1.5 block text-sm font-bold text-ink-900">
            Photos (up to 5)
          </label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-700/25 bg-surface-2/40 p-4 text-xs font-bold text-ink-900 hover:border-brand-500">
            <Camera className="h-4 w-4 text-brand-500" />
            <span>Add Photos (JPEG, PNG, WEBP, max 5MB)</span>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </label>
          {photoError && (
            <p className="mt-1 text-xs font-bold text-danger">{photoError}</p>
          )}
          {photos.length > 0 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {photos.map((p, idx) => (
                <div key={p.preview} className="relative overflow-hidden rounded-xl">
                  <img
                    src={p.preview}
                    alt="Preview"
                    className="h-20 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute right-1 top-1 rounded-md bg-ink-900/80 p-1 bg-ivory hover:bg-danger"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default LostFoundFormModal;

