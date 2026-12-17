import mongoose from 'mongoose';
import VolunteerOpportunity, {
  VOLUNTEER_ACTIVITY_TYPES,
  VOLUNTEER_OPPORTUNITY_STATUSES,
} from '../models/VolunteerOpportunity.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import Notification from '../models/Notification.js';
import {
  VOLUNTEER_BADGE_CATALOG,
  evaluateVolunteerBadges,
} from '../utils/volunteerBadges.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Shift dates are compared by day: a shift dated today is still upcoming.
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};
const MAX_SHIFT_HOURS = 24;

// @desc    Get current user's volunteer profile + badge catalog
// @route   GET /api/v1/volunteers/profile/me
// @access  Private
export const getMyVolunteerProfile = asyncHandler(async (req, res) => {
  let profile = await VolunteerProfile.findOne({ user: req.user._id }).populate(
    'contributionHistory.opportunity',
    'title type date location.city'
  );

  if (!profile) {
    profile = {
      user: req.user._id,
      availability: [],
      location: {
        city: req.user.city || 'Islamabad',
        area: req.user.area || '',
      },
      skills: [],
      preferredActivities: [],
      contributionHistory: [],
      totalHours: 0,
      badges: [],
    };
  }

  return apiSuccess(
    res,
    {
      profile,
      badgeCatalog: VOLUNTEER_BADGE_CATALOG,
    },
    'Volunteer profile fetched'
  );
});

