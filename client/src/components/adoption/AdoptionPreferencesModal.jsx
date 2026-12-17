import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Check, Home, PawPrint, Wallet } from 'lucide-react';
import api from '../../api/axios';
import { Button, Input, Modal, Select } from '../ui';
import { PET_SPECIES } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { getFriendlyErrorMessage } from '../../utils/validators';
import { cn } from '../../utils/cn';
import { IMAGES } from '../../constants/images';

const STEPS = [
  { id: 0, label: 'Pet Match', icon: PawPrint },
  { id: 1, label: 'Home & Family', icon: Home },
  { id: 2, label: 'Time & Budget', icon: Wallet },
];

// Each number field: label, allowed range, whether decimals are allowed, and its step.
const NUMBER_RULES = {
  familyMembers: { label: 'Family members', min: 1, max: 30, integer: true, step: 1 },
  hoursAvailablePerDay: { label: 'Available time per day', min: 0.5, max: 24, integer: false, step: 2 },
  monthlyBudget: { label: 'Monthly budget', min: 0, max: 1000000, integer: true, step: 2 },
};

const validateNumber = (key, raw) => {
  const rule = NUMBER_RULES[key];
  const text = String(raw ?? '').trim();
  if (text === '') return `${rule.label} is required.`;
  if (!/^-?\d+(\.\d+)?$/.test(text)) return `${rule.label} must be a number.`;
  const value = Number(text);
  if (value < 0) return `${rule.label} cannot be negative.`;
  if (rule.integer && !Number.isInteger(value)) return `${rule.label} must be a whole number.`;
  if (value < rule.min) return `${rule.label} must be at least ${rule.min}.`;
  if (value > rule.max) return `${rule.label} cannot be more than ${rule.max.toLocaleString()}.`;
  return '';
};

const blockNegativeKeys = (allowDecimal) => (e) => {
  const blocked = allowDecimal ? ['-', '+', 'e', 'E'] : ['-', '+', 'e', 'E', '.'];
  if (blocked.includes(e.key)) e.preventDefault();
};

