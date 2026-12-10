import mongoose from 'mongoose';
import LostFoundPost, { LOST_FOUND_STATUSES } from '../models/LostFoundPost.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { resolveUploadedFile } from '../middleware/upload.js';
import computeLostFoundMatch from '../utils/matcher.js';

const ensureValidId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid post identifier.');
  }
};

const parseMaybeJson = (val, fallback = {}) => {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const sanitizePostContact = (postDoc, currentUser) => {
  const obj =
    typeof postDoc.toObject === 'function' ? postDoc.toObject() : { ...postDoc };
  if (!currentUser) {
    obj.contact = {
      name: obj.contact?.name || 'Member',
      phone: '',
      email: '',
      masked: true,
    };
  }
  return obj;
};

const findAndNotifyHighMatches = async (sourcePost) => {
  const oppositeType = sourcePost.type === 'lost' ? 'found' : 'lost';
  const candidates = await LostFoundPost.find({
    type: oppositeType,
    species: sourcePost.species,
    status: { $in: ['active', 'matched'] },
    _id: { $ne: sourcePost._id },
  }).populate('user', 'name');

  const matches = [];

  for (const candidate of candidates) {
    const { score, reasons } = computeLostFoundMatch(sourcePost, candidate);
    if (score >= 25) {
      matches.push({
        score,
        reasons,
        post: candidate,
      });
    }

    if (
      score > 60 &&
      candidate.user?._id?.toString() !== sourcePost.user.toString()
    ) {
      const existingNotif = await Notification.findOne({
        user: candidate.user._id,
        relatedId: sourcePost._id,
        type: 'lost_found',
      });
      if (!existingNotif) {
        await Notification.create({
          user: candidate.user._id,
          type: 'lost_found',
          severity: 'upcoming',
          title: `Possible ${score}% Pet Match Found!`,
          message: `A ${sourcePost.type} ${sourcePost.species} in ${sourcePost.lastSeenOrFoundLocation?.city} matched your ${candidate.type} post.`,
          link: `/lost-found/${candidate._id}`,
          relatedId: sourcePost._id,
        });
      }

      const existingSelfNotif = await Notification.findOne({
        user: sourcePost.user,
        relatedId: candidate._id,
        type: 'lost_found',
      });
      if (!existingSelfNotif) {
        await Notification.create({
          user: sourcePost.user,
          type: 'lost_found',
          severity: 'upcoming',
          title: `Possible ${score}% Pet Match Found!`,
          message: `A ${candidate.type} ${candidate.species} in ${candidate.lastSeenOrFoundLocation?.city} matched your post.`,
          link: `/lost-found/${sourcePost._id}`,
          relatedId: candidate._id,
        });
      }
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, 10);
};

export const createLostFoundPost = asyncHandler(async (req, res) => {
  const parsedLoc = parseMaybeJson(req.body.lastSeenOrFoundLocation, {});
  const parsedContact = parseMaybeJson(req.body.contact, {});

  const address = parsedLoc.address || req.body.address || '';
  const city = parsedLoc.city || req.body.city || '';
  const area = parsedLoc.area || req.body.area || '';
  const lat = Number(parsedLoc.lat ?? parsedLoc.coordinates?.[1] ?? req.body.lat ?? 33.6844);
  const lng = Number(parsedLoc.lng ?? parsedLoc.coordinates?.[0] ?? req.body.lng ?? 73.0479);

  if (!address.trim() || !city.trim()) {
    throw new ApiError(422, 'Location address and city are required.', [
      { field: 'address', message: 'Address and city are required.' },
    ]);
  }

  let photos = [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    const uploaded = await Promise.all(
      req.files.map((f) => resolveUploadedFile(f, 'pawconnect/lostfound'))
    );
    photos = uploaded.map((u) => u.url);
  } else if (Array.isArray(req.body.photos)) {
    photos = req.body.photos.slice(0, 5);
  }

  const post = await LostFoundPost.create({
    type: req.body.type,
    user: req.user._id,
    photos,
    petName: req.body.type === 'lost' ? req.body.petName || '' : '',
    species: req.body.species,
    breed: req.body.breed || '',
    color: req.body.color,
    size: req.body.size || 'medium',
    gender: req.body.gender || 'unknown',
    lastSeenOrFoundLocation: {
      address: address.trim(),
      city: city.trim(),
      area: area.trim(),
      type: 'Point',
      coordinates: [
        Number.isFinite(lng) ? lng : 73.0479,
        Number.isFinite(lat) ? lat : 33.6844,
      ],
    },
    dateTime: req.body.dateTime ? new Date(req.body.dateTime) : new Date(),
    collarTagInfo: req.body.collarTagInfo || '',
    microchipInfo: req.body.microchipInfo || '',
    specialMarks: req.body.specialMarks || '',
    condition: req.body.condition || '',
    description: req.body.description || '',
    contact: {
      name: parsedContact.name || req.user.name || '',
      phone: parsedContact.phone || req.user.phone || '',
      email: parsedContact.email || req.user.email || '',
    },
    status: 'active',
  });

  const topMatches = await findAndNotifyHighMatches(post);

  return apiSuccess(
    res,
    {
      post,
      matchesFound: topMatches.filter((m) => m.score > 60).length,
    },
    `${post.type === 'lost' ? 'Lost' : 'Found'} pet post published!`,
    201
  );
});

export const getLostFoundPosts = asyncHandler(async (req, res) => {
  const {
    type,
    species,
    color,
    size,
    city,
    status,
    dateFrom,
    dateTo,
    mine,
    search,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (req.user?.role !== 'admin' && mine !== 'true') {
    filter.isApproved = { $ne: false };
  }
  if (type && type !== 'all') filter.type = type;
  if (species && species !== 'all') filter.species = String(species).toLowerCase();
  if (color && String(color).trim()) {
    filter.color = new RegExp(String(color).trim(), 'i');
  }
  if (size && size !== 'all') filter.size = size;
  if (city && city !== 'all') {
    filter['lastSeenOrFoundLocation.city'] = new RegExp(
      `^${String(city).trim()}$`,
      'i'
    );
  }
  if (status && status !== 'all') filter.status = status;
  if (mine === 'true' && req.user) filter.user = req.user._id;

  if (dateFrom || dateTo) {
    filter.dateTime = {};
    if (dateFrom) filter.dateTime.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.dateTime.$lte = end;
    }
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim(), 'i');
    filter.$or = [
      { petName: rx },
      { breed: rx },
      { color: rx },
      { specialMarks: rx },
      { description: rx },
      { 'lastSeenOrFoundLocation.address': rx },
      { 'lastSeenOrFoundLocation.area': rx },
    ];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [posts, total] = await Promise.all([
    LostFoundPost.find(filter)
      .populate('user', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    LostFoundPost.countDocuments(filter),
  ]);

  return apiSuccess(
    res,
    {
      posts: posts.map((p) => sanitizePostContact(p, req.user)),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Lost & Found posts fetched successfully.'
  );
});

export const getLostFoundPostById = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const post = await LostFoundPost.findById(req.params.id).populate(
    'user',
    'name role city'
  );
  if (!post) throw new ApiError(404, 'Lost & Found post not found.');

  return apiSuccess(
    res,
    { post: sanitizePostContact(post, req.user) },
    'Post fetched successfully.'
  );
});

export const getLostFoundMatches = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const post = await LostFoundPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Lost & Found post not found.');

  const matches = await findAndNotifyHighMatches(post);

  return apiSuccess(
    res,
    {
      matches: matches.map((m) => ({
        score: m.score,
        reasons: m.reasons,
        post: sanitizePostContact(m.post, req.user),
      })),
    },
    'Possible matches computed successfully.'
  );
});

