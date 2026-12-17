import mongoose from 'mongoose';
import AdoptablePet from '../models/AdoptablePet.js';
import AdoptionRequest from '../models/AdoptionRequest.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { resolveUploadedFile } from '../middleware/upload.js';
import computeAdoptionCompatibility from '../utils/compatibility.js';

const ensureValidId = (id, label = 'identifier') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

const parseMaybeJson = (val, fallback = []) => {
  if (val === undefined || val === null) return fallback;
  if (Array.isArray(val) || typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    if (typeof val === 'string') {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return fallback;
  }
};

const attachCompatibility = (petDoc, user) => {
  const obj =
    typeof petDoc.toObject === 'function' ? petDoc.toObject() : { ...petDoc };
  const ownerId = String(obj.postedBy?._id || obj.postedBy || '');
  const isOwnListing = user && ownerId === String(user._id);
  if (user?.adoptionPreferencesSaved && !isOwnListing) {
    const compat = computeAdoptionCompatibility(obj, user.adoptionPreferences);
    obj.compatibilityScore = compat.score;
    obj.compatibilityReasons = compat.reasons;
    obj.compatibilityMet = compat.met;
    obj.compatibilityUnmet = compat.unmet;
  }
  return obj;
};

export const getAdoptablePets = asyncHandler(async (req, res) => {
  const {
    species,
    age,
    gender,
    energyLevel,
    goodWithChildren,
    goodWithPets,
    maxFee,
    listingType,
    city,
    status = 'available',
    postedByMe,
    search,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (!req.user || req.user.role !== 'admin') {
    if (req.user) {
      filter.$or = [{ isApproved: true }, { postedBy: req.user._id }];
    } else {
      filter.isApproved = true;
    }
  }

  if (status && status !== 'all') filter.status = status;
  if (species && species !== 'all') filter.species = String(species).toLowerCase();
  if (gender && gender !== 'all') filter.gender = gender;
  if (energyLevel && energyLevel !== 'all') filter.energyLevel = energyLevel;
  if (goodWithChildren === 'true') filter.goodWithChildren = true;
  if (goodWithPets === 'true') filter.goodWithPets = true;
  if (maxFee !== undefined && maxFee !== '') {
    filter.adoptionFee = { $lte: Number(maxFee) };
  }
  if (listingType && listingType !== 'all') {
    // Exact choices from the Adoption page: each shows only that kind of listing.
    if (listingType === 'adoption-only') {
      filter.listingType = 'adoption';
    } else if (listingType === 'foster-only') {
      filter.listingType = 'foster';
    } else if (listingType === 'both') {
      filter.listingType = 'both';
    // Older values: "can be adopted" / "can be fostered" (includes "both").
    } else if (listingType === 'adoption') {
      filter.listingType = { $in: ['adoption', 'both'] };
    } else if (listingType === 'foster') {
      filter.listingType = { $in: ['foster', 'both'] };
    }
  }
  if (city && city !== 'all') {
    filter.city = new RegExp(`^${String(city).trim()}$`, 'i');
  }
  if (postedByMe === 'true' && req.user) {
    filter.postedBy = req.user._id;
  }
  if (age && String(age).trim()) {
    filter.age = new RegExp(String(age).trim(), 'i');
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim(), 'i');
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { name: rx },
          { breed: rx },
          { rescueStory: rx },
          { personalityTraits: rx },
        ],
      },
    ];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  // FR-ADO-08: sort by compatibility score across all matching listings
  if (sort === 'score' && req.user?.adoptionPreferencesSaved) {
    const all = await AdoptablePet.find(filter)
      .populate('postedBy', 'name role city phone')
      .sort({ createdAt: -1 });
    const scored = all
      .map((p) => attachCompatibility(p, req.user))
      .sort((a, b) => (b.compatibilityScore ?? -1) - (a.compatibilityScore ?? -1));
    return apiSuccess(
      res,
      {
        pets: scored.slice(skip, skip + limitNum),
        pagination: {
          total: scored.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(scored.length / limitNum)),
        },
      },
      'Adoptable pets sorted by compatibility.'
    );
  }

  const [pets, total] = await Promise.all([
    AdoptablePet.find(filter)
      .populate('postedBy', 'name role city phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    AdoptablePet.countDocuments(filter),
  ]);

  return apiSuccess(
    res,
    {
      pets: pets.map((p) => attachCompatibility(p, req.user)),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Adoptable pets fetched successfully.'
  );
});

