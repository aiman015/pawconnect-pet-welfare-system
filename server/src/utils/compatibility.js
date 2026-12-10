/**
 * FR-ADO-07: compatibility score (0-100) between an adopter's saved
 * preferences and an AdoptablePet.
 *
 *   score = satisfied criteria / evaluated criteria * 100 (rounded)
 *
 * A criterion is evaluated only when the preference applies (for example,
 * "children" is evaluated only if the adopter has children). Every evaluated
 * criterion is reported in either `met` or `unmet`, so the UI can show both.
 */
export const computeAdoptionCompatibility = (pet = {}, prefs = {}) => {
  const met = [];
  const unmet = [];

  const check = (ok, metText, unmetText) => {
    if (ok) met.push(metText);
    else unmet.push(unmetText);
  };

  const name = pet.name || 'This pet';
  const prefSpecies = String(prefs.preferredSpecies || 'any').toLowerCase();
  const living = String(prefs.livingType || 'house').toLowerCase();
  const hasChildren = Boolean(prefs.hasChildren);
  const otherPets = String(prefs.otherPets || 'none').toLowerCase();
  const experience = String(prefs.experienceLevel || 'some-experience').toLowerCase();
  const hours = Number(prefs.hoursAvailablePerDay) || 2;
  const budget = Number(prefs.monthlyBudget) || 6000;
  const prefSize = String(prefs.preferredSize || 'any').toLowerCase();
  const prefTemp = String(prefs.preferredTemperament || '').toLowerCase();

  // 1. Pet type
  if (prefSpecies !== 'any') {
    check(
      prefSpecies === pet.species,
      `Pet type: ${name} is a ${pet.species}, as you prefer.`,
      `Pet type: you prefer a ${prefSpecies}, but ${name} is a ${pet.species}.`
    );
  }

  // 2. Size
  if (prefSize !== 'any' && pet.size) {
    check(
      prefSize === pet.size,
      `Size: ${name} is ${pet.size}, as you prefer.`,
      `Size: you prefer ${prefSize}, but ${name} is ${pet.size}.`
    );
  }

  // 3. Living situation
  if (living === 'apartment' || living === 'hostel') {
    check(
      pet.energyLevel === 'low' || pet.size === 'small',
      `Home: a ${pet.energyLevel}-energy ${pet.size} pet suits ${living} living.`,
      `Home: a ${pet.energyLevel}-energy ${pet.size} pet may find ${living} living cramped.`
    );
  } else {
    met.push(`Home: your ${living} gives ${name} room to play and rest.`);
  }

  // 4. Children
  if (hasChildren) {
    check(
      Boolean(pet.goodWithChildren),
      `Children: ${name} is comfortable around children.`,
      `Children: ${name} prefers a home without young children.`
    );
  }

  // 5. Other pets
  if (otherPets && otherPets !== 'none') {
    check(
      Boolean(pet.goodWithPets),
      `Other pets: ${name} gets along with other pets.`,
      `Other pets: ${name} is happiest as the only pet.`
    );
  }

  // 6. Time available
  const neededHours = Number(pet.dailyCareHoursNeeded) || 2;
  check(
    hours >= neededHours,
    `Time: your ${hours}h/day covers ${name}'s ~${neededHours}h/day of care.`,
    `Time: ${name} needs ~${neededHours}h/day, but you have ${hours}h/day.`
  );

  // 7. Budget
  const estCost = Number(pet.estimatedMonthlyCost) || 4000;
  check(
    budget >= estCost,
    `Budget: estimated care (~Rs. ${estCost.toLocaleString()}/month) fits your budget.`,
    `Budget: estimated care (~Rs. ${estCost.toLocaleString()}/month) is above your budget.`
  );

  // 8. Experience vs special needs
  if (pet.specialNeeds) {
    check(
      experience !== 'first-time',
      `Experience: your experience suits ${name}'s special care needs.`,
      `Experience: ${name} has special needs that suit an experienced owner.`
    );
  }

  // 9. Temperament
  if (prefTemp && Array.isArray(pet.personalityTraits) && pet.personalityTraits.length) {
    const matchedTrait = pet.personalityTraits.find(
      (t) => t.toLowerCase().includes(prefTemp) || prefTemp.includes(t.toLowerCase())
    );
    check(
      Boolean(matchedTrait),
      `Temperament: ${name} is known for being ${String(matchedTrait).toLowerCase()}.`,
      `Temperament: you prefer "${prefTemp}", which isn't one of ${name}'s traits.`
    );
  }

  const evaluated = met.length + unmet.length;
  const score = evaluated > 0 ? Math.round((met.length / evaluated) * 100) : 0;

  return {
    score,
    met,
    unmet,
    // Kept for older code that stores a single list on adoption requests
    reasons: [...met, ...unmet.map((u) => `Warning: ${u}`)],
  };
};

export default computeAdoptionCompatibility;