export const updateLostFoundPost = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const post = await LostFoundPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  if (
    post.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to edit this post.');
  }

  const fields = [
    'petName',
    'species',
    'breed',
    'color',
    'size',
    'gender',
    'collarTagInfo',
    'microchipInfo',
    'specialMarks',
    'condition',
    'description',
    'status',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) post[f] = req.body[f];
  });

  if (req.body.lastSeenOrFoundLocation && typeof req.body.lastSeenOrFoundLocation === 'object') {
    const loc = req.body.lastSeenOrFoundLocation;
    const currentLoc = post.lastSeenOrFoundLocation.toObject();
    post.lastSeenOrFoundLocation = {
      type: 'Point',
      coordinates: Array.isArray(loc.coordinates) ? loc.coordinates : currentLoc.coordinates,
      address: loc.address !== undefined ? String(loc.address).trim() : currentLoc.address,
      city: loc.city !== undefined ? String(loc.city).trim() : currentLoc.city,
      area: loc.area !== undefined ? String(loc.area).trim() : currentLoc.area,
    };
  }
  if (req.body.contact && typeof req.body.contact === 'object') {
    post.contact = {
      name: req.body.contact.name !== undefined ? String(req.body.contact.name).trim() : post.contact.name,
      phone: req.body.contact.phone !== undefined ? String(req.body.contact.phone).trim() : post.contact.phone,
      email: req.body.contact.email !== undefined ? String(req.body.contact.email).trim() : post.contact.email,
    };
  }

  await post.save();
  return apiSuccess(res, { post }, 'Post updated successfully.');
});

export const updateLostFoundStatus = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const { status } = req.body;
  if (!LOST_FOUND_STATUSES.includes(status)) {
    throw new ApiError(422, 'Invalid post status.');
  }

  const post = await LostFoundPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  if (
    post.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to update this post.');
  }

  post.status = status;
  await post.save();
  return apiSuccess(res, { post }, `Post marked as ${status}.`);
});

export const deleteLostFoundPost = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const post = await LostFoundPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  if (
    post.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to delete this post.');
  }

  await LostFoundPost.deleteOne({ _id: post._id });
  return apiSuccess(res, { id: post._id }, 'Post deleted.');
});

