export const VOLUNTEER_BADGE_CATALOG = [
  {
    name: 'First Step Supporter',
    description: 'Completed your first volunteer contribution.',
    iconKey: 'sparkles',
  },
  {
    name: 'Rescue Helper',
    description: 'Completed 2+ volunteer shifts or supported stray feeding/cleaning.',
    iconKey: 'shield',
  },
  {
    name: 'Foster Supporter',
    description: 'Provided temporary foster care or helped find forever homes.',
    iconKey: 'heart',
  },
  {
    name: 'Transport Hero',
    description: 'Transported injured or rescued pets safely to veterinary clinics.',
    iconKey: 'truck',
  },
  {
    name: 'Community Voice',
    description: 'Supported adoption drives, photography, fundraising, or awareness.',
    iconKey: 'megaphone',
  },
  {
    name: 'Compassionate Champion',
    description: 'Logged 10+ volunteer hours or 4+ completed tasks.',
    iconKey: 'award',
  },
];

/**
 * Evaluates a VolunteerProfile and returns any newly earned badge names.
 */
export const evaluateVolunteerBadges = (profile) => {
  const history = profile.contributionHistory || [];
  const totalHours = Number(profile.totalHours) || 0;
  const existing = new Set(profile.badges || []);
  const types = new Set(history.map((h) => h.type));

  const earned = [];
  const checkAndAdd = (name, condition) => {
    if (condition && !existing.has(name)) {
      existing.add(name);
      earned.push(name);
    }
  };

  checkAndAdd('First Step Supporter', history.length >= 1);
  checkAndAdd(
    'Rescue Helper',
    history.length >= 2 ||
      types.has('feeding-strays') ||
      types.has('shelter-cleaning')
  );
  checkAndAdd(
    'Foster Supporter',
    types.has('foster-care') || types.has('finding-homes')
  );
  checkAndAdd('Transport Hero', types.has('transport-to-clinic'));
  checkAndAdd(
    'Community Voice',
    types.has('social-media-awareness') ||
      types.has('pet-photography') ||
      types.has('adoption-drive') ||
      types.has('fundraising')
  );
  checkAndAdd(
    'Compassionate Champion',
    totalHours >= 10 || history.length >= 4
  );

  profile.badges = Array.from(existing);
  return earned;
};

