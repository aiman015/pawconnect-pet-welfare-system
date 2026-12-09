import { IMAGES } from '../../constants/images';
import { useState } from 'react';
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
  getFriendlyErrorMessage,
  isValidImageFile,
} from '../../utils/validators';

const adoptableSchema = z.object({
  name: z.string().trim().min(1, 'Pet name is required').max(60),
  species: z.string().min(1, 'Species is required'),
  breed: z.string().trim().max(80).optional(),
  age: z.string().trim().min(1, 'Age is required'),
  size: z.enum(['small', 'medium', 'large']),
  gender: z.enum(['male', 'female', 'unknown']),
  city: z.string().trim().min(2, 'City is required'),
  listingType: z.enum(['adoption', 'foster', 'both']),
  energyLevel: z.enum(['low', 'medium', 'high']),
  vaccinationStatus: z.string(),
  healthStatus: z.string().trim().optional(),
  personalityTraitsText: z.string().optional(),
  adoptionFee: z.string().optional(),
  specialNeeds: z.string().trim().optional(),
  rescueStory: z.string().trim().max(1500).optional(),
  goodWithChildren: z.boolean(),
  goodWithPets: z.boolean(),
});

const AdoptablePetFormModal = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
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

      const res = await api.post('/adoptions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(res.data?.message || 'Pet listed for adoption!');
      reset();
      setPhotos([]);
      onCreated?.(res.data?.data?.pet);
      onClose?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <Modal
      image={IMAGES.BEAGLE}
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
            onClick={handleSubmit(onSubmit)}
            loading={isSubmitting}
            leftIcon={<Check className="h-4 w-4" />}
          >
            {isSubmitting ? 'Publishing…' : 'Publish Listing'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
          <Input label="Breed" placeholder="e.g., Golden Mix" {...register('breed')} />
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
            label="Adoption Fee (PKR)"
            type="number"
            min="0"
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

