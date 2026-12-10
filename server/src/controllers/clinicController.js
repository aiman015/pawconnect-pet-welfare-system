import mongoose from 'mongoose';
import Clinic from '../models/Clinic.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

const DAYS_BY_INDEX = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toMinutes = (hhmm = '00:00') => {
  const [h, m] = String(hhmm).split(':').map((n) => Number.parseInt(n, 10));
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};

export const computeIsOpenNow = (clinic) => {
  if (clinic.isEmergency) return true;
  if (!Array.isArray(clinic.timings) || clinic.timings.length === 0) return false;

  const now = new Date();
  const todayLabel = DAYS_BY_INDEX[now.getDay()];
  const todaySlot = clinic.timings.find((t) => t.day === todayLabel);
  if (!todaySlot || todaySlot.isClosed) return false;

  const nowMins = now.getHours() * 60 + now.getMinutes();
  const openMins = toMinutes(todaySlot.open);
  const closeMins = toMinutes(todaySlot.close);

  if (closeMins < openMins) {
    return nowMins >= openMins || nowMins <= closeMins;
  }
  return nowMins >= openMins && nowMins <= closeMins;
};

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

const serializeClinic = (doc, userLat = null, userLng = null) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  obj.isOpenNow = computeIsOpenNow(obj);

  if (
    userLat !== null &&
    userLng !== null &&
    Array.isArray(obj.location?.coordinates) &&
    obj.location.coordinates.length === 2
  ) {
    const [cLng, cLat] = obj.location.coordinates;
    obj.distanceKm = haversineKm(userLat, userLng, cLat, cLng);
  }
  return obj;
};

export const getClinics = asyncHandler(async (req, res) => {
  const {
    search,
    city,
    area,
    petType,
    emergency,
    specialization,
    service,
    homeVisit,
    openNow,
    lat,
    lng,
    radius = 50,
    page = 1,
    limit = 12,
    sort = 'rating',
  } = req.query;

  const filter = {};

  if (city && city !== 'all') {
    filter.city = new RegExp(`^${String(city).trim()}$`, 'i');
  }
  if (area && String(area).trim()) {
    filter.area = new RegExp(String(area).trim(), 'i');
  }

  if (petType && petType !== 'all') {
    if (petType === 'exotic') {
      filter.petTypesTreated = {
        $in: ['bird', 'rabbit', 'fish', 'turtle', 'hamster', 'exotic'],
      };
    } else {
      filter.petTypesTreated = String(petType).toLowerCase();
    }
  }

  if (emergency === 'true') {
    filter.isEmergency = true;
  }
  if (homeVisit === 'true') {
    filter.homeVisit = true;
  }

  if (service && service !== 'all') {
    const servicesList = String(service)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (servicesList.length > 0) {
      filter.services = { $all: servicesList };
    }
  }

  if (specialization && String(specialization).trim() && specialization !== 'all') {
    filter['doctors.specialization'] = new RegExp(
      String(specialization).trim(),
      'i'
    );
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim(), 'i');
    filter.$or = [
      { name: rx },
      { area: rx },
      { address: rx },
      { city: rx },
      { 'doctors.name': rx },
      { 'doctors.specialization': rx },
    ];
  }

  const parsedLat = lat !== undefined && lat !== '' ? Number(lat) : null;
  const parsedLng = lng !== undefined && lng !== '' ? Number(lng) : null;
  const hasGeo =
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng);

  if (hasGeo && req.query.radius !== 'all') {
    const radKm = Math.max(1, Number(radius) || 50);
    filter.location = {
      $geoWithin: {
        $centerSphere: [[parsedLng, parsedLat], radKm / 6378.1],
      },
    };
  }

  const allMatching = await Clinic.find(filter);

  let enriched = allMatching.map((c) =>
    serializeClinic(c, hasGeo ? parsedLat : null, hasGeo ? parsedLng : null)
  );

  if (openNow === 'true') {
    enriched = enriched.filter((c) => c.isOpenNow);
  }

  if (sort === 'nearest' && hasGeo) {
    enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  } else if (sort === 'name') {
    enriched.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    enriched.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const start = (pageNum - 1) * limitNum;
  const paginated = enriched.slice(start, start + limitNum);

  return apiSuccess(
    res,
    {
      clinics: paginated,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
    },
    'Clinics fetched successfully.'
  );
});

