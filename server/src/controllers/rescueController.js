import mongoose from 'mongoose';
import RescueCase, { RESCUE_STATUSES } from '../models/RescueCase.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { resolveUploadedFile } from '../middleware/upload.js';

const ensureValidId = (id, label = 'rescue case identifier') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

const RESPONDER_ROLES = ['rescuer', 'shelter', 'vet', 'admin'];
const idOf = (v) => (v && v._id ? v._id : v)?.toString?.() || '';

// Phone numbers and emails are only shown to people who need them to help:
// responders (rescuer / shelter / vet / admin), the reporter, and the
// assigned rescuer. Everyone else, including visitors who aren't logged in,
// sees the case without private contact details.
const canSeeContacts = (rescue, user) => {
  if (!user) return false;
  const me = user._id.toString();
  return (
    RESPONDER_ROLES.includes(user.role) ||
    idOf(rescue.reporter) === me ||
    idOf(rescue.assignedRescuer) === me
  );
};

const sanitizeForViewer = (doc, user) => {
  const rescue = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (canSeeContacts(rescue, user)) return rescue;
  if (rescue.reporterContact) {
    rescue.reporterContact = { name: rescue.reporterContact.name || '' };
  }
  ['reporter', 'assignedRescuer'].forEach((key) => {
    if (rescue[key] && typeof rescue[key] === 'object') {
      const { phone: _phone, email: _email, ...rest } = rescue[key];
      rescue[key] = rest;
    }
  });
  return rescue;
};

// Who may move a case along the pipeline: admins, shelters and vets (the
// animal is often in their care), the assigned rescuer, or any rescuer when
// nobody has claimed the case yet (they become its rescuer).
const canMoveStatus = (rescue, user) => {
  if (['admin', 'shelter', 'vet'].includes(user.role)) return true;
  if (user.role !== 'rescuer') return false;
  return !rescue.assignedRescuer || idOf(rescue.assignedRescuer) === user._id.toString();
};

