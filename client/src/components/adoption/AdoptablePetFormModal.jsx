import { IMAGES } from '../../constants/images';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Camera, Check, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import { PET_SPECIES } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  applyServerErrors,
  firstFormError,
  getFriendlyErrorMessage,
  isValidImageFile,
  numberField,
} from '../../utils/validators';

// Accepts "8 months", "1.5 years", "3 weeks", or words like "Adult" / "Puppy".
const AGE_PATTERN =
  /^(\d+(\.\d+)?)\s*(day|days|week|weeks|wk|wks|month|months|mo|mos|year|years|yr|yrs)$/i;
const AGE_WORDS = /^(newborn|baby|puppy|kitten|young|juvenile|adult|senior|unknown)$/i;

const isValidAgeText = (value) => {
  const v = String(value || '').trim();
  if (AGE_WORDS.test(v)) return true;
  const match = AGE_PATTERN.exec(v);
  if (!match) return false;
  const amount = Number(match[1]);
  const unit = match[3].toLowerCase();
  if (amount <= 0) return false;
  if (unit.startsWith('y')) return amount <= 30;
  if (unit.startsWith('mo') || unit.startsWith('month')) return amount <= 360;
  if (unit.startsWith('w')) return amount <= 1560;
  return amount <= 10950;
};

