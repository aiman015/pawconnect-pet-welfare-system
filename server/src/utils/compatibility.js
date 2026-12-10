/**
 * Computes compatibility score (0-100) and human-readable reasons/warnings
 * comparing adopter lifestyle preferences against an AdoptablePet.
 */
export const computeAdoptionCompatibility = (pet = {}, prefs = {}) => {
  let score = 50; // Neutral baseline
  const reasons = [];

  const prefSpecies = String(prefs.preferredSpecies || 'any').toLowerCase();
  const living = String(prefs.livingType || 'house').toLowerCase();
  const hasChildren = Boolean(prefs.hasChildren);
  const otherPets = String(prefs.otherPets || 'none').toLowerCase();
  const experience = String(prefs.experienceLevel || 'some-experience').toLowerCase();
  const hours = Number(prefs.hoursAvailablePerDay) || 2;
  const budget = Number(prefs.monthlyBudget) || 6000;
  const prefSize = String(prefs.preferredSize || 'any').toLowerCase();
  const prefTemp = String(prefs.preferredTemperament || '').toLowerCase();

  // 1. Species match
  if (prefSpecies === 'any' || prefSpecies === pet.species) {
    score += 12;
    if (prefSpecies === pet.species) {
      reasons.push(`Great fit: matches your preferred pet type (${pet.species}).`);
    }
  } else {
    score -= 18;
    reasons.push(`Note: you selected ${prefSpecies}, while ${pet.name} is a ${pet.species}.`);
  }

  // 2. Living situation vs energy & size
  if (living === 'apartment' || living === 'hostel') {
    if (pet.energyLevel === 'low' || pet.size === 'small') {
      score += 12;
      reasons.push(
        `Great fit: ${pet.energyLevel}-energy ${pet.size} ${pet.species} adapts comfortably to ${living} living.`
      );
    } else if (pet.energyLevel === 'high' && pet.size === 'large') {
      score -= 14;
      reasons.push(
        `Warning: high-energy large ${pet.species} may need extra daily outdoor runs from an ${living}.`
      );
    } else {
      score += 4;
    }
  } else if (living === 'house' || living === 'farm') {
    score += 10;
    reasons.push(`Great fit: your ${living} gives plenty of room for play and rest.`);
  }

  // 3. Children compatibility
  if (hasChildren) {
    if (pet.goodWithChildren) {
      score += 10;
      reasons.push(`Family friendly: ${pet.name} is comfortable around children.`);
    } else {
      score -= 20;
      reasons.push(`Warning: ${pet.name} prefers an adult-only or older-kids household.`);
    }
  }

  // 4. Other pets at home
  if (otherPets && otherPets !== 'none') {
    if (pet.goodWithPets) {
      score += 8;
      reasons.push(`Social companion: ${pet.name} gets along well with other pets.`);
    } else {
      score -= 18;
      reasons.push(`Warning: ${pet.name} thrives best as the only pet in the home.`);
    }
  }

  // 5. Daily available hours vs pet care hours needed
  const neededHours = Number(pet.dailyCareHoursNeeded) || 2;
  if (hours >= neededHours) {
    score += 10;
    reasons.push(
      `Schedule match: your ${hours}h/day covers ${pet.name}'s daily care & play needs.`
    );
  } else {
    score -= 14;
    reasons.push(
      `Warning: ${pet.name} typically needs ~${neededHours}h/day, more daily time than you currently have.`
    );
  }

  // 6. Monthly budget vs estimated care cost
  const estCost = Number(pet.estimatedMonthlyCost) || 4000;
  if (budget >= estCost) {
    score += 8;
    reasons.push(`Budget friendly: fits comfortably within your monthly care budget.`);
  } else {
    score -= 10;
    reasons.push(
      `Note: estimated monthly food & vet care (~Rs. ${estCost.toLocaleString()}) exceeds your listed budget.`
    );
  }

  // 7. Experience vs special needs
  if (pet.specialNeeds) {
    if (experience === 'experienced') {
      score += 6;
      reasons.push(`Helpful match: your pet experience supports ${pet.name}'s special care needs.`);
    } else if (experience === 'first-time') {
      score -= 10;
      reasons.push(`Note: ${pet.name} has special care needs that suit an experienced caretaker.`);
    }
  }

  // 8. Preferred size & temperament
  if (prefSize !== 'any' && pet.size) {
    if (prefSize === pet.size) {
      score += 6;
      reasons.push(`Matches your preferred ${prefSize} size.`);
    } else {
      score -= 4;
    }
  }

  if (prefTemp && Array.isArray(pet.personalityTraits)) {
    const matchedTrait = pet.personalityTraits.find((t) =>
      t.toLowerCase().includes(prefTemp) || prefTemp.includes(t.toLowerCase())
    );
    if (matchedTrait) {
      score += 8;
      reasons.push(`Personality fit: known for being ${matchedTrait.toLowerCase()}.`);
    }
  }

  const finalScore = Math.min(100, Math.max(15, Math.round(score)));
  return {
    score: finalScore,
    reasons: reasons.slice(0, 5),
  };
};

export default computeAdoptionCompatibility;