const AdoptionPreferencesModal = ({ isOpen, onClose, onSaved }) => {
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [prefs, setPrefs] = useState({
    preferredSpecies: 'any',
    preferredSize: 'any',
    preferredTemperament: 'gentle',
    livingType: 'house',
    familyMembers: 2,
    hasChildren: false,
    otherPets: 'none',
    experienceLevel: 'some-experience',
    hoursAvailablePerDay: 3,
    monthlyBudget: 8000,
  });

  const [numberErrors, setNumberErrors] = useState({});

  const setNumber = (key) => (e) => {
    const raw = e.target.value;
    setPrefs((p) => ({ ...p, [key]: raw }));
    setNumberErrors((prev) => ({ ...prev, [key]: validateNumber(key, raw) }));
  };

  // Returns true when every number on the given step is valid.
  const checkStep = (stepIndex) => {
    const keys = Object.keys(NUMBER_RULES).filter(
      (key) => stepIndex === undefined || NUMBER_RULES[key].step === stepIndex
    );
    const found = {};
    keys.forEach((key) => {
      found[key] = validateNumber(key, prefs[key]);
    });
    setNumberErrors((prev) => ({ ...prev, ...found }));
    const firstError = Object.values(found).find(Boolean);
    if (firstError) toast.error(firstError);
    return !firstError;
  };

  const otherPetsError =
    String(prefs.otherPets || '').length > 100
      ? 'Other pets cannot exceed 100 characters.'
      : '';

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setNumberErrors({});
    if (user?.adoptionPreferences) {
      setPrefs((prev) => ({ ...prev, ...user.adoptionPreferences }));
    }
  }, [isOpen, user]);

  const handleSave = async () => {
    if (!checkStep() || otherPetsError) {
      if (otherPetsError) toast.error(otherPetsError);
      const firstBad = Object.keys(NUMBER_RULES).find(
        (key) => validateNumber(key, prefs[key])
      );
      if (firstBad) setStep(NUMBER_RULES[firstBad].step);
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/adoptions/preferences', {
        ...prefs,
        familyMembers: Number(prefs.familyMembers),
        hoursAvailablePerDay: Number(prefs.hoursAvailablePerDay),
        monthlyBudget: Number(prefs.monthlyBudget),
      });
      await refreshUser();
      toast.success('Preferences saved! Compatibility scores updated.');
      onSaved?.(res.data?.data?.preferences);
      onClose?.();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      image={IMAGES.KITTENS_MAMA}
      eyebrow="Find your match"
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Adoption Preference Matcher"
      subtitle="Saved to your profile to calculate personalized pet compatibility scores"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button
            variant="ghost"
            onClick={step === 0 ? onClose : () => setStep((s) => s - 1)}
            leftIcon={step > 0 ? <ArrowLeft className="h-4 w-4" /> : null}
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          {step < 2 ? (
            <Button
              onClick={() => {
                if (checkStep(step) && !(step === 1 && otherPetsError)) {
                  setStep((s) => s + 1);
                } else if (step === 1 && otherPetsError) {
                  toast.error(otherPetsError);
                }
              }}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Next Step
            </Button>
          ) : (
            <Button
              onClick={handleSave}
              loading={saving}
              leftIcon={<Check className="h-4 w-4" />}
            >
              {saving ? 'Saving…' : 'Save & Match Pets'}
            </Button>
          )}
        </div>
      }
    >
      <div className="mb-5 grid grid-cols-3 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition',
                active
                  ? 'border-brand-500 bg-brand-50 text-brand-500'
                  : 'border-ink-700/10 bg-surface-2/40 text-ink-700'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <Select
            label="Preferred Pet Type"
            value={prefs.preferredSpecies}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, preferredSpecies: e.target.value }))
            }
            options={[{ value: 'any', label: 'Any Species' }, ...PET_SPECIES]}
          />
          <Select
            label="Preferred Size"
            value={prefs.preferredSize}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, preferredSize: e.target.value }))
            }
            options={[
              { value: 'any', label: 'Any Size' },
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
          />
          <Select
            label="Preferred Temperament"
            value={prefs.preferredTemperament}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, preferredTemperament: e.target.value }))
            }
            options={[
              { value: 'gentle', label: 'Gentle & Calm' },
              { value: 'playful', label: 'Playful & Energetic' },
              { value: 'cuddly', label: 'Cuddly & Affectionate' },
              { value: 'smart', label: 'Smart & Trainable' },
            ]}
          />
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <Select
            label="Living Situation"
            value={prefs.livingType}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, livingType: e.target.value }))
            }
            options={[
              { value: 'house', label: 'House with yard / space' },
              { value: 'apartment', label: 'Apartment / Flat' },
              { value: 'hostel', label: 'Hostel / Shared Room' },
              { value: 'farm', label: 'Farm / Large Open Property' },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Family Members at Home"
              type="number"
              min="1"
              max="30"
              step="1"
              inputMode="numeric"
              value={prefs.familyMembers}
              onKeyDown={blockNegativeKeys(false)}
              onChange={setNumber('familyMembers')}
              error={numberErrors.familyMembers}
            />
            <Input
              label="Other Pets at Home"
              placeholder="e.g., none, 1 cat"
              value={prefs.otherPets}
              maxLength={100}
              error={otherPetsError}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, otherPets: e.target.value }))
              }
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/60 px-4 py-3 text-xs font-bold text-ink-900">
            <span>Children living in the household</span>
            <input
              type="checkbox"
              checked={Boolean(prefs.hasChildren)}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, hasChildren: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-500"
            />
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <Select
            label="Previous Pet Experience"
            value={prefs.experienceLevel}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, experienceLevel: e.target.value }))
            }
            options={[
              { value: 'first-time', label: 'First-time Pet Parent' },
              { value: 'some-experience', label: 'Some Experience' },
              { value: 'experienced', label: 'Experienced Caretaker' },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Available Time Per Day (hours)"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              inputMode="decimal"
              value={prefs.hoursAvailablePerDay}
              onKeyDown={blockNegativeKeys(true)}
              onChange={setNumber('hoursAvailablePerDay')}
              error={numberErrors.hoursAvailablePerDay}
            />
            <Input
              label="Monthly Pet Care Budget (PKR)"
              type="number"
              min="0"
              step="500"
              inputMode="numeric"
              value={prefs.monthlyBudget}
              onKeyDown={blockNegativeKeys(false)}
              onChange={setNumber('monthlyBudget')}
              error={numberErrors.monthlyBudget}
            />
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AdoptionPreferencesModal;