const parseMaybeJson = (val, fallback = null) => {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

export const createRescueCase = asyncHandler(async (req, res) => {
  const parsedLocation = parseMaybeJson(req.body.location, {});
  const parsedContact = parseMaybeJson(req.body.reporterContact, {});

  const lat = Number(parsedLocation.lat ?? parsedLocation.coordinates?.[1] ?? req.body.lat);
  const lng = Number(parsedLocation.lng ?? parsedLocation.coordinates?.[0] ?? req.body.lng);
  const address = parsedLocation.address || req.body.address || '';
  const city = parsedLocation.city || req.body.city || '';

  if (!address.trim() || !city.trim()) {
    throw new ApiError(422, 'Location address and city are required.', [
      { field: 'address', message: 'Address and city are required.' },
    ]);
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new ApiError(422, 'Valid map coordinates are required.', [
      { field: 'coordinates', message: 'Please drop a pin on the map or use GPS.' },
    ]);
  }

  if (!req.user && !String(parsedContact.phone || '').trim()) {
    throw new ApiError(422, 'A phone number is required so rescuers can contact you.', [
      { field: 'contactPhone', message: 'Please enter your phone number.' },
    ]);
  }

  let photos = [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    const uploaded = await Promise.all(
      req.files.map((f) => resolveUploadedFile(f, 'pawconnect/rescues'))
    );
    photos = uploaded.map((u) => u.url);
  } else if (Array.isArray(req.body.photos)) {
    photos = req.body.photos.slice(0, 5);
  }

  const rescueCase = await RescueCase.create({
    reporter: req.user?._id,
    animalType: req.body.animalType,
    estimatedAge: req.body.estimatedAge || 'Unknown',
    gender: req.body.gender || 'unknown',
    photos,
    location: {
      type: 'Point',
      coordinates: [lng, lat],
      address: address.trim(),
      city: city.trim(),
    },
    description: req.body.description,
    condition: req.body.condition,
    urgency: req.body.urgency || 'medium',
    dateTime: req.body.dateTime ? new Date(req.body.dateTime) : new Date(),
    reporterContact: {
      name: parsedContact.name || req.user?.name || '',
      phone: parsedContact.phone || req.user?.phone || '',
      email: parsedContact.email || req.user?.email || '',
    },
    status: 'reported',
    statusHistory: [
      {
        status: 'reported',
        note: 'Initial stray/rescue report submitted.',
        updatedBy: req.user?._id,
        updatedByName: req.user?.name || parsedContact.name || 'Guest',
        at: new Date(),
      },
    ],
  });

  // Alert rescuers and shelters in the same city first. Only if nobody is
  // registered there, fall back to responders elsewhere.
  const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const responderBase = {
    role: { $in: ['rescuer', 'shelter'] },
    isActive: true,
    ...(req.user && { _id: { $ne: req.user._id } }),
  };
  let responders = await User.find({
    ...responderBase,
    city: new RegExp(`^${escapeRegex(rescueCase.location.city.trim())}$`, 'i'),
  })
    .select('_id')
    .limit(100);
  if (responders.length === 0) {
    responders = await User.find(responderBase).select('_id').limit(25);
  }

  const severity =
    rescueCase.urgency === 'critical' || rescueCase.urgency === 'high'
      ? 'overdue'
      : 'upcoming';

  if (responders.length > 0) {
    await Notification.insertMany(
      responders.map((r) => ({
        user: r._id,
        type: 'rescue',
        severity,
        title: `New ${rescueCase.urgency.toUpperCase()} Rescue: ${rescueCase.animalType}`,
        message: `${rescueCase.condition.replace(/-/g, ' ')} reported in ${rescueCase.location.city}.`,
        link: `/rescue/${rescueCase._id}`,
        relatedId: rescueCase._id,
      }))
    );
  }

  if (req.user) {
    await Notification.create({
      user: req.user._id,
      type: 'rescue',
      severity: 'info',
      title: 'Rescue Report Submitted',
      message: `Your ${rescueCase.animalType} report in ${rescueCase.location.city} is live for nearby rescuers.`,
      link: `/rescues/${rescueCase._id}`,
      relatedId: rescueCase._id,
    });
  }

  const populated = await RescueCase.findById(rescueCase._id).populate(
    'reporter',
    'name role city'
  );

  return apiSuccess(
    res,
    { rescue: populated },
    'Rescue report submitted! Nearby rescuers have been alerted.',
    201
  );
});

export const getRescueCases = asyncHandler(async (req, res) => {
  const {
    status,
    urgency,
    condition,
    animalType,
    city,
    search,
    lat,
    lng,
    radius = 50,
    assignedToMe,
    reportedByMe,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  if (!req.user || req.user.role !== 'admin') {
    if (req.user) {
      filter.$or = [{ isApproved: true }, { reporter: req.user._id }];
    } else {
      filter.isApproved = true;
    }
  }

  if (status && status !== 'all') {
    if (status === 'open') {
      filter.status = { $ne: 'resolved' };
    } else {
      filter.status = status;
    }
  }
  if (urgency && urgency !== 'all') filter.urgency = urgency;
  if (condition && condition !== 'all') filter.condition = condition;
  if (animalType && animalType !== 'all') {
    filter.animalType = String(animalType).toLowerCase();
  }
  if (city && city !== 'all') {
    filter['location.city'] = new RegExp(`^${String(city).trim()}$`, 'i');
  }
  if (assignedToMe === 'true' && req.user) {
    filter.assignedRescuer = req.user._id;
  }
  if (reportedByMe === 'true' && req.user) {
    filter.reporter = req.user._id;
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim(), 'i');
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { description: rx },
          { 'location.address': rx },
          { 'location.city': rx },
          { animalType: rx },
        ],
      },
    ];
  }

  const parsedLat = lat !== undefined && lat !== '' ? Number(lat) : null;
  const parsedLng = lng !== undefined && lng !== '' ? Number(lng) : null;
  if (
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    req.query.radius !== 'all'
  ) {
    const radKm = Math.max(1, Number(radius) || 50);
    filter.location = {
      $geoWithin: {
        $centerSphere: [[parsedLng, parsedLat], radKm / 6378.1],
      },
    };
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [cases, total] = await Promise.all([
    RescueCase.find(filter)
      .populate('reporter', 'name role')
      .populate('assignedRescuer', 'name role phone')
      .populate('assignedClinic', 'name city area phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    RescueCase.countDocuments(filter),
  ]);

  return apiSuccess(
    res,
    {
      rescues: cases.map((c) => sanitizeForViewer(c, req.user)),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Rescue cases fetched successfully.'
  );
});

export const getRescueCaseById = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const rescueCase = await RescueCase.findById(req.params.id)
    .populate('reporter', 'name role phone email')
    .populate('assignedRescuer', 'name role phone email')
    .populate('assignedClinic', 'name city area address phone')
    .populate('statusHistory.updatedBy', 'name role')
    .populate('updates.author', 'name role');

  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  // Cases waiting for admin approval are only visible to the reporter and admins.
  const viewer = req.user;
  if (
    !rescueCase.isApproved &&
    !(viewer && (viewer.role === 'admin' || idOf(rescueCase.reporter) === viewer._id.toString()))
  ) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  return apiSuccess(
    res,
    { rescue: sanitizeForViewer(rescueCase, viewer) },
    'Rescue case fetched successfully.'
  );
});

