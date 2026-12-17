import mongoose from 'mongoose';
import CareTask from '../models/CareTask.js';
import Pet from '../models/Pet.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import {
  combineDueDateTime,
  computeNextDueDate,
  DEFAULT_ROUTINES_BY_SPECIES,
  syncOverdueTasksForOwner,
  syncPetCareStats,
} from '../utils/careTaskHelpers.js';

const ensureValidId = (id, label = 'identifier') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

const ensurePetOwned = async (petId, userId) => {
  ensureValidId(petId, 'pet identifier');
  const pet = await Pet.findById(petId);
  if (!pet || !pet.isActive) {
    throw new ApiError(404, 'Pet profile not found.');
  }
  if (pet.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'You do not have permission to manage tasks for this pet.');
  }
  return pet;
};

const ensureTaskOwned = async (taskId, userId) => {
  ensureValidId(taskId, 'task identifier');
  const task = await CareTask.findById(taskId).populate('pet', 'name species photo');
  if (!task) {
    throw new ApiError(404, 'Care task not found.');
  }
  if (task.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'You do not have permission to access this care task.');
  }
  return task;
};

const toLocalDayKey = (dateInput) => {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getTasks = asyncHandler(async (req, res) => {
  await syncOverdueTasksForOwner(req.user._id);

  const { pet, category, status, date, search } = req.query;
  const filter = { owner: req.user._id };

  if (pet && pet !== 'all') {
    ensureValidId(pet, 'pet filter');
    filter.pet = pet;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (status && status !== 'all') {
    if (status === 'upcoming') {
      const now = new Date();
      const in7Days = new Date();
      in7Days.setDate(in7Days.getDate() + 7);
      in7Days.setHours(23, 59, 59, 999);
      filter.status = 'pending';
      filter.dueDate = { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()), $lte: in7Days };
    } else {
      filter.status = status;
    }
  }

  if (date) {
    const [y, m, d] = String(date).split('-').map(Number);
    if (y && m && d) {
      const start = new Date(y, m - 1, d, 0, 0, 0, 0);
      const end = new Date(y, m - 1, d, 23, 59, 59, 999);
      filter.dueDate = { $gte: start, $lte: end };
    }
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ title: regex }, { notes: regex }];
  }

  const tasks = await CareTask.find(filter)
    .populate('pet', 'name species photo')
    .sort({ dueDate: 1, time: 1, createdAt: -1 });

  return apiSuccess(
    res,
    { tasks, total: tasks.length },
    'Care tasks fetched successfully.'
  );
});

export const createTask = asyncHandler(async (req, res) => {
  const { pet: petId, title, category, frequency, dueDate, time, notes, reminderEnabled } =
    req.body;

  await ensurePetOwned(petId, req.user._id);

  const dueDt = combineDueDateTime(dueDate, time || '09:00');
  const initialStatus = dueDt.getTime() < Date.now() ? 'overdue' : 'pending';

  const task = await CareTask.create({
    owner: req.user._id,
    pet: petId,
    title,
    category: category || 'other',
    frequency: frequency || 'once',
    dueDate: new Date(dueDate),
    time: time || '09:00',
    notes: notes || '',
    status: initialStatus,
    reminderEnabled: reminderEnabled ?? true,
  });

  await syncPetCareStats(petId);
  const populated = await CareTask.findById(task._id).populate(
    'pet',
    'name species photo'
  );

  return apiSuccess(
    res,
    { task: populated },
    'Care task created successfully.',
    201
  );
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await ensureTaskOwned(req.params.id, req.user._id);

  const originalPetId = task.pet?._id?.toString() || task.pet?.toString();

  if (req.body.pet && req.body.pet !== originalPetId) {
    await ensurePetOwned(req.body.pet, req.user._id);
    task.pet = req.body.pet;
  }

  const fields = [
    'title',
    'category',
    'frequency',
    'dueDate',
    'time',
    'notes',
    'reminderEnabled',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      task[f] = f === 'dueDate' ? new Date(req.body[f]) : req.body[f];
    }
  });

  if (req.body.status !== undefined) {
    task.status = req.body.status;
    if (req.body.status === 'completed' && !task.completedAt) {
      task.completedAt = new Date();
    } else if (req.body.status !== 'completed') {
      task.completedAt = undefined;
    }
  } else if (task.status !== 'completed') {
    const dueDt = combineDueDateTime(task.dueDate, task.time);
    task.status = dueDt.getTime() < Date.now() ? 'overdue' : 'pending';
  }

  await task.save();
  await syncPetCareStats(task.pet._id || task.pet);
  if (originalPetId && originalPetId !== (task.pet._id || task.pet).toString()) {
    await syncPetCareStats(originalPetId);
  }

  const populated = await CareTask.findById(task._id).populate(
    'pet',
    'name species photo'
  );

  return apiSuccess(
    res,
    { task: populated },
    'Care task updated successfully.'
  );
});

