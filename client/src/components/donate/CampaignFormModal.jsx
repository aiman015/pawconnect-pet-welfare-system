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
import { getFriendlyErrorMessage } from '../../utils/validators';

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
  title: z.string().trim().min(4, 'Title is required (min 4 chars)').max(120),
  petName: z.string().trim().min(1, 'Pet name is required').max(60),
  category: z.string().min(1, 'Category is required'),
  targetAmount: z.coerce
    .number({ invalid_type_error: 'Target amount is required' })
    .min(100, 'Minimum target is Rs. 100'),
  treatmentRequired: z
    .string()
    .trim()
    .min(4, 'Describe treatment or supply need')
    .max(300),
  story: z.string().trim().min(15, 'Share at least 15 chars about the pet').max(2000),
  deadline: z.string().optional(),
  linkedRescueCase: z.string().optional(),
  photo: z.string().optional(),
});

const CampaignFormModal = ({ isOpen, onClose, onCreated }) => {
  const [photoFile, setPhotoFile] = useState(null);
  const [rescueOptions, setRescueOptions] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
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
      photo: IMAGES.DONATION,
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
      toast.error(getFriendlyErrorMessage(error));
    }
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
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            error={errors.targetAmount?.message}
            {...register('targetAmount')}
          />
          <Input
            type="date"
            label="Target Deadline"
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

