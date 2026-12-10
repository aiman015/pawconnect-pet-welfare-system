export const RESCUE_STATUS_STEPS = [
  { key: 'reported', label: 'Reported' },
  { key: 'rescuer-assigned', label: 'Rescuer Assigned' },
  { key: 'transported', label: 'Transported' },
  { key: 'at-vet-clinic', label: 'At Veterinary Clinic' },
  { key: 'recovering', label: 'Recovering' },
  { key: 'ready-for-adoption', label: 'Ready for Adoption' },
  { key: 'resolved', label: 'Resolved' },
];

export const RESCUE_CONDITION_OPTIONS = [
  { value: 'healthy-stray', label: 'Healthy Stray' },
  { value: 'injured', label: 'Injured' },
  { value: 'sick', label: 'Sick' },
  { value: 'abandoned', label: 'Abandoned' },
  { value: 'lost-looking-pet', label: 'Lost-Looking Pet' },
  { value: 'mother-with-babies', label: 'Mother with Babies' },
  { value: 'trapped-or-in-danger', label: 'Animal Trapped or in Danger' },
  { value: 'requires-urgent-rescue', label: 'Requires Urgent Rescue' },
];

export const RESCUE_URGENCY_OPTIONS = [
  {
    value: 'low',
    label: 'Low',
    desc: 'Stable stray / safe for now',
    badgeVariant: 'success',
    ringClass: 'border-success/40 bg-success-50 text-success-700',
  },
  {
    value: 'medium',
    label: 'Medium',
    desc: 'Needs rescue pickup soon',
    badgeVariant: 'accent',
    ringClass: 'text-accent-500/50 bg-accent-50 text-ink-900',
  },
  {
    value: 'high',
    label: 'High',
    desc: 'Sick, trapped, or vulnerable',
    badgeVariant: 'brand',
    ringClass: 'border-brand-500/50 bg-brand-50 text-brand-500',
  },
  {
    value: 'critical',
    label: 'Critical',
    desc: 'Urgent injury / immediate danger',
    badgeVariant: 'danger',
    ringClass: 'border-danger bg-danger-50 text-danger',
  },
];

export const PIN_COLOR_MAP = {
  red: {
    hex: '#D64545',
    label: 'Urgent Injury',
    badgeVariant: 'danger',
  },
  orange: {
    hex: '#E67E22',
    label: 'Needs Rescue',
    badgeVariant: 'accent',
  },
  blue: {
    hex: '#6FA8DC',
    label: 'Found / Lost-Looking Pet',
    badgeVariant: 'sky',
  },
  green: {
    hex: '#4F6F5A',
    label: 'Resolved',
    badgeVariant: 'done',
  },
};

export const getPinColor = (rescue) => {
  if (rescue?.pinColor) return rescue.pinColor;
  if (rescue?.status === 'resolved') return 'green';
  if (
    rescue?.condition === 'injured' ||
    rescue?.condition === 'requires-urgent-rescue' ||
    rescue?.urgency === 'critical'
  ) {
    return 'red';
  }
  if (rescue?.condition === 'lost-looking-pet') return 'blue';
  return 'orange';
};

