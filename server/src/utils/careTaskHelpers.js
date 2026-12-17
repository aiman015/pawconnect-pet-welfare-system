import CareTask from '../models/CareTask.js';
import Pet from '../models/Pet.js';
import calculateWellnessScore from './wellnessScore.js';

export const combineDueDateTime = (dueDate, timeStr = '09:00') => {
  const base = new Date(dueDate);
  if (Number.isNaN(base.getTime())) return new Date(0);
  const [hh, mm] = String(timeStr || '09:00')
    .split(':')
    .map((v) => Number.parseInt(v, 10));
  const combined = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate(),
    Number.isFinite(hh) ? hh : 9,
    Number.isFinite(mm) ? mm : 0,
    0,
    0
  );
  return combined;
};

export const computeNextDueDate = (currentDueDate, frequency) => {
  const next = new Date(currentDueDate);
  if (frequency === 'daily') {
    next.setDate(next.getDate() + 1);
  } else if (frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (frequency === 'monthly') {
    const origDay = next.getDate();
    next.setMonth(next.getMonth() + 1);
    if (next.getDate() < origDay) {
      next.setDate(0);
    }
  }
  return next;
};

/**
 * Finds pending tasks whose scheduled dueDate + time is in the past and marks them overdue.
 * Also syncs affected pets' careStats and wellnessScore.
 */
export const syncOverdueTasksForOwner = async (ownerId) => {
  const now = new Date();

  // Clear leftover tasks of removed pets, and keep every pet's score current
  // (vaccination status now comes from the records).
  const ownerPets = await Pet.find({ owner: ownerId }).select('_id isActive');
  const removedIds = ownerPets.filter((p) => !p.isActive).map((p) => p._id);
  if (removedIds.length > 0) {
    await CareTask.deleteMany({ pet: { $in: removedIds }, status: { $in: ['pending', 'overdue'] } });
  }
  await Promise.all(ownerPets.filter((p) => p.isActive).map((p) => syncPetCareStats(p._id)));
  const pendingTasks = await CareTask.find({
    owner: ownerId,
    status: 'pending',
  }).select('_id pet dueDate time');

  const overdueIds = [];
  const affectedPetIds = new Set();

  for (const task of pendingTasks) {
    const dueDt = combineDueDateTime(task.dueDate, task.time);
    if (dueDt.getTime() < now.getTime()) {
      overdueIds.push(task._id);
      affectedPetIds.add(task.pet.toString());
    }
  }

  if (overdueIds.length > 0) {
    await CareTask.updateMany(
      { _id: { $in: overdueIds } },
      { $set: { status: 'overdue' } }
    );
  }

  // A daily routine (feeding, water, walk) that was not done on an earlier day
  // is simply missed: count it and move the task to today, so the overdue
  // number only shows what is late today instead of growing every day.
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const staleDaily = await CareTask.find({
    owner: ownerId,
    frequency: 'daily',
    status: { $in: ['pending', 'overdue'] },
    dueDate: { $lt: todayStart },
  }).select('_id pet dueDate time missedCount');

  for (const task of staleDaily) {
    const due = new Date(task.dueDate);
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const daysMissed = Math.max(
      1,
      Math.round((todayStart.getTime() - dueDay.getTime()) / 86400000)
    );
    const today = new Date(todayStart);
    today.setHours(12, 0, 0, 0);
    const lateToday = combineDueDateTime(today, task.time).getTime() < now.getTime();
    await CareTask.updateOne(
      { _id: task._id },
      {
        $set: {
          dueDate: today,
          status: lateToday ? 'overdue' : 'pending',
          lastMissedAt: task.dueDate,
        },
        $inc: { missedCount: daysMissed },
      }
    );
    affectedPetIds.add(task.pet.toString());
  }

  if (affectedPetIds.size > 0) {
    await Promise.all(
      Array.from(affectedPetIds).map((petId) => syncPetCareStats(petId))
    );
  }

  return overdueIds.length;
};

/**
 * Recomputes a pet's careStats (completed, overdue, upcoming) and wellnessScore.
 */
export const syncPetCareStats = async (petId) => {
  const pet = await Pet.findById(petId);
  if (!pet || !pet.isActive) return null;

  const [completedTasks, overdueTasks, upcomingTasks] = await Promise.all([
    CareTask.countDocuments({ pet: petId, status: 'completed' }),
    CareTask.countDocuments({ pet: petId, status: 'overdue' }),
    CareTask.countDocuments({ pet: petId, status: 'pending' }),
  ]);

  pet.careStats = {
    completedTasks,
    overdueTasks,
    upcomingTasks,
  };

  const wellness = calculateWellnessScore(pet, pet.careStats);
  pet.wellnessScore = wellness.score;
  pet.wellnessLabel = wellness.label;
  await pet.save();
  return pet;
};

export const DEFAULT_ROUTINES_BY_SPECIES = {
  dog: [
    { title: 'Morning balanced meal', category: 'feeding', frequency: 'daily', time: '08:00', offsetDays: 0, notes: 'Fresh measured kibble or home-cooked portion' },
    { title: 'Fresh water bowl refill', category: 'water', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Rinse bowl and refill clean water' },
    { title: 'Evening walk & sniff exercise', category: 'walking', frequency: 'daily', time: '18:00', offsetDays: 0, notes: '30–45 min brisk walk' },
    { title: 'Coat brushing & ear check', category: 'grooming', frequency: 'weekly', time: '11:00', offsetDays: 2, notes: 'Remove loose fur and check ears' },
    { title: 'Nail trim & paw check', category: 'nail-trimming', frequency: 'monthly', time: '12:00', offsetDays: 5, notes: 'Trim sharp tips gently' },
    { title: 'Deworming & preventive check', category: 'deworming', frequency: 'monthly', time: '10:00', offsetDays: 7, notes: 'Confirm parasite prevention is current' },
  ],
  cat: [
    { title: 'Morning wet & dry meal', category: 'feeding', frequency: 'daily', time: '08:00', offsetDays: 0, notes: 'Measured portion with hydration' },
    { title: 'Water fountain / bowl refresh', category: 'water', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Keep away from litter box' },
    { title: 'Scoop litter box', category: 'cleaning', frequency: 'daily', time: '20:00', offsetDays: 0, notes: 'Scoop clumps and check droppings' },
    { title: 'Coat brushing session', category: 'grooming', frequency: 'weekly', time: '15:00', offsetDays: 2, notes: 'Reduces hairballs' },
    { title: 'Front claw tip trim', category: 'nail-trimming', frequency: 'monthly', time: '11:00', offsetDays: 6, notes: 'Trim clear tips only' },
  ],
  rabbit: [
    { title: 'Top up unlimited grass hay & greens', category: 'feeding', frequency: 'daily', time: '08:30', offsetDays: 0, notes: 'Timothy/orchard hay + leafy greens' },
    { title: 'Heavy ceramic water bowl refresh', category: 'water', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Wash and refill fresh water' },
    { title: 'Clean rabbit litter tray', category: 'cleaning', frequency: 'daily', time: '19:30', offsetDays: 0, notes: 'Check normal round droppings' },
    { title: 'Brush fur & check hocks/nails', category: 'grooming', frequency: 'weekly', time: '11:00', offsetDays: 3, notes: 'Gentle brush, never bathe in water' },
  ],
  bird: [
    { title: 'Serve morning veggie chop & pellets', category: 'feeding', frequency: 'daily', time: '08:00', offsetDays: 0, notes: 'Remove perishable chop after 3 hours' },
    { title: 'Refresh drinking & bathing water', category: 'water', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Sanitize water dish' },
    { title: 'Swap cage tray liner paper', category: 'cleaning', frequency: 'daily', time: '19:00', offsetDays: 0, notes: 'Inspect droppings daily' },
    { title: 'Warm mist bath & perch scrub', category: 'bathing', frequency: 'weekly', time: '11:00', offsetDays: 2, notes: 'Lukewarm misting for plumage' },
  ],
  fish: [
    { title: 'Measured 2-minute feeding', category: 'feeding', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Do not overfeed' },
    { title: 'Check filter flow & thermometer', category: 'special-care', frequency: 'daily', time: '18:00', offsetDays: 0, notes: 'Confirm steady temperature' },
    { title: '25% partial water change & siphon', category: 'cleaning', frequency: 'weekly', time: '11:00', offsetDays: 3, notes: 'Always dose water dechlorinator' },
    { title: 'Water chemistry test (ammonia/nitrite)', category: 'vet-checkup', frequency: 'monthly', time: '12:00', offsetDays: 7, notes: 'Verify 0 ppm ammonia & nitrite' },
  ],
  hamster: [
    { title: 'Evening scatter-feed dry mix', category: 'feeding', frequency: 'daily', time: '20:00', offsetDays: 0, notes: 'Scatter for foraging enrichment' },
    { title: 'Verify sipper bottle & fresh water', category: 'water', frequency: 'daily', time: '20:15', offsetDays: 0, notes: 'Check bottle ball moves freely' },
    { title: 'Sift sand bath & spot-clean corners', category: 'cleaning', frequency: 'weekly', time: '18:00', offsetDays: 2, notes: 'Remove damp bedding only' },
    { title: 'Partial bedding refresh & wheel check', category: 'special-care', frequency: 'monthly', time: '17:00', offsetDays: 6, notes: 'Keep some clean old bedding for familiar scent' },
  ],
  turtle: [
    { title: 'Greens & pellet feeding', category: 'feeding', frequency: 'daily', time: '10:00', offsetDays: 0, notes: 'Feed aquatic turtles in water' },
    { title: 'Check water & basking dock temps', category: 'special-care', frequency: 'daily', time: '11:00', offsetDays: 0, notes: 'Verify UVB/heat lamps active' },
    { title: '30% dechlorinated water change', category: 'cleaning', frequency: 'weekly', time: '14:00', offsetDays: 3, notes: 'Wash hands thoroughly afterwards' },
    { title: 'Shell inspection & UVB bulb check', category: 'vet-checkup', frequency: 'monthly', time: '15:00', offsetDays: 7, notes: 'Replace UVB bulbs every 6 months' },
  ],
  other: [
    { title: 'Daily meal & nutrition check', category: 'feeding', frequency: 'daily', time: '09:00', offsetDays: 0, notes: 'Species-appropriate diet' },
    { title: 'Fresh water refill', category: 'water', frequency: 'daily', time: '09:15', offsetDays: 0, notes: 'Clean dish daily' },
    { title: 'Habitat cleaning', category: 'cleaning', frequency: 'weekly', time: '11:00', offsetDays: 3, notes: 'Sanitize enclosure safely' },
    { title: 'Monthly wellness & weight check', category: 'vet-checkup', frequency: 'monthly', time: '12:00', offsetDays: 7, notes: 'Monitor appetite and behavior' },
  ],
};


/** "14:05" -> "2:05 PM" for reminder messages. */
export const formatTime12h = (hhmm = '09:00') => {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
  if (!match) return hhmm || '';
  let hours = Number(match[1]);
  const period = hours >= 12 ? 'PM' : 'AM';
  hours %= 12;
  if (hours === 0) hours = 12;
  return `${hours}:${match[2]} ${period}`;
};