export const updateRescueCase = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  const isOwner = rescueCase.reporter?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Only the reporter or an admin can edit this rescue case.');
  }

  const editable = [
    'animalType',
    'estimatedAge',
    'gender',
    'description',
    'condition',
    'urgency',
    'reporterContact',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) {
      rescueCase[field] = req.body[field];
    }
  });

  if (req.body.location && typeof req.body.location === 'object') {
    const loc = req.body.location;
    const currentLoc = rescueCase.location.toObject();
    rescueCase.location = {
      type: 'Point',
      coordinates: Array.isArray(loc.coordinates) ? loc.coordinates : currentLoc.coordinates,
      address: loc.address !== undefined ? String(loc.address).trim() : currentLoc.address,
      city: loc.city !== undefined ? String(loc.city).trim() : currentLoc.city,
    };
  }

  if (isAdmin && req.body.isApproved !== undefined) {
    rescueCase.isApproved = Boolean(req.body.isApproved);
  }

  await rescueCase.save();

  return apiSuccess(
    res,
    { rescue: rescueCase },
    'Rescue case updated successfully.'
  );
});

export const updateRescueStatus = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const { status: nextStatus, note, assignedClinic } = req.body;

  if (!RESCUE_STATUSES.includes(nextStatus)) {
    throw new ApiError(422, 'Invalid rescue status provided.', [
      { field: 'status', message: 'Choose a valid pipeline status.' },
    ]);
  }

  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  const currentIdx = RESCUE_STATUSES.indexOf(rescueCase.status);
  const nextIdx = RESCUE_STATUSES.indexOf(nextStatus);

  if (nextIdx <= currentIdx) {
    throw new ApiError(
      400,
      `Invalid status transition: cannot move from "${rescueCase.status}" to "${nextStatus}". Only forward progression is permitted.`
    );
  }

  if (!canMoveStatus(rescueCase, req.user)) {
    throw new ApiError(
      403,
      'Another rescuer is handling this case. Only they, a shelter, a vet or an admin can change its status.'
    );
  }

  let photoUrl = '';
  if (req.file) {
    const uploaded = await resolveUploadedFile(req.file, 'pawconnect/rescues');
    photoUrl = uploaded.url;
    if (rescueCase.photos.length < 5) {
      rescueCase.photos.push(photoUrl);
    }
  }

  rescueCase.status = nextStatus;
  if (!rescueCase.assignedRescuer && ['rescuer', 'shelter'].includes(req.user.role)) {
    rescueCase.assignedRescuer = req.user._id;
  }
  if (assignedClinic && mongoose.Types.ObjectId.isValid(assignedClinic)) {
    rescueCase.assignedClinic = assignedClinic;
  }

  const statusNote =
    (note && String(note).trim()) ||
    `Status updated to ${nextStatus.replace(/-/g, ' ')}.`;

  rescueCase.statusHistory.push({
    status: nextStatus,
    note: statusNote,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    at: new Date(),
    photo: photoUrl,
  });

  rescueCase.updates.unshift({
    text: `[Status → ${nextStatus.replace(/-/g, ' ')}] ${statusNote}`,
    photo: photoUrl,
    author: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    createdAt: new Date(),
  });

  await rescueCase.save();

  // Notify reporter
  if (rescueCase.reporter && rescueCase.reporter.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: rescueCase.reporter,
      type: 'rescue',
      severity: nextStatus === 'resolved' ? 'done' : 'upcoming',
      title: `Rescue Update: ${rescueCase.animalType}`,
      message: `Case moved to "${nextStatus.replace(/-/g, ' ')}" by ${req.user.name}.`,
      link: `/rescue/${rescueCase._id}`,
      relatedId: rescueCase._id,
    });
  }

  const populated = await RescueCase.findById(rescueCase._id)
    .populate('reporter', 'name role phone email')
    .populate('assignedRescuer', 'name role phone email')
    .populate('assignedClinic', 'name city area address phone');

  return apiSuccess(
    res,
    { rescue: populated },
    `Rescue status updated to ${nextStatus.replace(/-/g, ' ')}.`
  );
});