export const completeTask = asyncHandler(async (req, res) => {
  const task = await ensureTaskOwned(req.params.id, req.user._id);

  if (task.status === 'completed') {
    return apiSuccess(
      res,
      { task, nextTask: null },
      'Task is already marked completed.'
    );
  }

  const now = new Date();
  task.status = 'completed';
  task.completedAt = now;
  task.completionHistory.push({ date: now });
  await task.save();

  let nextTask = null;
  if (['daily', 'weekly', 'monthly'].includes(task.frequency)) {
    const nextDue = computeNextDueDate(task.dueDate, task.frequency);
    // Ensure recurring occurrence starts from future if overdue task was completed late
    const nextCombined = combineDueDateTime(nextDue, task.time);
    const adjustedDue =
      nextCombined.getTime() < now.getTime()
        ? computeNextDueDate(now, task.frequency)
        : nextDue;

    const createdNext = await CareTask.create({
      owner: task.owner,
      pet: task.pet._id || task.pet,
      title: task.title,
      category: task.category,
      frequency: task.frequency,
      dueDate: adjustedDue,
      time: task.time,
      notes: task.notes,
      status: 'pending',
      completionHistory: task.completionHistory,
      reminderEnabled: task.reminderEnabled,
    });

    nextTask = await CareTask.findById(createdNext._id).populate(
      'pet',
      'name species photo'
    );
  }

  const updatedPet = await syncPetCareStats(task.pet._id || task.pet);
  const populatedTask = await CareTask.findById(task._id).populate(
    'pet',
    'name species photo'
  );

  return apiSuccess(
    res,
    { task: populatedTask, nextTask, pet: updatedPet },
    nextTask
      ? `Completed! Next ${task.frequency} reminder scheduled.`
      : 'Task marked as completed!'
  );
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await ensureTaskOwned(req.params.id, req.user._id);
  const petId = task.pet?._id || task.pet;
  await CareTask.deleteOne({ _id: task._id });
  await syncPetCareStats(petId);

  return apiSuccess(res, { id: task._id }, 'Care task deleted.');
});

export const getTaskStats = asyncHandler(async (req, res) => {
  await syncOverdueTasksForOwner(req.user._id);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const next7End = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 59, 999);

  const [pending, completed, overdue, upcoming, pets] = await Promise.all([
    CareTask.countDocuments({ owner: req.user._id, status: 'pending' }),
    CareTask.countDocuments({ owner: req.user._id, status: 'completed' }),
    CareTask.countDocuments({ owner: req.user._id, status: 'overdue' }),
    CareTask.countDocuments({
      owner: req.user._id,
      status: 'pending',
      dueDate: { $gte: todayStart, $lte: next7End },
    }),
    Pet.find({ owner: req.user._id, isActive: true }).select(
      'name species photo wellnessScore wellnessLabel careStats vaccinationStatus vaccinations'
    ),
  ]);

  const total = pending + completed + overdue;
  const completionPercent =
    total > 0 ? Math.round((completed / total) * 100) : 0;

  // Today's and this week's picture, which is what an owner actually checks.
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const [todayTotal, todayCompleted, weekTotal, weekCompleted, missedAgg] =
    await Promise.all([
      CareTask.countDocuments({ owner: req.user._id, dueDate: { $gte: todayStart, $lte: todayEnd } }),
      CareTask.countDocuments({ owner: req.user._id, status: 'completed', dueDate: { $gte: todayStart, $lte: todayEnd } }),
      CareTask.countDocuments({ owner: req.user._id, dueDate: { $gte: weekStart, $lte: todayEnd } }),
      CareTask.countDocuments({ owner: req.user._id, status: 'completed', dueDate: { $gte: weekStart, $lte: todayEnd } }),
      CareTask.aggregate([
        { $match: { owner: req.user._id, lastMissedAt: { $gte: weekStart } } },
        { $group: { _id: null, missed: { $sum: '$missedCount' } } },
      ]),
    ]);
  const dueToday = todayTotal - todayCompleted;
  // Pending tasks from tomorrow to the end of the next 7 days (today not counted twice).
  const laterThisWeek = await CareTask.countDocuments({
    owner: req.user._id,
    status: 'pending',
    dueDate: { $gt: todayEnd, $lte: next7End },
  });
  const todayPercent =
    todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : null;
  const weekPercent =
    weekTotal > 0 ? Math.round((weekCompleted / weekTotal) * 100) : 0;

  return apiSuccess(
    res,
    {
      stats: {
        pending,
        completed,
        overdue,
        upcoming,
        total,
        completionPercent,
        dueToday,
        laterThisWeek,
        todayTotal,
        todayCompleted,
        todayPercent,
        weekTotal,
        weekCompleted,
        weekPercent,
        missedThisWeek: missedAgg[0]?.missed || 0,
      },
      pets,
    },
    'Care task statistics fetched successfully.'
  );
});