export const getRecommendedPets = asyncHandler(async (req, res) => {
  const prefs = req.user.adoptionPreferences || {};
  const pets = await AdoptablePet.find({
    status: 'available',
    isApproved: true,
    postedBy: { $ne: req.user._id },
  })
    .populate('postedBy', 'name role city phone')
    .sort({ createdAt: -1 });

  // FR-ADO-09: no saved preferences -> no scores, frontend shows a prompt
  if (!req.user.adoptionPreferencesSaved) {
    return apiSuccess(
      res,
      { pets: pets.map((p) => p.toObject()), preferences: null, preferencesSaved: false },
      'Complete your adoption preferences to see compatibility scores.'
    );
  }

  const scored = pets
    .map((p) => {
      const obj = p.toObject();
      const compat = computeAdoptionCompatibility(obj, prefs);
      return {
        ...obj,
        compatibilityScore: compat.score,
        compatibilityReasons: compat.reasons,
        compatibilityMet: compat.met,
        compatibilityUnmet: compat.unmet,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

  return apiSuccess(
    res,
    { pets: scored, preferences: prefs, preferencesSaved: true },
    'Recommended matches computed successfully.'
  );
});

export const savePreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  user.adoptionPreferences = {
    preferredSpecies: req.body.preferredSpecies ?? user.adoptionPreferences?.preferredSpecies ?? 'any',
    livingType: req.body.livingType ?? user.adoptionPreferences?.livingType ?? 'house',
    familyMembers: Number(req.body.familyMembers ?? user.adoptionPreferences?.familyMembers ?? 2),
    hasChildren: req.body.hasChildren ?? user.adoptionPreferences?.hasChildren ?? false,
    otherPets: req.body.otherPets ?? user.adoptionPreferences?.otherPets ?? 'none',
    experienceLevel: req.body.experienceLevel ?? user.adoptionPreferences?.experienceLevel ?? 'some-experience',
    hoursAvailablePerDay: Number(req.body.hoursAvailablePerDay ?? user.adoptionPreferences?.hoursAvailablePerDay ?? 3),
    monthlyBudget: Number(req.body.monthlyBudget ?? user.adoptionPreferences?.monthlyBudget ?? 8000),
    preferredSize: req.body.preferredSize ?? user.adoptionPreferences?.preferredSize ?? 'any',
    preferredTemperament: req.body.preferredTemperament ?? user.adoptionPreferences?.preferredTemperament ?? 'gentle',
  };
  user.adoptionPreferencesSaved = true;

  await user.save();

  return apiSuccess(
    res,
    {
      preferences: user.adoptionPreferences,
      user: user.toJSON(),
    },
    'Adoption preferences saved to your profile!'
  );
});

export const getAdoptablePetById = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'pet identifier');
  const pet = await AdoptablePet.findById(req.params.id).populate(
    'postedBy',
    'name role city phone email'
  );
  if (!pet) throw new ApiError(404, 'Adoptable pet listing not found.');

  return apiSuccess(
    res,
    { pet: attachCompatibility(pet, req.user) },
    'Adoptable pet fetched successfully.'
  );
});

