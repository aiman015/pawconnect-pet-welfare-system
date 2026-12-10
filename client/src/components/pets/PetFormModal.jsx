import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  HeartPulse,
  PawPrint,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import api from '../../api/axios';
import {
  Button,
  FileUpload,
  Input,
  Modal,
  Select,
  Textarea,
} from '../ui';
import { PET_SPECIES } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { resolveMediaUrl } from '../../utils/media';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
} from '../../utils/validators';
import { cn } from '../../utils/cn';
import { IMAGES } from '../../constants/images';

const STEPS = [
  { id: 0, label: 'Basic Info', icon: PawPrint },
  { id: 1, label: 'Health', icon: HeartPulse },
  { id: 2, label: 'Contacts', icon: Phone },
  { id: 3, label: 'Photo', icon: Camera },
];

const petFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Pet name is required')
    .max(60, 'Pet name cannot exceed 60 characters'),
  species: z.enum([
    'dog',
    'cat',
    'bird',
    'rabbit',
    'fish',
    'turtle',
    'hamster',
    'other',
  ]),
  breed: z.string().trim().max(80).optional(),
  gender: z.enum(['male', 'female', 'unknown']),
  dateOfBirth: z.string().optional(),
  weightValue: z.string().optional(),
  weightUnit: z.enum(['kg', 'g', 'lbs']),
  color: z.string().trim().max(60).optional(),
  vaccinationStatus: z.enum([
    'up_to_date',
    'due_soon',
    'overdue',
    'not_applicable',
    'unknown',
  ]),
  lastCheckupDate: z.string().optional(),
  allergiesText: z.string().optional(),
  medicalConditionsText: z.string().optional(),
  specialCare: z.string().max(1000, 'Cannot exceed 1000 characters').optional(),
  vaccinations: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Vaccine name required'),
        date: z.string().min(1, 'Date required'),
        nextDueDate: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .optional(),
  ownerName: z.string().trim().max(80).optional(),
  ownerPhone: z.string().trim().max(25).optional(),
  ownerEmail: z.string().trim().max(120).optional(),
  emergencyName: z.string().trim().max(80).optional(),
  emergencyPhone: z.string().trim().max(25).optional(),
  emergencyRelation: z.string().trim().max(60).optional(),
});

const toInputDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const PetFormModal = ({ isOpen, onClose, initialPet = null, onSaved }) => {
  const { user } = useAuth();
  const isEditing = Boolean(initialPet?._id || initialPet?.id);
  const [step, setStep] = useState(0);
  const [photoFile, setPhotoFile] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    trigger,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(petFormSchema),
    defaultValues: {
      name: '',
      species: 'dog',
      breed: '',
      gender: 'unknown',
      dateOfBirth: '',
      weightValue: '',
      weightUnit: 'kg',
      color: '',
      vaccinationStatus: 'unknown',
      lastCheckupDate: '',
      allergiesText: '',
      medicalConditionsText: '',
      specialCare: '',
      vaccinations: [],
      ownerName: user?.name || '',
      ownerPhone: user?.phone || '',
      ownerEmail: user?.email || '',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelation: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'vaccinations',
  });

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setPhotoFile(null);

    if (initialPet) {
      reset({
        name: initialPet.name || '',
        species: initialPet.species || 'dog',
        breed: initialPet.breed || '',
        gender: initialPet.gender || 'unknown',
        dateOfBirth: toInputDate(initialPet.dateOfBirth),
        weightValue:
          initialPet.weight?.value !== undefined
            ? String(initialPet.weight.value)
            : '',
        weightUnit: initialPet.weight?.unit || 'kg',
        color: initialPet.color || '',
        vaccinationStatus: initialPet.vaccinationStatus || 'unknown',
        lastCheckupDate: toInputDate(initialPet.lastCheckupDate),
        allergiesText: (initialPet.allergies || []).join(', '),
        medicalConditionsText: (initialPet.medicalConditions || []).join(', '),
        specialCare: initialPet.specialCare || '',
        vaccinations: (initialPet.vaccinations || []).map((v) => ({
          name: v.name || '',
          date: toInputDate(v.date),
          nextDueDate: toInputDate(v.nextDueDate),
          notes: v.notes || '',
        })),
        ownerName: initialPet.ownerContact?.name || user?.name || '',
        ownerPhone: initialPet.ownerContact?.phone || user?.phone || '',
        ownerEmail: initialPet.ownerContact?.email || user?.email || '',
        emergencyName: initialPet.emergencyContact?.name || '',
        emergencyPhone: initialPet.emergencyContact?.phone || '',
        emergencyRelation: initialPet.emergencyContact?.relation || '',
      });
    } else {
      reset({
        name: '',
        species: 'dog',
        breed: '',
        gender: 'unknown',
        dateOfBirth: '',
        weightValue: '',
        weightUnit: 'kg',
        color: '',
        vaccinationStatus: 'unknown',
        lastCheckupDate: '',
        allergiesText: '',
        medicalConditionsText: '',
        specialCare: '',
        vaccinations: [],
        ownerName: user?.name || '',
        ownerPhone: user?.phone || '',
        ownerEmail: user?.email || '',
        emergencyName: '',
        emergencyPhone: '',
        emergencyRelation: '',
      });
    }
  }, [isOpen, initialPet, user, reset]);

  const handleNextStep = async () => {
    const fieldsPerStep = {
      0: ['name', 'species', 'gender'],
      1: ['vaccinationStatus', 'specialCare', 'vaccinations'],
      2: ['ownerName', 'ownerPhone', 'ownerEmail', 'emergencyName'],
    };
    const valid = await trigger(fieldsPerStep[step] || []);
    if (valid) {
      setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
    }
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        name: values.name,
        species: values.species,
        breed: values.breed,
        gender: values.gender,
        dateOfBirth: values.dateOfBirth || undefined,
        weight: values.weightValue
          ? { value: Number(values.weightValue), unit: values.weightUnit }
          : undefined,
        color: values.color,
        vaccinationStatus: values.vaccinationStatus,
        lastCheckupDate: values.lastCheckupDate || undefined,
        allergies: values.allergiesText,
        medicalConditions: values.medicalConditionsText,
        specialCare: values.specialCare,
        vaccinations: values.vaccinations || [],
        ownerContact: {
          name: values.ownerName,
          phone: values.ownerPhone,
          email: values.ownerEmail,
        },
        emergencyContact: {
          name: values.emergencyName,
          phone: values.emergencyPhone,
          relation: values.emergencyRelation,
        },
      };

      const petId = initialPet?._id || initialPet?.id;
      const res = isEditing
        ? await api.put(`/pets/${petId}`, payload)
        : await api.post('/pets', payload);

      let savedPet = res.data.data.pet;

      if (photoFile instanceof File) {
        const formData = new FormData();
        formData.append('photo', photoFile);
        const photoRes = await api.post(
          `/pets/${savedPet._id || savedPet.id}/photo`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        savedPet = photoRes.data.data.pet;
      }

      toast.success(
        isEditing
          ? `${savedPet.name}'s profile updated!`
          : `${savedPet.name} added to your pets!`
      );
      onSaved?.(savedPet, isEditing);
      onClose?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const existingPhoto = resolveMediaUrl(initialPet?.photo);

  return (
    <Modal
      image={IMAGES.DOG_CAT_PLAY}
      eyebrow="Pet profile"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={isEditing ? `Edit ${initialPet?.name}` : 'Add a New Pet Profile'}
      subtitle="Complete each step to compute your pet's wellness score"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={step === 0 ? onClose : () => setStep((s) => s - 1)}
            disabled={isSubmitting}
            leftIcon={step > 0 ? <ArrowLeft className="h-4 w-4" /> : null}
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>

          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={handleNextStep}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Continue
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit(onSubmit)}
              loading={isSubmitting}
              leftIcon={<Check className="h-4 w-4" />}
            >
              {isSubmitting
                ? 'Saving Pet…'
                : isEditing
                ? 'Save Changes'
                : 'Create Pet Profile'}
            </Button>
          )}
        </div>
      }
    >
      {/* Stepper */}
      <div className="mb-6 grid grid-cols-4 gap-2">
        {STEPS.map((item) => {
          const Icon = item.icon;
          const active = step === item.id;
          const completed = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => item.id <= step && setStep(item.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition',
                active
                  ? 'border-brand-500 bg-brand-50 text-brand-500'
                  : completed
                  ? 'border-success/35 bg-success-50 text-success-700'
                  : 'border-ink-700/10 bg-surface-2/40 text-ink-700'
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[11px] font-extrabold">{item.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step-0"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Pet Name"
                  required
                  placeholder="e.g., Milo"
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Select
                  label="Species"
                  required
                  options={PET_SPECIES}
                  error={errors.species?.message}
                  {...register('species')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Breed"
                  placeholder="e.g., Golden Retriever"
                  error={errors.breed?.message}
                  {...register('breed')}
                />
                <Select
                  label="Gender"
                  options={[
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'unknown', label: 'Unknown' },
                  ]}
                  {...register('gender')}
                />
                <Input
                  label="Color / Markings"
                  placeholder="e.g., Honey Gold"
                  {...register('color')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Date of Birth"
                  type="date"
                  {...register('dateOfBirth')}
                />
                <Input
                  label="Weight"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="e.g., 12.5"
                  {...register('weightValue')}
                />
                <Select
                  label="Unit"
                  options={[
                    { value: 'kg', label: 'Kilograms (kg)' },
                    { value: 'g', label: 'Grams (g)' },
                    { value: 'lbs', label: 'Pounds (lbs)' },
                  ]}
                  {...register('weightUnit')}
                />
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Vaccination Status"
                  options={[
                    { value: 'up_to_date', label: 'Up to Date' },
                    { value: 'due_soon', label: 'Due Soon' },
                    { value: 'overdue', label: 'Overdue' },
                    { value: 'not_applicable', label: 'Not Applicable (e.g. Fish/Hamster)' },
                    { value: 'unknown', label: 'Unknown' },
                  ]}
                  {...register('vaccinationStatus')}
                />
                <Input
                  label="Last Vet Checkup"
                  type="date"
                  {...register('lastCheckupDate')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Allergies (comma separated)"
                  placeholder="e.g., Chicken, Dust"
                  {...register('allergiesText')}
                />
                <Input
                  label="Medical Conditions (comma separated)"
                  placeholder="e.g., Sensitive stomach"
                  {...register('medicalConditionsText')}
                />
              </div>

              <Textarea
                label="Special Care Instructions"
                rows={2}
                placeholder="Diet notes, daily medication, or behavior reminders..."
                error={errors.specialCare?.message}
                {...register('specialCare')}
              />

              {/* Vaccination Records */}
              <div className="rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                    Vaccination Timeline Entries
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() =>
                      append({
                        name: '',
                        date: '',
                        nextDueDate: '',
                        notes: '',
                      })
                    }
                  >
                    Add Vaccine
                  </Button>
                </div>

                {fields.length === 0 ? (
                  <p className="text-xs text-ink-700">
                    No vaccine shots logged yet. Click &ldquo;Add Vaccine&rdquo;
                    to record one.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {fields.map((field, index) => (
                      <div
                        key={field.id}
                        className="grid gap-2 rounded-xl border border-ink-700/10 bg-ivory p-3 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-4">
                          <Input
                            placeholder="Vaccine (e.g. Rabies)"
                            error={errors.vaccinations?.[index]?.name?.message}
                            {...register(`vaccinations.${index}.name`)}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Input
                            type="date"
                            error={errors.vaccinations?.[index]?.date?.message}
                            {...register(`vaccinations.${index}.date`)}
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <Input
                            type="date"
                            title="Next Due Date"
                            {...register(`vaccinations.${index}.nextDueDate`)}
                          />
                        </div>
                        <div className="flex items-center justify-end sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            aria-label="Remove vaccine"
                            className="rounded-lg p-2 text-danger hover:bg-danger-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-5"
            >
              <div className="rounded-2xl border border-ink-700/10 bg-surface-2/45 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  Owner Contact Details
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input label="Name" {...register('ownerName')} />
                  <Input label="Phone" {...register('ownerPhone')} />
                  <Input label="Email" type="email" {...register('ownerEmail')} />
                </div>
              </div>

              <div className="rounded-2xl border border-danger/20 bg-danger-50/40 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-danger">
                  Emergency Contact Details
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    label="Contact Name"
                    placeholder="Backup person or vet"
                    {...register('emergencyName')}
                  />
                  <Input
                    label="Emergency Phone"
                    placeholder="+92 300 ..."
                    {...register('emergencyPhone')}
                  />
                  <Input
                    label="Relation"
                    placeholder="e.g., Family / Primary Vet"
                    {...register('emergencyRelation')}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4"
            >
              <FileUpload
                label="Pet Profile Photo"
                helperText="PNG, JPG, WEBP or GIF up to 2MB"
                maxSizeMB={2}
                value={photoFile || existingPhoto || null}
                onChange={setPhotoFile}
              />
              <p className="text-xs text-ink-700">
                You can also update or replace this photo anytime from the Pet
                Detail page.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </Modal>
  );
};

export default PetFormModal;