// @desc    Create or update current user's volunteer profile
// @route   PUT /api/v1/volunteers/profile/me
// @access  Private
export const upsertMyVolunteerProfile = asyncHandler(async (req, res) => {
  const { availability, location, skills, preferredActivities } = req.body;

  const updateFields = {};

  if (Array.isArray(availability)) {
    updateFields.availability = availability
      .filter((slot) => slot && VALID_DAYS.includes(slot.day))
      .map((slot) => ({
        day: slot.day,
        from: slot.from || '09:00',
        to: slot.to || '17:00',
      }));
  }

  if (location && typeof location === 'object') {
    updateFields.location = {
      city: (location.city || req.user.city || 'Islamabad').trim(),
      area: (location.area || '').trim(),
    };
  }

  if (Array.isArray(skills)) {
    updateFields.skills = skills
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 20);
  }

  if (Array.isArray(preferredActivities)) {
    updateFields.preferredActivities = preferredActivities.filter((a) =>
      VOLUNTEER_ACTIVITY_TYPES.includes(a)
    );
  }

  const profile = await VolunteerProfile.findOneAndUpdate(
    { user: req.user._id },
    {
      $set: updateFields,
      $setOnInsert: {
        user: req.user._id,
        totalHours: 0,
        badges: [],
        contributionHistory: [],
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  return apiSuccess(
    res,
    {
      profile,
      badgeCatalog: VOLUNTEER_BADGE_CATALOG,
    },
    'Volunteer profile saved'
  );
});

// @desc    Get volunteer contribution history, badges & upcoming signups
// @route   GET /api/v1/volunteers/history
// @access  Private
export const getVolunteerHistory = asyncHandler(async (req, res) => {
  const [profile, upcomingSignups] = await Promise.all([
    VolunteerProfile.findOne({ user: req.user._id }).populate(
      'contributionHistory.opportunity',
      'title type date location.city estimatedHours'
    ),
    VolunteerOpportunity.find({
      volunteers: req.user._id,
      status: { $in: ['open', 'filled'] },
      date: { $gte: startOfToday() },
    })
      .sort({ date: 1 })
      .populate('postedBy', 'name role city'),
  ]);

  return apiSuccess(
    res,
    {
      contributionHistory: profile?.contributionHistory || [],
      totalHours: profile?.totalHours || 0,
      badges: profile?.badges || [],
      badgeCatalog: VOLUNTEER_BADGE_CATALOG,
      upcomingSignups,
    },
    'Volunteer history fetched'
  );
});

// @desc    List volunteer opportunities with filters
// @route   GET /api/v1/volunteers/opportunities
// @access  Public / Optional Auth
export const getOpportunities = asyncHandler(async (req, res) => {
  const {
    type,
    city,
    urgency,
    status = 'all',
    search,
    dateFrom,
    dateTo,
    mine,
    joined,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (type && type !== 'all' && VOLUNTEER_ACTIVITY_TYPES.includes(type)) {
    filter.type = type;
  }
  if (city && city !== 'all') {
    filter['location.city'] = new RegExp(`^${city.trim()}$`, 'i');
  }
  if (urgency && urgency !== 'all' && ['low', 'medium', 'high'].includes(urgency)) {
    filter.urgency = urgency;
  }
  if (
    status &&
    status !== 'all' &&
    VOLUNTEER_OPPORTUNITY_STATUSES.includes(status)
  ) {
    filter.status = status;
  }
  if (mine === 'true' && req.user) {
    filter.postedBy = req.user._id;
  }
  if (joined === 'true' && req.user) {
    filter.volunteers = req.user._id;
  }
  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) filter.date.$gte = new Date(dateFrom);
    if (dateTo) filter.date.$lte = new Date(dateTo);
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { 'location.city': regex },
      { 'location.area': regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [opportunities, total, openCount] = await Promise.all([
    VolunteerOpportunity.find(filter)
      .sort({ status: 1, date: 1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('postedBy', 'name role city avatar')
      .populate('volunteers', 'name avatar city role')
      .populate('completedVolunteers', 'name'),
    VolunteerOpportunity.countDocuments(filter),
    // Only shifts that can still be joined (today or later) count as open.
    VolunteerOpportunity.countDocuments({ status: 'open', date: { $gte: startOfToday() } }),
  ]);

  return apiSuccess(
    res,
    {
      opportunities,
      summary: {
        total,
        openCount,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Volunteer opportunities fetched'
  );
});

// @desc    Create a volunteer opportunity
// @route   POST /api/v1/volunteers/opportunities
// @access  Private (shelter, rescuer, vet, admin)
export const createOpportunity = asyncHandler(async (req, res) => {
  const {
    title,
    type,
    description,
    location,
    date,
    estimatedHours = 3,
    requiredVolunteers = 3,
    urgency = 'medium',
  } = req.body;

  const opportunity = await VolunteerOpportunity.create({
    postedBy: req.user._id,
    title,
    type,
    description,
    location: {
      city: location?.city || req.user.city || 'Islamabad',
      area: location?.area || '',
      address: location?.address || '',
    },
    date: new Date(date),
    estimatedHours: Number(estimatedHours) || 3,
    requiredVolunteers: Math.max(1, Number(requiredVolunteers) || 3),
    urgency,
    status: 'open',
  });

  const populated = await VolunteerOpportunity.findById(opportunity._id).populate(
    'postedBy',
    'name role city avatar'
  );

  return apiSuccess(
    res,
    { opportunity: populated },
    'Volunteer opportunity created',
    201
  );
});

// @desc    Update a volunteer opportunity
// @route   PUT /api/v1/volunteers/opportunities/:id
// @access  Private (poster or admin)
export const updateOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid opportunity ID');
  }

  const opportunity = await VolunteerOpportunity.findById(id);
  if (!opportunity) {
    throw new ApiError(404, 'Volunteer opportunity not found');
  }

  const isOwner = opportunity.postedBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this opportunity');
  }

  const fields = [
    'title',
    'type',
    'description',
    'location',
    'date',
    'estimatedHours',
    'requiredVolunteers',
    'urgency',
    'status',
  ];

  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      opportunity[f] = req.body[f];
    }
  });

  if (
    opportunity.status === 'open' &&
    opportunity.volunteers.length >= opportunity.requiredVolunteers
  ) {
    opportunity.status = 'filled';
  } else if (
    opportunity.status === 'filled' &&
    opportunity.volunteers.length < opportunity.requiredVolunteers
  ) {
    opportunity.status = 'open';
  }

  await opportunity.save();

  const populated = await VolunteerOpportunity.findById(opportunity._id)
    .populate('postedBy', 'name role city avatar')
    .populate('volunteers', 'name avatar city role');

  return apiSuccess(res, { opportunity: populated }, 'Opportunity updated');
});

// @desc    Delete a volunteer opportunity
// @route   DELETE /api/v1/volunteers/opportunities/:id
// @access  Private (poster or admin)
export const deleteOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid opportunity ID');
  }

  const opportunity = await VolunteerOpportunity.findById(id);
  if (!opportunity) {
    throw new ApiError(404, 'Volunteer opportunity not found');
  }

  const isOwner = opportunity.postedBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this opportunity');
  }

  await opportunity.deleteOne();
  return apiSuccess(res, null, 'Volunteer opportunity deleted');
});

