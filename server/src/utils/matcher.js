const tokenize = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Computes possible match score (0-100) and human-readable reasons
 * between a lost post and a found post.
 */
export const computeLostFoundMatch = (source, candidate) => {
  if (!source || !candidate) return { score: 0, reasons: [] };

  // Hard filter on species & opposite post type
  if (
    String(source.species).toLowerCase() !==
      String(candidate.species).toLowerCase() ||
    source.type === candidate.type
  ) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons = [`Same species (${source.species})`];

  // 1. Microchip exact match bonus (+30)
  const chipA = String(source.microchipInfo || '').trim().toLowerCase();
  const chipB = String(candidate.microchipInfo || '').trim().toLowerCase();
  if (chipA && chipB && chipA === chipB) {
    score += 30;
    reasons.push('Exact microchip ID match!');
  }

  // 2. Collar/tag overlap (+15)
  const collarTokensA = tokenize(source.collarTagInfo);
  const collarTokensB = tokenize(candidate.collarTagInfo);
  const collarShared = collarTokensA.filter((t) => collarTokensB.includes(t));
  if (collarShared.length > 0) {
    score += Math.min(15, collarShared.length * 8);
    reasons.push(`Matching collar/tag details (${collarShared.join(', ')})`);
  }

  // 3. Breed similarity (up to 20)
  const breedA = String(source.breed || '').trim().toLowerCase();
  const breedB = String(candidate.breed || '').trim().toLowerCase();
  if (breedA && breedB) {
    if (breedA === breedB || breedA.includes(breedB) || breedB.includes(breedA)) {
      score += 20;
      reasons.push(`Breed match (${candidate.breed || source.breed})`);
    } else {
      const bTokA = tokenize(breedA);
      const bTokB = tokenize(breedB);
      if (bTokA.some((t) => bTokB.includes(t))) {
        score += 10;
        reasons.push('Similar breed family');
      }
    }
  }

  // 4. Color overlap (up to 20)
  const colorTokensA = tokenize(source.color);
  const colorTokensB = tokenize(candidate.color);
  const sharedColors = colorTokensA.filter((c) => colorTokensB.includes(c));
  if (sharedColors.length > 0) {
    score += Math.min(20, 12 + sharedColors.length * 4);
    reasons.push(`Matching coat/color (${sharedColors.join(', ')})`);
  }

  // 5. Size (up to 12)
  if (source.size && candidate.size) {
    if (source.size === candidate.size) {
      score += 12;
      reasons.push(`Same size (${source.size})`);
    } else {
      score += 3;
    }
  }

  // 6. Gender (up to 8)
  if (source.gender && candidate.gender) {
    if (source.gender === candidate.gender && source.gender !== 'unknown') {
      score += 8;
      reasons.push(`Same gender (${source.gender})`);
    } else if (source.gender === 'unknown' || candidate.gender === 'unknown') {
      score += 3;
    }
  }

  // 7. Location proximity / City & Area (up to 22)
  const coordsA = source.lastSeenOrFoundLocation?.coordinates;
  const coordsB = candidate.lastSeenOrFoundLocation?.coordinates;
  let geoPts = 0;

  if (
    Array.isArray(coordsA) &&
    coordsA.length === 2 &&
    Array.isArray(coordsB) &&
    coordsB.length === 2
  ) {
    const distKm = haversineKm(coordsA[1], coordsA[0], coordsB[1], coordsB[0]);
    if (distKm <= 2) {
      geoPts = 22;
      reasons.push(`Very close location (~${distKm.toFixed(1)} km apart)`);
    } else if (distKm <= 6) {
      geoPts = 17;
      reasons.push(`Nearby location (~${distKm.toFixed(1)} km apart)`);
    } else if (distKm <= 15) {
      geoPts = 11;
      reasons.push(`Within ${Math.round(distKm)} km radius`);
    }
  }

  const cityA = String(source.lastSeenOrFoundLocation?.city || '').toLowerCase();
  const cityB = String(candidate.lastSeenOrFoundLocation?.city || '').toLowerCase();
  if (geoPts === 0 && cityA && cityB && cityA === cityB) {
    geoPts = 10;
    reasons.push(`Same city (${candidate.lastSeenOrFoundLocation.city})`);
  }

  const areaA = String(source.lastSeenOrFoundLocation?.area || '').toLowerCase();
  const areaB = String(candidate.lastSeenOrFoundLocation?.area || '').toLowerCase();
  if (areaA && areaB && (areaA.includes(areaB) || areaB.includes(areaA))) {
    geoPts = Math.min(24, geoPts + 5);
    if (!reasons.some((r) => r.includes('close') || r.includes('Nearby'))) {
      reasons.push(`Matching area (${candidate.lastSeenOrFoundLocation.area})`);
    }
  }
  score += geoPts;

  // 8. Date range closeness (up to 10)
  if (source.dateTime && candidate.dateTime) {
    const diffDays =
      Math.abs(new Date(source.dateTime) - new Date(candidate.dateTime)) /
      (1000 * 60 * 60 * 24);
    if (diffDays <= 1) {
      score += 10;
      reasons.push('Reported within 24 hours of each other');
    } else if (diffDays <= 4) {
      score += 7;
      reasons.push('Reported within a few days of each other');
    } else if (diffDays <= 14) {
      score += 4;
    }
  }

  // 9. Special marks keyword overlap (up to 12)
  const marksA = tokenize(source.specialMarks + ' ' + source.description);
  const marksB = tokenize(candidate.specialMarks + ' ' + candidate.description);
  const sharedMarks = Array.from(
    new Set(marksA.filter((w) => marksB.includes(w)))
  );
  if (sharedMarks.length > 0) {
    score += Math.min(12, sharedMarks.length * 4);
    reasons.push(`Shared visual/mark notes (${sharedMarks.slice(0, 3).join(', ')})`);
  }

  const finalScore = Math.min(100, Math.max(5, Math.round(score)));
  return { score: finalScore, reasons };
};

export default computeLostFoundMatch;