export const assignRescuer = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  if (rescueCase.status === 'resolved') {
    throw new ApiError(400, 'This rescue case is already resolved.');
  }

  const me = req.user._id.toString();
  if (idOf(rescueCase.assignedRescuer) === me) {
    throw new ApiError(409, 'You have already claimed this case.');
  }
  if (rescueCase.assignedRescuer && req.user.role !== 'admin') {
    throw new ApiError(409, 'Another rescuer has already claimed this case.');
  }
  if (!rescueCase.assignedRescuer) {
    // Only one person can win if two rescuers press "Claim" at the same moment.
    const claimed = await RescueCase.updateOne(
      { _id: rescueCase._id, assignedRescuer: null },
      { $set: { assignedRescuer: req.user._id } }
    );
    if (claimed.modifiedCount === 0) {
      throw new ApiError(409, 'Another rescuer has just claimed this case.');
    }
  }

  rescueCase.assignedRescuer = req.user._id;
  if (rescueCase.status === 'reported') {
    rescueCase.status = 'rescuer-assigned';
    rescueCase.statusHistory.push({
      status: 'rescuer-assigned',
      note: `${req.user.name} claimed this rescue case.`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      at: new Date(),
    });
    rescueCase.updates.unshift({
      text: `${req.user.name} (${req.user.role}) has been assigned and is responding.`,
      author: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      createdAt: new Date(),
    });
  }

  await rescueCase.save();

  if (rescueCase.reporter && rescueCase.reporter.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: rescueCase.reporter,
      type: 'rescue',
      severity: 'upcoming',
      title: 'Rescuer Assigned to Your Report!',
      message: `${req.user.name} has claimed your ${rescueCase.animalType} rescue report.`,
      link: `/rescue/${rescueCase._id}`,
      relatedId: rescueCase._id,
    });
  }

  const populated = await RescueCase.findById(rescueCase._id)
    .populate('reporter', 'name role phone email')
    .populate('assignedRescuer', 'name role phone email')
    .populate('assignedClinic', 'name city area address phone');

  return apiSuccess(
    res,
    { rescue: populated },
    'You are now assigned to this rescue case.'
  );
});

