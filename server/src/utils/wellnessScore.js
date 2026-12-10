/**
 * Computes a 0-100 wellness score for a Pet based on:
 * 1. Completed vs overdue care tasks (40 pts)
 * 2. Vaccination currency (35 pts)
 * 3. Veterinary checkup recency (25 pts)
 */
export const calculateWellnessScore = (pet = {}, taskStats = null) => {
  const stats = taskStats || pet.careStats || {};
  const completed = Number(stats.completedTasks) || 0;
  const overdue = Number(stats.overdueTasks) || 0;
  const totalTasks = completed + overdue;

  // 1. Care tasks (40 pts)
  let taskScore = 32; // Baseline when no care tasks are logged yet
  if (totalTasks > 0) {
    const completionRatio = completed / totalTasks;
    const overduePenalty = Math.min(20, overdue * 6);
    taskScore = Math.max(0, Math.round(completionRatio * 40 - overduePenalty * 0.4));
  }

  // 2. Vaccination currency (35 pts)
  let vaccineScore = 18;
  const status = pet.vaccinationStatus || 'unknown';
  if (status === 'up_to_date' || status === 'not_applicable') {
    vaccineScore = 35;
  } else if (status === 'due_soon') {
    vaccineScore = 24;
  } else if (status === 'overdue') {
    vaccineScore = 8;
  }

  // Refine using individual vaccination nextDueDate entries if present
  if (Array.isArray(pet.vaccinations) && pet.vaccinations.length > 0 && status !== 'not_applicable') {
    const now = Date.now();
    const soonWindow = now + 30 * 24 * 60 * 60 * 1000;
    const hasOverdueShot = pet.vaccinations.some(
      (v) => v.nextDueDate && new Date(v.nextDueDate).getTime() < now
    );
    const hasDueSoonShot = pet.vaccinations.some(
      (v) =>
        v.nextDueDate &&
        new Date(v.nextDueDate).getTime() >= now &&
        new Date(v.nextDueDate).getTime() <= soonWindow
    );

    if (hasOverdueShot) {
      vaccineScore = Math.min(vaccineScore, 12);
    } else if (hasDueSoonShot) {
      vaccineScore = Math.min(vaccineScore, 26);
    } else if (status === 'unknown') {
      vaccineScore = 30;
    }
  }

  // 3. Checkup recency (25 pts)
  let checkupScore = 15; // Baseline if not recorded yet
  if (pet.lastCheckupDate) {
    const daysSince =
      (Date.now() - new Date(pet.lastCheckupDate).getTime()) /
      (1000 * 60 * 60 * 24);
    if (daysSince <= 180) {
      checkupScore = 25;
    } else if (daysSince <= 365) {
      checkupScore = 19;
    } else if (daysSince <= 540) {
      checkupScore = 12;
    } else {
      checkupScore = 7;
    }
  } else if (
    Array.isArray(pet.medicalConditions) &&
    pet.medicalConditions.length > 0
  ) {
    checkupScore = 10;
  }

  const score = Math.min(100, Math.max(0, Math.round(taskScore + vaccineScore + checkupScore)));

  let label = 'Needs Attention';
  if (score >= 80) label = 'Excellent';
  else if (score >= 55) label = 'Good';

  return {
    score,
    label,
    breakdown: {
      careRoutines: Math.round((taskScore / 40) * 100),
      vaccinations: Math.round((vaccineScore / 35) * 100),
      vetCheckups: Math.round((checkupScore / 25) * 100),
    },
  };
};

export default calculateWellnessScore;

