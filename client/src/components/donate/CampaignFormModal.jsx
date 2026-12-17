import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import {
  Button,
  FileUpload,
  Input,
  Modal,
  Select,
  Textarea,
} from '../ui';
import { IMAGES } from '../../constants/images';
import {
  applyServerErrors,
  firstFormError,
  getFriendlyErrorMessage,
  meaningfulText,
  todayInput,
  isValidDateInput,
} from '../../utils/validators';

const oneYearFromToday = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const CATEGORY_OPTIONS = [
  { value: 'emergency-rescue', label: 'Emergency Rescue' },
  { value: 'surgery', label: 'Surgery' },
  { value: 'medicine', label: 'Medicine' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'food', label: 'Food' },
  { value: 'shelter', label: 'Shelter Care' },
  { value: 'supplies', label: 'Supplies & Blankets' },
  { value: 'monthly-sponsorship', label: 'Monthly Sponsorship' },
];

const campaignSchema = z.object({
  title: meaningfulText('Campaign title', { min: 4, max: 120 }),
  petName: meaningfulText('Pet / group name', { min: 1, max: 60 }),
  category: z.string().min(1, 'Category is required'),
  targetAmount: z.coerce
    .number({ invalid_type_error: 'Target amount must be a number' })
    .int('Target amount must be a whole number of rupees')
    .min(100, 'Minimum target is Rs. 100')
    .max(10000000, 'Maximum target is Rs. 10,000,000'),
  treatmentRequired: meaningfulText('Treatment or supply need', { min: 4, max: 300 }),
  story: meaningfulText('Rescue story', { min: 15, max: 2000 }),
  deadline: z
    .string()
    .optional()
    .refine((v) => !v || isValidDateInput(v), 'Please enter a valid date')
    .refine((v) => !v || v >= todayInput(), 'Deadline cannot be in the past')
    .refine((v) => !v || v <= oneYearFromToday(), 'Deadline must be within one year'),
  linkedRescueCase: z.string().optional(),
  photo: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || v.startsWith('/images/') || /^https?:\/\/\S+$/i.test(v),
      'Photo URL must start with https://'
    ),
});

const CampaignFormModal = ({ isOpen, onClose, onCreated }) => {
  const [photoFile, setPhotoFile] = useState(null);
  const [rescueOptions, setRescueOptions] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      title: '',
      petName: '',
      category: 'emergency-rescue',
      targetAmount: 25000,
      treatmentRequired: '',
      story: '',
      deadline: '',
      linkedRescueCase: '',
      photo: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    reset();
    setPhotoFile(null);

    api
      .get('/rescues', { params: { limit: 20 } })
      .then((res) => {
        const cases = res.data?.data?.rescues || [];
        setRescueOptions(cases);
      })
      .catch(() => {});
  }, [isOpen, reset]);

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('petName', values.petName);
      formData.append('category', values.category);
      formData.append('targetAmount', String(values.targetAmount));
      formData.append('treatmentRequired', values.treatmentRequired);
      formData.append('story', values.story);
      if (values.deadline) formData.append('deadline', values.deadline);
      if (values.linkedRescueCase) {
        formData.append('linkedRescueCase', values.linkedRescueCase);
      }
      if (photoFile) {
        formData.append('photo', photoFile);
      } else if (values.photo) {
        formData.append('photo', values.photo);
      }

      const { data } = await api.post('/campaigns', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Fundraising campaign launched!');
      onCreated?.(data.data.campaign);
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
      image={IMAGES.INJURED_DOG}
      eyebrow="Fundraising"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Launch Fundraising Campaign"
      subtitle="Raise simulated support for rescue treatment, food, vaccines, or shelter supplies"
    >
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Campaign Title"
            placeholder="e.g., Surgery & Recovery for Bella"
            error={errors.title?.message}
            {...register('title')}
          />
          <Input
            label="Pet / Group Name"
            placeholder="e.g., Bella"
            error={errors.petName?.message}
            {...register('petName')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Category"
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />
          <Input
            type="number"
            label="Target Amount (PKR)"
            min={100}
            max={10000000}
            step={1}
            inputMode="numeric"
            onKeyDown={(e) => {
              if (['-', '+', 'e', 'E', '.'].includes(e.key)) e.preventDefault();
            }}
            error={errors.targetAmount?.message}
            {...register('targetAmount')}
          />
          <Input
            type="date"
            label="Target Deadline"
            min={todayInput()}
            max={oneYearFromToday()}
            error={errors.deadline?.message}
            {...register('deadline')}
          />
        </div>

        <Input
          label="Treatment or Supply Need"
          placeholder="e.g., X-rays, fracture pinning, and 10 days of recovery care"
          error={errors.treatmentRequired?.message}
          {...register('treatmentRequired')}
        />

        <Textarea
          label="Rescue Story"
          rows={3}
          placeholder="Share where the pet was rescued and how donations will help..."
          error={errors.story?.message}
          {...register('story')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Link to Rescue Case (Optional)"
            options={[
              { value: '', label: 'None (standalone campaign)' },
              ...rescueOptions.map((rc) => ({
                value: rc._id,
                label: `${rc.animalType} • ${rc.location?.city || 'City'} (${rc.urgency})`,
              })),
            ]}
            {...register('linkedRescueCase')}
          />
          <Input
            label="Fallback Photo URL"
            placeholder="https://..."
            error={errors.photo?.message}
            {...register('photo')}
          />
        </div>

        <FileUpload
          label="Upload Campaign Photo (Optional, overrides URL)"
          accept="image/*"
          maxSizeMB={3}
          onChange={(files) => setPhotoFile(files?.[0] || null)}
        />

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Publish Campaign
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CampaignFormModal;