export const addRescueUpdate = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const { text } = req.body;
  if (!text || !String(text).trim()) {
    throw new ApiError(422, 'Update message is required.', [
      { field: 'text', message: 'Please write an update note.' },
    ]);
  }

  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  const isAuthorisedForUpdate =
    req.user.role === 'admin' ||
    ['rescuer', 'shelter', 'vet'].includes(req.user.role) ||
    rescueCase.reporter?.toString() === req.user._id.toString() ||
    rescueCase.assignedRescuer?.toString() === req.user._id.toString();

  if (!isAuthorisedForUpdate) {
    throw new ApiError(403, 'You do not have permission to post updates on this rescue case.');
  }

  let photoUrl = '';
  if (req.file) {
    const uploaded = await resolveUploadedFile(req.file, 'pawconnect/rescues');
    photoUrl = uploaded.url;
  }

  rescueCase.updates.unshift({
    text: String(text).trim(),
    photo: photoUrl,
    author: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    createdAt: new Date(),
  });

  await rescueCase.save();

  if (rescueCase.reporter && rescueCase.reporter.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: rescueCase.reporter,
      type: 'rescue',
      severity: 'info',
      title: `New Rescue Timeline Note`,
      message: `${req.user.name} posted an update on your ${rescueCase.animalType} case.`,
      link: `/rescue/${rescueCase._id}`,
      relatedId: rescueCase._id,
    });
  }

  const populated = await RescueCase.findById(rescueCase._id)
    .populate('reporter', 'name role phone email')
    .populate('assignedRescuer', 'name role phone email')
    .populate('assignedClinic', 'name city area address phone');

  return apiSuccess(
    res,
    { rescue: populated },
    'Case update posted to timeline.',
    201
  );
});

// @desc    Hand a claimed case back so another rescuer can take it
// @route   PATCH /api/v1/rescues/:id/release
// @access  Private (the assigned rescuer, or an admin)
export const releaseRescueCase = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }
  if (rescueCase.status === 'resolved') {
    throw new ApiError(400, 'This rescue case is already resolved.');
  }
  const isAssigned = idOf(rescueCase.assignedRescuer) === req.user._id.toString();
  if (!isAssigned && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the rescuer handling this case can release it.');
  }

  const reason = String(req.body.reason || '').trim().slice(0, 300);
  const note = `${req.user.name} released this case${reason ? `: ${reason}` : '.'} It is open for another rescuer.`;

  rescueCase.assignedRescuer = undefined;
  // A case nobody has reached yet goes back to "reported"; later steps keep
  // their status (the animal may already be at a clinic).
  if (rescueCase.status === 'rescuer-assigned') {
    rescueCase.status = 'reported';
  }
  rescueCase.statusHistory.push({
    status: rescueCase.status,
    note,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    at: new Date(),
  });
  rescueCase.updates.unshift({
    text: note,
    author: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    createdAt: new Date(),
  });
  await rescueCase.save();

  if (rescueCase.reporter && rescueCase.reporter.toString() !== req.user._id.toString()) {
    await Notification.create({
      user: rescueCase.reporter,
      type: 'rescue',
      severity: 'info',
      title: `Your ${rescueCase.animalType} report needs a new rescuer`,
      message: note,
      link: `/rescue/${rescueCase._id}`,
      relatedId: rescueCase._id,
    });
  }

  const populated = await RescueCase.findById(rescueCase._id)
    .populate('reporter', 'name role phone email')
    .populate('assignedRescuer', 'name role phone email')
    .populate('assignedClinic', 'name city area address phone');

  return apiSuccess(res, { rescue: populated }, 'Case released for another rescuer.');
});

export const deleteRescueCase = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const rescueCase = await RescueCase.findById(req.params.id);
  if (!rescueCase) {
    throw new ApiError(404, 'Rescue case not found.');
  }

  const isOwner = rescueCase.reporter?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this rescue case.');
  }
  if (!isAdmin && rescueCase.assignedRescuer) {
    throw new ApiError(
      409,
      'A rescuer is already working on this case, so it can no longer be deleted. Post an update instead, or ask an admin.'
    );
  }

  await RescueCase.deleteOne({ _id: rescueCase._id });
  return apiSuccess(res, { id: rescueCase._id }, 'Rescue case removed.');
});

