export const COLORS = {
  ivory: '#FBF9F4',
  surface: '#FFFFFF',
  surface2: '#F4F1EA',
  line: '#DDE2DC',
  ink900: '#15221B',
  ink700: '#34483C',
  ink500: '#617367',
  ink300: '#9EABA3',
  brand: '#1F6F5C',
  brandHover: '#14463A',
  brandDark: '#0E2F27',
  brandLight: '#EAF4F1',
  accent: '#E3B866',
  accentDark: '#D4A04A',
  warmth: '#F08A6C',
  warmthDark: '#E36F4F',
  success: '#1F9D69',
  warning: '#E09128',
  danger: '#D64545',
  info: '#2F80ED',
  status: {
    done: '#1F9D69',
    upcoming: '#E09128',
    overdue: '#D64545',
  },
};

export const PET_SPECIES = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'bird', label: 'Bird' },
  { value: 'hamster', label: 'Hamster' },
  { value: 'fish', label: 'Fish' },
  { value: 'turtle', label: 'Turtle' },
  { value: 'other', label: 'Other Small Pet' },
];

export const USER_ROLES = [
  {
    value: 'owner',
    label: 'Pet Owner',
    shortDesc: 'Manage pet profiles, care tasks, and vet reminders',
  },
  {
    value: 'adopter',
    label: 'Pet Adopter',
    shortDesc: 'Discover compatible pets for adoption or fostering',
  },
  {
    value: 'rescuer',
    label: 'Animal Rescuer',
    shortDesc: 'Respond to stray reports and coordinate emergency rescues',
  },
  {
    value: 'volunteer',
    label: 'Volunteer',
    shortDesc: 'Offer clinic transport, feeding drives, and foster help',
  },
  {
    value: 'vet',
    label: 'Veterinary Clinic',
    shortDesc: 'List clinic services, doctors, and emergency hours',
  },
  {
    value: 'shelter',
    label: 'Shelter / Org',
    shortDesc: 'Post adoptables, rescue cases, and donation campaigns',
  },
  {
    value: 'donor',
    label: 'Donor / Sponsor',
    shortDesc: 'Sponsor food, vaccinations, and urgent treatments',
  },
  {
    value: 'admin',
    label: 'Administrator',
    shortDesc: 'Verify shelters, moderate reports, and view analytics',
  },
];

export const PUBLIC_USER_ROLES = USER_ROLES.filter(
  (role) => role.value !== 'admin'
);

export const ROLE_LABELS = USER_ROLES.reduce((acc, item) => {
  acc[item.value] = item.label;
  return acc;
}, {});

export const MOTION_VARIANTS = {
  page: {
    initial: { opacity: 0, y: 14 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
    },
    exit: {
      opacity: 0,
      y: -10,
      transition: { duration: 0.2, ease: 'easeIn' },
    },
  },
  staggerContainer: {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
      },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 14 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
    },
  },
};
