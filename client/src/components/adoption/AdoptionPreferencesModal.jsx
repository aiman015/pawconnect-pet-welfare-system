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

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    if (user?.adoptionPreferences) {
      setPrefs((prev) => ({ ...prev, ...user.adoptionPreferences }));
    }
  }, [isOpen, user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put('/adoptions/preferences', prefs);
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
      image={IMAGES.FAMILY_WALK}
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
              onClick={() => setStep((s) => s + 1)}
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
              value={prefs.familyMembers}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, familyMembers: Number(e.target.value) || 1 }))
              }
            />
            <Input
              label="Other Pets at Home"
              placeholder="e.g., none, 1 cat"
              value={prefs.otherPets}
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
              value={prefs.hoursAvailablePerDay}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  hoursAvailablePerDay: Number(e.target.value) || 1,
                }))
              }
            />
            <Input
              label="Monthly Pet Care Budget (PKR)"
              type="number"
              min="0"
              step="500"
              value={prefs.monthlyBudget}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  monthlyBudget: Number(e.target.value) || 0,
                }))
              }
            />
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AdoptionPreferencesModal;