const adoptableSchema = z.object({
  name: z.string().trim().min(1, 'Pet name is required').max(60),
  species: z.string().min(1, 'Species is required'),
  breed: z.string().trim().max(80).optional(),
  age: z
    .string()
    .trim()
    .min(1, 'Age is required')
    .refine(
      (v) => isValidAgeText(v),
      'Enter age like "8 months" or "2 years" (no negative numbers), or Puppy / Adult / Senior'
    ),
  size: z.enum(['small', 'medium', 'large']),
  gender: z.enum(['male', 'female', 'unknown']),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(60, 'City cannot exceed 60 characters')
    .refine((v) => /^[\p{L}][\p{L}\s.'-]*$/u.test(v), 'City can only contain letters and spaces'),
  listingType: z.enum(['adoption', 'foster', 'both']),
  energyLevel: z.enum(['low', 'medium', 'high']),
  vaccinationStatus: z.string(),
  healthStatus: z.string().trim().optional(),
  personalityTraitsText: z.string().optional(),
  adoptionFee: numberField('Adoption fee', { max: 500000, integer: true }),
  specialNeeds: z.string().trim().optional(),
  rescueStory: z.string().trim().max(1500).optional(),
  goodWithChildren: z.boolean(),
  goodWithPets: z.boolean(),
});

// Private owners may only ask a small re-homing fee (stops pet selling).
export const OWNER_FEE_CAP = 5000;

// "2 years" / "8 months" from a date of birth, for filling the form from My Pets.
const ageFromBirth = (dob) => {
  if (!dob) return '';
  const months = Math.floor((Date.now() - new Date(dob).getTime()) / (30.44 * 86400000));
  if (!Number.isFinite(months) || months < 0) return '';
  if (months < 1) return 'Newborn';
  if (months < 24) return `${months} months`;
  return `${Math.floor(months / 12)} years`;
};

// Pet profile vaccination status -> listing vaccination options.
const LISTING_VACCINE = {
  up_to_date: 'up_to_date',
  due_soon: 'due_soon',
  not_applicable: 'not_applicable',
  overdue: 'partial',
  unknown: 'partial',
};

const AdoptablePetFormModal = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');
  const [myPets, setMyPets] = useState([]);
  const [sourcePetId, setSourcePetId] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adoptableSchema),
    defaultValues: {
      name: '',
      species: 'dog',
      breed: '',
      age: '',
      size: 'medium',
      gender: 'unknown',
      city: user?.city || 'Islamabad',
      listingType: 'both',
      energyLevel: 'medium',
      vaccinationStatus: 'up_to_date',
      healthStatus: 'Healthy & vet-checked',
      personalityTraitsText: 'Gentle, Playful, Affectionate',
      adoptionFee: '0',
      specialNeeds: '',
      rescueStory: '',
      goodWithChildren: true,
      goodWithPets: true,
    },
  });

  // Owners can list one of their own pets; its profile fills the form.
  useEffect(() => {
    if (!isOpen || !isOwner) return;
    api
      .get('/pets')
      .then((res) => setMyPets(res.data?.data?.pets || []))
      .catch(() => setMyPets([]));
  }, [isOpen, isOwner]);

  const handlePickMyPet = (e) => {
    const id = e.target.value;
    setSourcePetId(id);
    const pet = myPets.find((p) => (p._id || p.id) === id);
    if (!pet) return;
    const opts = { shouldValidate: true, shouldDirty: true };
    setValue('name', pet.name || '', opts);
    if (pet.species) setValue('species', pet.species, opts);
    setValue('breed', pet.breed || '', opts);
    if (['male', 'female'].includes(pet.gender)) setValue('gender', pet.gender, opts);
    const age = ageFromBirth(pet.dateOfBirth);
    if (age) setValue('age', age, opts);
    setValue('vaccinationStatus', LISTING_VACCINE[pet.vaccinationStatus] || 'partial', opts);
    const conditions = Array.isArray(pet.medicalConditions) ? pet.medicalConditions.filter(Boolean) : [];
    setValue('healthStatus', conditions.length ? `Known conditions: ${conditions.join(', ')}` : 'Healthy & vet-checked', opts);
    if (pet.specialCare) setValue('specialNeeds', pet.specialCare, opts);
  };

  const handlePhotoAdd = (e) => {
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
    if (isOwner && Number(values.adoptionFee || 0) > OWNER_FEE_CAP) {
      setError('adoptionFee', {
        type: 'manual',
        message: `A private re-homing fee can be at most Rs ${OWNER_FEE_CAP.toLocaleString()}.`,
      });
      toast.error(`Re-homing fee can be at most Rs ${OWNER_FEE_CAP.toLocaleString()}.`);
      return;
    }
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('species', values.species);
      formData.append('breed', values.breed || 'Mixed Breed');
      formData.append('age', values.age);
      formData.append('size', values.size);
      formData.append('gender', values.gender);
      formData.append('city', values.city);
      formData.append('listingType', values.listingType);
      formData.append('energyLevel', values.energyLevel);
      formData.append('vaccinationStatus', values.vaccinationStatus);
      formData.append('healthStatus', values.healthStatus || 'Healthy');
      formData.append('adoptionFee', values.adoptionFee || '0');
      formData.append('specialNeeds', values.specialNeeds || '');
      formData.append('rescueStory', values.rescueStory || '');
      formData.append('goodWithChildren', String(values.goodWithChildren));
      formData.append('goodWithPets', String(values.goodWithPets));

      const traits = String(values.personalityTraitsText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      formData.append('personalityTraits', JSON.stringify(traits));

      photos.forEach((p) => formData.append('photos', p.file));
      if (isOwner && sourcePetId) formData.append('sourcePet', sourcePetId);

      const res = await api.post('/adoptions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(res.data?.message || 'Pet listed for adoption!');
      reset();
      setPhotos([]);
      setSourcePetId('');
      onCreated?.(res.data?.data?.pet);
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
      image={IMAGES.PETS_AT_HOME}
      eyebrow="Adoption & foster"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Post Pet for Adoption or Foster"
      subtitle="Share health status, personality traits, and rescue story to attract matched adopters"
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
            {isSubmitting ? 'Publishing…' : 'Publish Listing'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4" noValidate>
        {isOwner && myPets.length > 0 && (
          <div className="rounded-2xl border border-brand-500/20 bg-brand-50/50 p-4">
            <Select
              label="List one of my pets (optional)"
              value={sourcePetId}
              onChange={handlePickMyPet}
              options={[
                { value: '', label: 'A pet not in My Pets' },
                ...myPets.map((p) => ({ value: p._id || p.id, label: `${p.name} (${p.species})` })),
              ]}
            />
            <p className="mt-1.5 text-xs text-ink-700">
              Fills the form from the pet&apos;s profile. When an adoption is approved, the pet
              leaves your My Pets and its care reminders stop.
            </p>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Pet Name"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Select
            label="Species"
            required
            options={PET_SPECIES}
            {...register('species')}
          />
          <Input
            label="Breed"
            placeholder="e.g., Golden Mix"
            error={errors.breed?.message}
            {...register('breed')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label="Age"
            required
            placeholder="e.g., 1.5 years"
            error={errors.age?.message}
            {...register('age')}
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
          <Select
            label="Size"
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
            {...register('size')}
          />
          <Input
            label="City"
            required
            error={errors.city?.message}
            {...register('city')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Listing Type"
            options={[
              { value: 'both', label: 'Adoption & Foster' },
              { value: 'adoption', label: 'Adoption Only' },
              { value: 'foster', label: 'Temporary Foster' },
            ]}
            {...register('listingType')}
          />
          <Select
            label="Energy Level"
            options={[
              { value: 'low', label: 'Low Energy' },
              { value: 'medium', label: 'Medium Energy' },
              { value: 'high', label: 'High Energy' },
            ]}
            {...register('energyLevel')}
          />
          <Input
            label={isOwner ? `Re-homing Fee (PKR, max ${OWNER_FEE_CAP.toLocaleString()})` : 'Adoption Fee (PKR)'}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            error={errors.adoptionFee?.message}
            onKeyDown={(e) => {
              if (['-', '+', 'e', 'E', '.'].includes(e.key)) e.preventDefault();
            }}
            {...register('adoptionFee')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Vaccination Status"
            options={[
              { value: 'up_to_date', label: 'Up to Date' },
              { value: 'partial', label: 'Partially Vaccinated' },
              { value: 'due_soon', label: 'Booster Due Soon' },
              { value: 'not_applicable', label: 'Not Applicable' },
            ]}
            {...register('vaccinationStatus')}
          />
          <Input
            label="Personality Traits (comma separated)"
            {...register('personalityTraitsText')}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/60 px-4 py-2.5 text-xs font-bold text-ink-900">
            <span>Good with children</span>
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-500"
              {...register('goodWithChildren')}
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/60 px-4 py-2.5 text-xs font-bold text-ink-900">
            <span>Good with other pets</span>
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-500"
              {...register('goodWithPets')}
            />
          </label>
        </div>

        <Input
          label="Special Needs (optional)"
          placeholder="Diet, medication, or quiet home requirements"
          {...register('specialNeeds')}
        />

        <Textarea
          label="Rescue Story"
          rows={2}
          placeholder="Tell potential adopters about this pet's journey..."
          {...register('rescueStory')}
        />

        <div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-700/25 bg-surface-2/40 p-4 text-xs font-bold text-ink-900 hover:border-brand-500">
            <Camera className="h-4 w-4 text-brand-500" />
            <span>Upload Pet Photos (up to 5)</span>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handlePhotoAdd}
              className="hidden"
            />
          </label>
          {photoError && (
            <p className="mt-1 text-xs font-bold text-danger">{photoError}</p>
          )}
          {photos.length > 0 && (
            <div className="mt-2 grid grid-cols-5 gap-2">
              {photos.map((p, idx) => (
                <div key={p.preview} className="relative overflow-hidden rounded-xl">
                  <img
                    src={p.preview}
                    alt="Preview"
                    className="h-16 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute right-1 top-1 rounded bg-ink-900/80 p-1 bg-ivory hover:bg-danger"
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

export default AdoptablePetFormModal;