export const createAdoptablePet = asyncHandler(async (req, res) => {
  let photos = [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    const uploaded = await Promise.all(
      req.files.map((f) => resolveUploadedFile(f, 'pawconnect/adoptions'))
    );
    photos = uploaded.map((u) => u.url);
  } else if (Array.isArray(req.body.photos)) {
    photos = req.body.photos.slice(0, 5);
  }

  const traits = parseMaybeJson(req.body.personalityTraits, []);

  const pet = await AdoptablePet.create({
    postedBy: req.user._id,
    name: req.body.name,
    species: req.body.species,
    breed: req.body.breed || 'Mixed Breed',
    age: req.body.age,
    size: req.body.size || 'medium',
    gender: req.body.gender || 'unknown',
    city: req.body.city || req.user.city || 'Islamabad',
    photos,
    vaccinationStatus: req.body.vaccinationStatus || 'up_to_date',
    healthStatus: req.body.healthStatus || 'Healthy & vet-checked',
    personalityTraits: Array.isArray(traits) ? traits : [],
    energyLevel: req.body.energyLevel || 'medium',
    goodWithChildren:
      req.body.goodWithChildren === true || req.body.goodWithChildren === 'true',
    goodWithPets:
      req.body.goodWithPets === true || req.body.goodWithPets === 'true',
    specialNeeds: req.body.specialNeeds || '',
    adoptionFee: Number(req.body.adoptionFee) || 0,
    estimatedMonthlyCost: Number(req.body.estimatedMonthlyCost) || 4000,
    dailyCareHoursNeeded: Number(req.body.dailyCareHoursNeeded) || 2,
    rescueStory: req.body.rescueStory || '',
    listingType: req.body.listingType || 'both',
    status: 'available',
  });

  const populated = await AdoptablePet.findById(pet._id).populate(
    'postedBy',
    'name role city phone'
  );

  return apiSuccess(
    res,
    { pet: populated },
    `${pet.name} listed for ${pet.listingType}!`,
    201
  );
});

export const updateAdoptablePet = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'pet identifier');
  const pet = await AdoptablePet.findById(req.params.id);
  if (!pet) throw new ApiError(404, 'Listing not found.');

  if (
    pet.postedBy.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to edit this listing.');
  }

  const editable = [
    'name',
    'species',
    'breed',
    'age',
    'size',
    'gender',
    'city',
    'vaccinationStatus',
    'healthStatus',
    'personalityTraits',
    'energyLevel',
    'goodWithChildren',
    'goodWithPets',
    'specialNeeds',
    'adoptionFee',
    'estimatedMonthlyCost',
    'dailyCareHoursNeeded',
    'rescueStory',
    'listingType',
    'status',
  ];
  editable.forEach((f) => {
    if (req.body[f] !== undefined) pet[f] = req.body[f];
  });

  if (req.user.role === 'admin' && req.body.isApproved !== undefined) {
    pet.isApproved = Boolean(req.body.isApproved);
  }

  await pet.save();
  return apiSuccess(res, { pet }, 'Listing updated successfully.');
});

export const deleteAdoptablePet = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'pet identifier');
  const pet = await AdoptablePet.findById(req.params.id);
  if (!pet) throw new ApiError(404, 'Listing not found.');

  if (
    pet.postedBy.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to delete this listing.');
  }

  await AdoptablePet.deleteOne({ _id: pet._id });
  return apiSuccess(res, { id: pet._id }, 'Listing removed.');
});

export const CLOSE_LISTING_STATUSES = ['adopted', 'fostered', 'withdrawn'];

export const closeAdoptablePet = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'pet identifier');
  const { status } = req.body;

  const pet = await AdoptablePet.findById(req.params.id);
  if (!pet) throw new ApiError(404, 'Listing not found.');

  if (
    pet.postedBy.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Only the listing owner can close this listing.');
  }

  if (!['available', 'pending'].includes(pet.status)) {
    throw new ApiError(409, `This listing is already closed as ${pet.status}.`);
  }

  pet.status = status;
  await pet.save();

  await AdoptionRequest.updateMany(
    { pet: pet._id, status: 'pending' },
    { status: 'rejected', reviewerNote: `Listing closed as ${status}.` }
  );

  return apiSuccess(res, { pet }, `Listing closed as ${status}.`);
});

