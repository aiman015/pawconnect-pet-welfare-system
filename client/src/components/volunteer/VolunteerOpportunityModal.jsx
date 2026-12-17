import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { Button, Input, Modal, Select, Textarea } from '../ui';
import { getFriendlyErrorMessage } from '../../utils/validators';
import { IMAGES } from '../../constants/images';

export const ACTIVITY_TYPE_OPTIONS = [
  { value: 'foster-care', label: 'Foster Care' },
  { value: 'transport-to-clinic', label: 'Transport to Clinic' },
  { value: 'feeding-strays', label: 'Feeding Strays' },
  { value: 'adoption-drive', label: 'Adoption Drive' },
  { value: 'pet-photography', label: 'Pet Photography' },
  { value: 'social-media-awareness', label: 'Social Media Awareness' },
  { value: 'shelter-cleaning', label: 'Shelter Cleaning' },
  { value: 'fundraising', label: 'Fundraising' },
  { value: 'finding-homes', label: 'Finding Homes' },
];

const URGENCY_OPTIONS = [
  { value: 'low', label: 'Low Priority' },
  { value: 'medium', label: 'Medium Priority' },
  { value: 'high', label: 'High Priority' },
];

const opportunitySchema = z.object({
  title: z.string().trim().min(4, 'Title is required (min 4 chars)').max(120),
  type: z.string().min(1, 'Select activity type'),
  description: z.string().trim().min(10, 'Provide at least 10 chars').max(1000),
  city: z.string().trim().min(2, 'City is required'),
  area: z.string().optional(),
  address: z.string().optional(),
  date: z.string().min(1, 'Event date is required'),
  estimatedHours: z.coerce.number().min(0.5).max(48),
  requiredVolunteers: z.coerce.number().int().min(1).max(100),
  urgency: z.enum(['low', 'medium', 'high']),
});

const VolunteerOpportunityModal = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: '',
      type: 'transport-to-clinic',
      description: '',
      city: user?.city || 'Islamabad',
      area: user?.area || '',
      address: '',
      date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10),
      estimatedHours: 3,
      requiredVolunteers: 3,
      urgency: 'medium',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: '',
        type: 'transport-to-clinic',
        description: '',
        city: user?.city || 'Islamabad',
        area: user?.area || '',
        address: '',
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
        estimatedHours: 3,
        requiredVolunteers: 3,
        urgency: 'medium',
      });
    }
  }, [isOpen, user, reset]);

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/volunteers/opportunities', {
        title: values.title,
        type: values.type,
        description: values.description,
        location: {
          city: values.city,
          area: values.area || '',
          address: values.address || '',
        },
        date: values.date,
        estimatedHours: Number(values.estimatedHours),
        requiredVolunteers: Number(values.requiredVolunteers),
        urgency: values.urgency,
      });

      toast.success('Volunteer opportunity posted!');
      onCreated?.(data.data.opportunity);
      onClose?.();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <Modal
      image={IMAGES.SHELTER_VOLUNTEER}
      eyebrow="Volunteering"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Post Volunteer Opportunity"
      subtitle="Invite compassionate helpers for transport, feeding drives, fostering, or shelter support"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Opportunity Title"
          placeholder="e.g., Saturday Morning Vet Transport Relay"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Activity Type"
            options={ACTIVITY_TYPE_OPTIONS}
            error={errors.type?.message}
            {...register('type')}
          />
          <Select
            label="Urgency"
            options={URGENCY_OPTIONS}
            error={errors.urgency?.message}
            {...register('urgency')}
          />
        </div>

        <Textarea
          label="Task Description & Instructions"
          rows={3}
          placeholder="What helpers will do, what supplies are provided, and meeting point details..."
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="City"
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="Sector / Area"
            placeholder="e.g., F-10 Markaz"
            {...register('area')}
          />
          <Input
            label="Meeting Address"
            placeholder="Street or shelter gate"
            {...register('address')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            type="date"
            label="Shift Date"
            error={errors.date?.message}
            {...register('date')}
          />
          <Input
            type="number"
            step="0.5"
            min={0.5}
            max={48}
            label="Estimated Hours"
            error={errors.estimatedHours?.message}
            {...register('estimatedHours')}
          />
          <Input
            type="number"
            min={1}
            max={100}
            label="Volunteers Needed"
            error={errors.requiredVolunteers?.message}
            {...register('requiredVolunteers')}
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Post Opportunity
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default VolunteerOpportunityModal;
