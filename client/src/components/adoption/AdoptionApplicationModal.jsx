import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { IMAGES } from '../../constants/images';
import { Button, Input, Modal, Select, Switch, Textarea } from '../ui';
import {
  LIVING_SITUATIONS,
  validateApplication,
} from '../../utils/adoptionApplication';
import { getFriendlyErrorMessage } from '../../utils/validators';

// Answers the adopter already gave in Lifestyle Preferences are filled in,
// so they are not asked twice (they can still change them here).
const LIVING_FROM_PREFS = { house: 'house', apartment: 'apartment', farm: 'farm', hostel: 'other' };

const emptyForm = (user) => ({
  fullName: user?.name || '',
  email: user?.email || '',
  phone: user?.phone || '',
  city: user?.city || '',
  livingSituation: LIVING_FROM_PREFS[user?.adoptionPreferences?.livingType] || '',
  hasOtherPets: Boolean(
    user?.adoptionPreferences?.otherPets && user.adoptionPreferences.otherPets !== 'none'
  ),
  experience: '',
  message: '',
  agreedToHomeCheck: false,
});

/**
 * Adoption / foster application form.
 * Required: full name, email, phone, city, living situation, message (20+ chars)
 * and the home-check agreement. Optional: other pets, experience.
 * Field errors are shown beside each field; the server re-validates everything.
 */
const AdoptionApplicationModal = ({
  isOpen,
  onClose,
  pet,
  type,
  user,
  compatibilityScore,
  onSubmitted,
}) => {
  const [form, setForm] = useState(() => emptyForm(user));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(emptyForm(user));
      setErrors({});
    }
  }, [isOpen, user]);

  const set = (field) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const found = validateApplication(form);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/adoptions/${pet._id}/request`, {
        type,
        ...form,
        message: form.message.trim(),
        preferences: user?.adoptionPreferences || {},
      });
      toast.success(res.data?.message || 'Application submitted!');
      onSubmitted?.(res.data?.data?.request);
      onClose?.();
    } catch (error) {
      if (Array.isArray(error?.errors) && error.errors.length > 0) {
        const mapped = {};
        error.errors.forEach((item) => {
          if (item?.field && item?.message && !mapped[item.field]) {
            mapped[item.field] = item.message;
          }
        });
        setErrors(mapped);
      }
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      image={IMAGES.FAMILY_WALK}
      eyebrow="Adoption request"
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={type === 'foster' ? `Apply to Foster ${pet?.name}` : `Apply to Adopt ${pet?.name}`}
      subtitle={
        typeof compatibilityScore === 'number'
          ? `Your compatibility score (${compatibilityScore}%) will be shared with ${pet?.postedBy?.name || 'the poster'}`
          : 'Fields marked * are required.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={submitting}>
            {submitting ? 'Submitting…' : 'Submit Application'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name *"
            value={form.fullName}
            onChange={set('fullName')}
            error={errors.fullName}
            autoComplete="name"
          />
          <Input
            label="Email *"
            type="email"
            value={form.email}
            onChange={set('email')}
            error={errors.email}
            autoComplete="email"
          />
          <Input
            label="Phone *"
            type="tel"
            value={form.phone}
            onChange={set('phone')}
            error={errors.phone}
            placeholder="+92 300 1234567"
            autoComplete="tel"
          />
          <Input
            label="City *"
            value={form.city}
            onChange={set('city')}
            error={errors.city}
            autoComplete="address-level2"
          />
        </div>

        <Select
          label="Living situation *"
          value={form.livingSituation}
          onChange={set('livingSituation')}
          error={errors.livingSituation}
          options={[{ value: '', label: 'Select…' }, ...LIVING_SITUATIONS]}
        />

        <Switch
          label="I have other pets at home"
          checked={form.hasOtherPets}
          onChange={set('hasOtherPets')}
        />

        <Textarea
          label="Previous pet experience (optional)"
          rows={2}
          value={form.experience}
          onChange={set('experience')}
          error={errors.experience}
          placeholder="Pets you have cared for, fostering history…"
        />

        <Textarea
          label="Why would you like this pet? *"
          rows={4}
          value={form.message}
          onChange={set('message')}
          error={errors.message}
          placeholder="Share your daily routine, family members, and why you'd be a great match (at least 20 characters)…"
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-900">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-line accent-brand-500"
              checked={form.agreedToHomeCheck}
              onChange={(e) => set('agreedToHomeCheck')(e.target.checked)}
              aria-invalid={Boolean(errors.agreedToHomeCheck)}
            />
            <span>
              I agree to a possible home check and follow-up contact by the owner. *
            </span>
          </label>
          {errors.agreedToHomeCheck && (
            <p className="mt-1.5 text-xs font-semibold text-danger">
              {errors.agreedToHomeCheck}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default AdoptionApplicationModal;