// @desc    Sign up for a volunteer opportunity (prevent duplicate & overbooking)
// @route   POST /api/v1/volunteers/opportunities/:id/signup
// @access  Private
export const signupOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid opportunity ID');
  }

  const target = await VolunteerOpportunity.findById(id).select('date');
  if (target && target.date && target.date < startOfToday()) {
    throw new ApiError(400, 'This shift has already taken place, so sign-ups are closed.');
  }

  const updated = await VolunteerOpportunity.findOneAndUpdate(
    {
      _id: id,
      status: 'open',
      volunteers: { $ne: req.user._id },
      $expr: { $lt: [{ $size: '$volunteers' }, '$requiredVolunteers'] },
    },
    { $addToSet: { volunteers: req.user._id } },
    { new: true }
  );

  if (!updated) {
    const existing = await VolunteerOpportunity.findById(id);
    if (!existing) {
      throw new ApiError(404, 'Volunteer opportunity not found');
    }
    const alreadySigned = existing.volunteers.some(
      (v) => v.toString() === req.user._id.toString()
    );
    if (alreadySigned) {
      throw new ApiError(
        409,
        'You have already signed up for this volunteer opportunity.'
      );
    }
    if (
      existing.status === 'filled' ||
      existing.volunteers.length >= existing.requiredVolunteers
    ) {
      throw new ApiError(
        409,
        'All volunteer spots for this opportunity are already filled.'
      );
    }
    throw new ApiError(
      400,
      `Cannot sign up because this opportunity is ${existing.status}.`
    );
  }

  if (updated.volunteers.length >= updated.requiredVolunteers) {
    updated.status = 'filled';
    await updated.save();
  }

  // Notify opportunity poster if different user
  if (updated.postedBy.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: updated.postedBy,
      type: 'volunteer',
      title: `New volunteer joined: ${updated.title}`,
      message: `${req.user.name} signed up (${updated.volunteers.length}/${updated.requiredVolunteers} spots filled).`,
      link: '/volunteer',
    });
  }

  const populated = await VolunteerOpportunity.findById(updated._id)
    .populate('postedBy', 'name role city avatar')
    .populate('volunteers', 'name avatar city role')
    .populate('completedVolunteers', 'name');

  return apiSuccess(
    res,
    { opportunity: populated },
    'Successfully signed up to volunteer!'
  );
});

// @desc    Withdraw from a volunteer opportunity
// @route   POST /api/v1/volunteers/opportunities/:id/withdraw
// @access  Private
export const withdrawOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid opportunity ID');
  }

  const existing = await VolunteerOpportunity.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Volunteer opportunity not found');
  }

  const isCompleted = existing.completedVolunteers.some(
    (v) => v.toString() === req.user._id.toString()
  );
  if (isCompleted) {
    throw new ApiError(
      400,
      'This shift has already been marked completed for you.'
    );
  }

  const isJoined = existing.volunteers.some(
    (v) => v.toString() === req.user._id.toString()
  );
  if (!isJoined) {
    throw new ApiError(400, 'You are not currently signed up for this task.');
  }

  const updated = await VolunteerOpportunity.findByIdAndUpdate(
    id,
    { $pull: { volunteers: req.user._id } },
    { new: true }
  );

  if (
    updated.status === 'filled' &&
    updated.volunteers.length < updated.requiredVolunteers
  ) {
    updated.status = 'open';
    await updated.save();
  }

  // Tell the organiser, so they can find someone else in time.
  if (updated.postedBy.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: updated.postedBy,
      type: 'volunteer',
      title: `Volunteer withdrew: ${updated.title}`,
      message: `${req.user.name} can no longer make it (${updated.volunteers.length}/${updated.requiredVolunteers} spots filled).`,
      link: '/volunteer',
    });
  }

  const populated = await VolunteerOpportunity.findById(updated._id)
    .populate('postedBy', 'name role city avatar')
    .populate('volunteers', 'name avatar city role')
    .populate('completedVolunteers', 'name');

  return apiSuccess(
    res,
    { opportunity: populated },
    'Withdrawn from volunteer opportunity'
  );
});