export const submitAdoptionRequest = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'pet identifier');
  const { type = 'adopt', message = '' } = req.body;

  const pet = await AdoptablePet.findById(req.params.id);
  if (!pet) throw new ApiError(404, 'Adoptable pet listing not found.');

  if (pet.postedBy.toString() === req.user._id.toString()) {
    throw new ApiError(
      400,
      'You cannot submit an adoption or foster request for your own listing.'
    );
  }

  if (pet.status !== 'available') {
    throw new ApiError(
      409,
      pet.status === 'withdrawn'
        ? `Sorry, the listing for ${pet.name} has been withdrawn.`
        : `Sorry, ${pet.name} has already been ${pet.status}.`
    );
  }

  const existing = await AdoptionRequest.findOne({
    pet: pet._id,
    applicant: req.user._id,
    status: { $in: ['pending', 'approved'] },
  });
  if (existing) {
    throw new ApiError(
      409,
      `You already have a ${existing.status} request for ${pet.name}.`
    );
  }

  const prefsSnapshot = req.body.preferences || req.user.adoptionPreferences || {};
  const compat = computeAdoptionCompatibility(pet, prefsSnapshot);

  const requestDoc = await AdoptionRequest.create({
    pet: pet._id,
    applicant: req.user._id,
    type,
    message,
    preferences: prefsSnapshot,
    compatibilityScore: compat.score,
    compatibilityReasons: compat.reasons,
    status: 'pending',
  });

  await Notification.create({
    user: pet.postedBy,
    type: 'adoption',
    severity: 'upcoming',
    title: `New ${type === 'foster' ? 'Foster' : 'Adoption'} Request: ${pet.name}`,
    message: `${req.user.name} (${compat.score}% match) applied to ${type} ${pet.name}.`,
    link: '/dashboard',
    relatedId: requestDoc._id,
  });

  const populated = await AdoptionRequest.findById(requestDoc._id)
    .populate('pet', 'name species breed photos status')
    .populate('applicant', 'name email phone city');

  return apiSuccess(
    res,
    { request: populated },
    `Your ${type} request for ${pet.name} has been submitted!`,
    201
  );
});

export const getMyAdoptionRequests = asyncHandler(async (req, res) => {
  const requests = await AdoptionRequest.find({ applicant: req.user._id })
    .populate({
      path: 'pet',
      select: 'name species breed age photos city status listingType postedBy',
      populate: { path: 'postedBy', select: 'name phone email' },
    })
    .sort({ createdAt: -1 });

  return apiSuccess(
    res,
    { requests },
    'Your adoption requests fetched successfully.'
  );
});

export const getReceivedAdoptionRequests = asyncHandler(async (req, res) => {
  let petFilter = {};
  if (req.user.role !== 'admin') {
    const myPets = await AdoptablePet.find({ postedBy: req.user._id }).select(
      '_id'
    );
    petFilter = { pet: { $in: myPets.map((p) => p._id) } };
  }

  const requests = await AdoptionRequest.find(petFilter)
    .populate('pet', 'name species breed photos status listingType')
    .populate('applicant', 'name email phone city area')
    .sort({ createdAt: -1 });

  return apiSuccess(
    res,
    { requests },
    'Received adoption requests fetched successfully.'
  );
});

export const updateAdoptionRequestStatus = asyncHandler(async (req, res) => {
  ensureValidId(req.params.requestId, 'request identifier');
  const { status, reviewerNote = '' } = req.body;

  const requestDoc = await AdoptionRequest.findById(req.params.requestId).populate(
    'pet'
  );
  if (!requestDoc) throw new ApiError(404, 'Adoption request not found.');

  const isApplicant =
    requestDoc.applicant.toString() === req.user._id.toString();
  const isPoster =
    requestDoc.pet?.postedBy?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (status === 'withdrawn') {
    if (!isApplicant && !isAdmin) {
      throw new ApiError(403, 'Only the applicant can withdraw this request.');
    }
  } else {
    if (!isPoster && !isAdmin) {
      throw new ApiError(
        403,
        'Only the shelter or rescuer who posted this pet can review requests.'
      );
    }
  }

  requestDoc.status = status;
  if (reviewerNote) requestDoc.reviewerNote = reviewerNote;
  await requestDoc.save();

  if (status === 'approved' && requestDoc.pet) {
    requestDoc.pet.status =
      requestDoc.type === 'foster' ? 'fostered' : 'adopted';
    await requestDoc.pet.save();
  }

  if (isPoster || isAdmin) {
    await Notification.create({
      user: requestDoc.applicant,
      type: 'adoption',
      severity: status === 'approved' ? 'done' : 'overdue',
      title: `Adoption Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your ${requestDoc.type} request for ${requestDoc.pet?.name || 'pet'} was ${status}.`,
      link: '/dashboard',
      relatedId: requestDoc._id,
    });
  }

  const populated = await AdoptionRequest.findById(requestDoc._id)
    .populate('pet', 'name species breed photos status')
    .populate('applicant', 'name email phone city');

  return apiSuccess(
    res,
    { request: populated },
    `Request marked as ${status}.`
  );
});