export const getCalendarTasks = asyncHandler(async (req, res) => {
  await syncOverdueTasksForOwner(req.user._id);

  const now = new Date();
  const month = Number.parseInt(req.query.month, 10) || now.getMonth() + 1;
  const year = Number.parseInt(req.query.year, 10) || now.getFullYear();

  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const filter = {
    owner: req.user._id,
    dueDate: { $gte: start, $lte: end },
  };
  if (req.query.pet && req.query.pet !== 'all') {
    ensureValidId(req.query.pet, 'pet filter');
    filter.pet = req.query.pet;
  }

  const tasks = await CareTask.find(filter)
    .populate('pet', 'name species photo')
    .sort({ dueDate: 1, time: 1 });

  const days = {};
  for (const task of tasks) {
    const key = toLocalDayKey(task.dueDate);
    if (!days[key]) {
      days[key] = { completed: 0, upcoming: 0, overdue: 0, tasks: [] };
    }
    if (task.status === 'completed') days[key].completed += 1;
    else if (task.status === 'overdue') days[key].overdue += 1;
    else days[key].upcoming += 1;

    days[key].tasks.push(task);
  }

  return apiSuccess(
    res,
    {
      month,
      year,
      days,
      tasks,
    },
    'Calendar tasks fetched successfully.'
  );
});

export const applyDefaultRoutine = asyncHandler(async (req, res) => {
  const petId = req.params.petId || req.body.petId;
  if (!petId) {
    throw new ApiError(400, 'Please specify a pet ID to apply default routine.');
  }

  const pet = await ensurePetOwned(petId, req.user._id);
  const templates =
    DEFAULT_ROUTINES_BY_SPECIES[pet.species] || DEFAULT_ROUTINES_BY_SPECIES.other;

  const existingActive = await CareTask.find({
    owner: req.user._id,
    pet: pet._id,
    status: { $in: ['pending', 'overdue'] },
  }).select('title');

  const existingTitles = new Set(
    existingActive.map((t) => t.title.toLowerCase())
  );

  const now = new Date();
  const toInsert = [];

  for (const tpl of templates) {
    if (existingTitles.has(tpl.title.toLowerCase())) continue;

    const due = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + (tpl.offsetDays || 0),
      12,
      0,
      0,
      0
    );
    // Keep today's routines pending if time hasn't passed or schedule for tomorrow if time already passed today
    const dueDt = combineDueDateTime(due, tpl.time);
    if (tpl.offsetDays === 0 && dueDt.getTime() < now.getTime()) {
      due.setDate(due.getDate() + 1);
    }

    toInsert.push({
      owner: req.user._id,
      pet: pet._id,
      title: tpl.title,
      category: tpl.category,
      frequency: tpl.frequency,
      dueDate: due,
      time: tpl.time,
      notes: tpl.notes,
      status: 'pending',
      reminderEnabled: true,
    });
  }

  const created = toInsert.length > 0 ? await CareTask.insertMany(toInsert) : [];
  const updatedPet = await syncPetCareStats(pet._id);

  return apiSuccess(
    res,
    {
      createdCount: created.length,
      pet: updatedPet,
    },
    created.length > 0
      ? `Applied ${created.length} default ${pet.species} care tasks for ${pet.name}!`
      : `${pet.name} already has all default ${pet.species} routine tasks active.`,
    created.length > 0 ? 201 : 200
  );
});