// @desc    Mark volunteer participation completed, log hours & award badges
// @route   PATCH /api/v1/volunteers/opportunities/:id/complete
// @access  Private (poster or admin)
export const completeOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid opportunity ID');
  }

  const opportunity = await VolunteerOpportunity.findById(id);
  if (!opportunity) {
    throw new ApiError(404, 'Volunteer opportunity not found');
  }

  const isOwner = opportunity.postedBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the organizer or admin can mark shifts complete');
  }

  // Hours can only be logged once the shift day has come.
  if (opportunity.date && opportunity.date > endOfToday()) {
    throw new ApiError(
      400,
      'This shift has not happened yet. You can mark attendance on or after the shift date.'
    );
  }

  const requestedIds = Array.isArray(req.body.volunteerIds)
    ? req.body.volunteerIds.map(String)
    : opportunity.volunteers.map((v) => v.toString());

  const rawHours =
    req.body.hours === undefined || req.body.hours === ''
      ? opportunity.estimatedHours || 2
      : Number(req.body.hours);
  if (!Number.isFinite(rawHours) || rawHours < 0.5 || rawHours > MAX_SHIFT_HOURS) {
    throw new ApiError(422, `Hours must be between 0.5 and ${MAX_SHIFT_HOURS}.`, [
      { field: 'hours', message: `Enter between 0.5 and ${MAX_SHIFT_HOURS} hours.` },
    ]);
  }
  const hoursLogged = Math.round(rawHours * 2) / 2;
  const alreadyCompletedSet = new Set(
    opportunity.completedVolunteers.map((v) => v.toString())
  );
  const signedUpSet = new Set(opportunity.volunteers.map((v) => v.toString()));

  const newlyCompleted = requestedIds.filter(
    (vid) => signedUpSet.has(vid) && !alreadyCompletedSet.has(vid)
  );

  const newlyAwardedByVolunteer = [];
  const notifications = [];

  for (const volunteerId of newlyCompleted) {
    alreadyCompletedSet.add(volunteerId);

    let profile = await VolunteerProfile.findOne({ user: volunteerId });
    if (!profile) {
      profile = new VolunteerProfile({ user: volunteerId });
    }

    profile.contributionHistory.push({
      opportunity: opportunity._id,
      title: opportunity.title,
      type: opportunity.type,
      hours: hoursLogged,
      date: new Date(),
    });
    profile.totalHours = (profile.totalHours || 0) + hoursLogged;

    const newBadges = evaluateVolunteerBadges(profile);
    await profile.save();

    if (newBadges.length > 0) {
      newlyAwardedByVolunteer.push({ volunteerId, badges: newBadges });
    }

    notifications.push({
      user: volunteerId,
      type: 'volunteer',
      title:
        newBadges.length > 0
          ? `Shift complete + Badge unlocked: ${newBadges[0]}!`
          : `Volunteer shift completed (+${hoursLogged} hrs)`,
      message: `Thank you for completing "${opportunity.title}".${
        newBadges.length > 0
          ? ` You earned: ${newBadges.join(', ')}.`
          : ''
      }`,
      link: '/volunteer',
    });
  }

  opportunity.completedVolunteers = Array.from(alreadyCompletedSet);

  if (
    req.body.markOpportunityCompleted !== false &&
    opportunity.volunteers.length > 0 &&
    opportunity.volunteers.every((v) =>
      alreadyCompletedSet.has(v.toString())
    )
  ) {
    opportunity.status = 'completed';
  } else if (req.body.markOpportunityCompleted === true) {
    opportunity.status = 'completed';
  }

  await opportunity.save();

  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }

  const populated = await VolunteerOpportunity.findById(opportunity._id)
    .populate('postedBy', 'name role city avatar')
    .populate('volunteers', 'name avatar city role')
    .populate('completedVolunteers', 'name');

  return apiSuccess(
    res,
    {
      opportunity: populated,
      newlyCompletedCount: newlyCompleted.length,
      awardedBadges: newlyAwardedByVolunteer,
    },
    newlyCompleted.length > 0
      ? `Marked ${newlyCompleted.length} volunteer shift(s) completed`
      : 'Opportunity marked completed'
  );
});