export const getMyClinics = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
  const clinics = await Clinic.find(filter).sort({ createdAt: -1 });
  return apiSuccess(
    res,
    { clinics: clinics.map((c) => serializeClinic(c)) },
    'Vet clinics fetched successfully.'
  );
});

export const getClinicById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid clinic identifier.');
  }

  const clinic = await Clinic.findById(req.params.id);
  if (!clinic) {
    throw new ApiError(404, 'Veterinary clinic not found.');
  }

  return apiSuccess(
    res,
    { clinic: serializeClinic(clinic) },
    'Clinic details fetched successfully.'
  );
});

export const createClinic = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    owner: req.user._id,
    isVerified: req.user.role === 'admin',
  };

  const clinic = await Clinic.create(payload);

  return apiSuccess(
    res,
    { clinic: serializeClinic(clinic) },
    'Veterinary clinic created successfully.',
    201
  );
});

export const updateClinic = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid clinic identifier.');
  }

  const clinic = await Clinic.findById(req.params.id);
  if (!clinic) {
    throw new ApiError(404, 'Veterinary clinic not found.');
  }

  if (
    req.user.role !== 'admin' &&
    clinic.owner.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You do not have permission to edit this clinic.');
  }

  const updatable = [
    'name',
    'address',
    'city',
    'area',
    'location',
    'phone',
    'email',
    'timings',
    'services',
    'petTypesTreated',
    'isEmergency',
    'homeVisit',
    'doctors',
    'images',
  ];

  updatable.forEach((field) => {
    if (req.body[field] !== undefined) {
      clinic[field] = req.body[field];
    }
  });

  if (req.user.role === 'admin' && req.body.isVerified !== undefined) {
    clinic.isVerified = Boolean(req.body.isVerified);
  }

  await clinic.save();

  return apiSuccess(
    res,
    { clinic: serializeClinic(clinic) },
    'Clinic profile updated successfully.'
  );
});

export const deleteClinic = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid clinic identifier.');
  }

  const clinic = await Clinic.findById(req.params.id);
  if (!clinic) {
    throw new ApiError(404, 'Veterinary clinic not found.');
  }

  if (
    req.user.role !== 'admin' &&
    clinic.owner.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You do not have permission to delete this clinic.');
  }

  await Clinic.deleteOne({ _id: clinic._id });
  return apiSuccess(res, { id: clinic._id }, 'Clinic deleted successfully.');
});

export const addClinicReview = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid clinic identifier.');
  }

  const clinic = await Clinic.findById(req.params.id);
  if (!clinic) {
    throw new ApiError(404, 'Veterinary clinic not found.');
  }

  const { rating, comment } = req.body;
  const numericRating = Number(rating);

  const existingIdx = clinic.reviews.findIndex(
    (r) => r.user.toString() === req.user._id.toString()
  );

  if (existingIdx >= 0) {
    clinic.reviews[existingIdx].rating = numericRating;
    clinic.reviews[existingIdx].comment = comment || '';
    clinic.reviews[existingIdx].userName = req.user.name;
    clinic.reviews[existingIdx].createdAt = new Date();
  } else {
    clinic.reviews.unshift({
      user: req.user._id,
      userName: req.user.name,
      rating: numericRating,
      comment: comment || '',
    });
  }

  clinic.numReviews = clinic.reviews.length;
  clinic.rating =
    clinic.numReviews > 0
      ? Number(
          (
            clinic.reviews.reduce((sum, r) => sum + r.rating, 0) /
            clinic.numReviews
          ).toFixed(1)
        )
      : 0;

  await clinic.save();

  return apiSuccess(
    res,
    { clinic: serializeClinic(clinic) },
    'Thank you for sharing your clinic review!',
    201
  );
});

