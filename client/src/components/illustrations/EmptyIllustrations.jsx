const BaseFrame = ({ children, className = 'h-32 w-40' }) => (
  <svg
    viewBox="0 0 200 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <ellipse cx="100" cy="142" rx="70" ry="10" fill="currentColor" className="text-brand-500/10 dark:text-brand-300/10" />
    <circle cx="100" cy="76" r="56" fill="currentColor" className="text-brand-50 dark:text-brand-900/40" />
    {children}
  </svg>
);

export const PetsEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    {/* Stylized smiling dog/cat silhouette & collar */}
    <path d="M74 62L62 40c-2-3 2-7 6-5l18 11" fill="#E3B866" />
    <path d="M126 62l12-22c2-3-2-7-6-5l-18 11" fill="#E3B866" />
    <circle cx="100" cy="80" r="34" fill="#1F6F5C" />
    <circle cx="88" cy="75" r="4" fill="#FBF9F4" />
    <circle cx="112" cy="75" r="4" fill="#FBF9F4" />
    <ellipse cx="100" cy="86" rx="7" ry="5" fill="#F08A6C" />
    <path d="M92 95c3 4 13 4 16 0" stroke="#FBF9F4" strokeWidth="3" strokeLinecap="round" />
    <rect x="82" y="112" width="36" height="8" rx="4" fill="#F08A6C" />
    <circle cx="100" cy="122" r="5" fill="#E3B866" />
  </BaseFrame>
);

export const TasksEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <rect x="64" y="34" width="72" height="92" rx="14" fill="#FFFFFF" stroke="#1F6F5C" strokeWidth="3" />
    <rect x="84" y="26" width="32" height="14" rx="7" fill="#E3B866" />
    <path d="M78 64l6 6 12-12" stroke="#1F9D69" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="104" y="61" width="22" height="6" rx="3" fill="#CFE7DF" />
    <path d="M78 88l6 6 12-12" stroke="#1F9D69" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="104" y="85" width="22" height="6" rx="3" fill="#CFE7DF" />
    <circle cx="136" cy="112" r="14" fill="#F08A6C" />
    <path d="M130 112l4 4 8-8" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </BaseFrame>
);

export const RescuesEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <path
      d="M100 32c-22 0-38 16-38 38 0 26 38 58 38 58s38-32 38-58c0-22-16-38-38-38z"
      fill="#1F6F5C"
    />
    <circle cx="100" cy="68" r="18" fill="#FBF9F4" />
    <path d="M100 59v18M91 68h18" stroke="#F08A6C" strokeWidth="5" strokeLinecap="round" />
    <circle cx="52" cy="48" r="7" fill="#E3B866" />
    <circle cx="148" cy="100" r="5" fill="#F08A6C" />
  </BaseFrame>
);

export const LostFoundEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <circle cx="92" cy="72" r="28" fill="#FFFFFF" stroke="#1F6F5C" strokeWidth="5" />
    <path d="M113 93l24 24" stroke="#14463A" strokeWidth="7" strokeLinecap="round" />
    <circle cx="84" cy="68" r="3.5" fill="#1F6F5C" />
    <circle cx="92" cy="62" r="3.5" fill="#1F6F5C" />
    <circle cx="100" cy="68" r="3.5" fill="#1F6F5C" />
    <path d="M84 79c0-5 16-5 16 0 0 4-3.5 6-8 6s-8-2-8-6z" fill="#E3B866" />
  </BaseFrame>
);

export const AdoptionsEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <path
      d="M54 78L100 42l46 36v42a8 8 0 0 1-8 8H62a8 8 0 0 1-8-8V78z"
      fill="#FFFFFF"
      stroke="#1F6F5C"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path d="M46 80l54-42 54 42" stroke="#14463A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M100 107s-18-11-18-23a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 12-18 23-18 23z"
      fill="#F08A6C"
    />
  </BaseFrame>
);

export const CampaignsEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <circle cx="100" cy="78" r="34" fill="#E3B866" />
    <circle cx="100" cy="78" r="25" fill="#FCF6E8" stroke="#D4A04A" strokeWidth="2.5" strokeDasharray="4 4" />
    <path
      d="M100 92s-15-9-15-19a8.5 8.5 0 0 1 15-5 8.5 8.5 0 0 1 15 5c0 10-15 19-15 19z"
      fill="#1F6F5C"
    />
    <circle cx="56" cy="54" r="6" fill="#F08A6C" />
    <circle cx="144" cy="58" r="5" fill="#1F6F5C" />
  </BaseFrame>
);

export const VolunteersEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <circle cx="78" cy="64" r="14" fill="#1F6F5C" />
    <circle cx="122" cy="64" r="14" fill="#E3B866" />
    <path d="M56 112c0-13 10-22 22-22s22 9 22 22" fill="#1F6F5C" />
    <path d="M100 112c0-13 10-22 22-22s22 9 22 22" fill="#E3B866" />
    <circle cx="100" cy="48" r="10" fill="#F08A6C" />
  </BaseFrame>
);

export const NotificationsEmptyIllustration = ({ className }) => (
  <BaseFrame className={className}>
    <path
      d="M100 38c-16 0-28 13-28 29v19l-8 10h72l-8-10V67c0-16-12-29-28-29z"
      fill="#1F6F5C"
    />
    <circle cx="100" cy="108" r="8" fill="#E3B866" />
    <circle cx="125" cy="46" r="10" fill="#F08A6C" />
    <path d="M121 46l3 3 5-5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </BaseFrame>
);

export const EMPTY_ILLUSTRATIONS = {
  pets: PetsEmptyIllustration,
  tasks: TasksEmptyIllustration,
  rescues: RescuesEmptyIllustration,
  lostfound: LostFoundEmptyIllustration,
  adoptions: AdoptionsEmptyIllustration,
  campaigns: CampaignsEmptyIllustration,
  volunteers: VolunteersEmptyIllustration,
  notifications: NotificationsEmptyIllustration,
};

