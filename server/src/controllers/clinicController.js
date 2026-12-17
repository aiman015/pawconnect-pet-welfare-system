import mongoose from 'mongoose';
import Clinic from '../models/Clinic.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

const toMinutes = (hhmm = '00:00') => {
  const [h, m] = String(hhmm).split(':').map((n) => Number.parseInt(n, 10));
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};

// Clinics are in Pakistan, so "open now" uses Pakistan time (PKT, UTC+5)
// whatever time zone the server runs in.
const pakistanNow = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return {
    day: get('weekday').slice(0, 3),
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
};

const PREVIOUS_DAY = { Sun: 'Sat', Mon: 'Sun', Tue: 'Mon', Wed: 'Tue', Thu: 'Wed', Fri: 'Thu', Sat: 'Fri' };

export const computeIsOpenNow = (clinic) => {
  if (clinic.isEmergency) return true;
  if (!Array.isArray(clinic.timings) || clinic.timings.length === 0) return false;

  const { day, minutes } = pakistanNow();
  const slotFor = (label) =>
    clinic.timings.find((t) => t.day === label && !t.isClosed);

  // Today's hours (a slot past midnight, e.g. 08:00–02:00, counts from opening on).
  const today = slotFor(day);
  if (today) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (close >= open ? minutes >= open && minutes <= close : minutes >= open) {
      return true;
    }
  }
  // Yesterday's late-night hours that run past midnight into today.
  const yesterday = slotFor(PREVIOUS_DAY[day]);
  if (yesterday) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (close < open && minutes <= close) return true;
  }
  return false;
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

/**
 * Text normaliser for search: lower case, "&" -> "and", and every
 * non letter/number removed, so "F7", "f-7" and "F 7" all become "f7",
 * and "Pets and Paws" matches "Pets & Paws".
 */
const normalizeText = (value = '') =>
  String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\bdr\b\.?/g, 'doctor ')
    .replace(/[^\p{L}\p{N}]+/gu, '');

const searchTokens = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .split(/[\s,]+/)
    .map(normalizeText)
    .filter((token) => token.length > 0 && !['the', 'and', 'of', 'in', 'clinic'].includes(token));

const clinicSearchText = (clinic) =>
  normalizeText(
    [
      clinic.name,
      clinic.area,
      clinic.address,
      clinic.city,
      ...(clinic.services || []),
      ...(clinic.petTypesTreated || []),
      ...(clinic.doctors || []).flatMap((d) => [d.name, d.specialization]),
    ]
      .filter(Boolean)
      .join(' ')
  );

// Singular form, so "pets" finds "Pet City" and "clinics" finds "clinic".
const stem = (token) =>
  token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token;

// Every typed word must appear somewhere in the clinic's details.
// Also accepts the words joined together, so "pet express" finds "PetXpress"
// and "pet x press" finds it too.
const matchesSearch = (clinic, search) => {
  const tokens = searchTokens(search);
  if (tokens.length === 0) return true;
  const haystack = clinicSearchText(clinic);
  if (tokens.every((token) => haystack.includes(stem(token)))) return true;
  const joined = tokens.join('');
  if (joined.length >= 3 && haystack.includes(joined)) return true;
  // "pet express" -> "petexpress"; also try without a doubled letter ("petxpress")
  const squeezed = joined.replace(/(.)e(x)/g, '$1$2');
  return squeezed.length >= 3 && haystack.includes(squeezed);
};

// Higher when the clinic NAME itself matches, so the clinic you typed comes first.
const nameRelevance = (clinic, search) => {
  const tokens = searchTokens(search);
  if (tokens.length === 0) return 0;
  const name = normalizeText(clinic.name);
  const typed = normalizeText(String(search).replace(/&/g, ' and '));
  if (typed && name.includes(typed)) return 3;
  if (name.includes(tokens.join(''))) return 2;
  if (tokens.every((t) => name.includes(stem(t)))) return 1;
  return 0;
};

const matchesArea = (clinic, area) => {
  const needle = normalizeText(area);
  if (!needle) return true;
  return normalizeText(`${clinic.area} ${clinic.address}`).includes(needle);
};

const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

  const filter = { moderationStatus: { $ne: 'rejected' } };

  if (city && city !== 'all') {
    filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
  }

  if (specialization && String(specialization).trim() && specialization !== 'all') {
    filter['doctors.specialization'] = new RegExp(
      escapeRegex(String(specialization).trim()),
      'i'
    );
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

  // Name / doctor / area search runs here so partial words, "F7" vs "F-7"
  // and "&" vs "and" all match, and special characters can never break it.
  let enriched = allMatching
    .filter((c) => matchesSearch(c, search))
    .filter((c) => matchesArea(c, area))
    .map((c) =>
      serializeClinic(c, hasGeo ? parsedLat : null, hasGeo ? parsedLng : null)
    );

  // Pet type, availability and service filters run here so each option can
  // show how many clinics it would match (and the page can grey out options
  // that would match none instead of showing an empty list).
  const EXOTIC_PETS = ['bird', 'rabbit', 'fish', 'turtle', 'hamster', 'exotic'];
  const petMatches = (c, type) => {
    const treated = (c.petTypesTreated || []).map((t) => String(t).toLowerCase());
    if (type === 'exotic') return treated.some((t) => EXOTIC_PETS.includes(t));
    return treated.includes(type);
  };
  const selectedServices =
    service && service !== 'all'
      ? String(service).split(',').map((x) => x.trim()).filter(Boolean)
      : [];
  const selectedPet = petType && petType !== 'all' ? String(petType).toLowerCase() : null;

  const checks = {
    pet: selectedPet ? (c) => petMatches(c, selectedPet) : null,
    emergency: emergency === 'true' ? (c) => Boolean(c.isEmergency) : null,
    homeVisit: homeVisit === 'true' ? (c) => Boolean(c.homeVisit) : null,
    openNow: openNow === 'true' ? (c) => Boolean(c.isOpenNow) : null,
  };
  selectedServices.forEach((key) => {
    checks[`service:${key}`] = (c) => (c.services || []).includes(key);
  });

  // Clinics matching every selected filter except `skip`.
  const matchingAllBut = (skip) =>
    enriched.filter((c) =>
      Object.entries(checks).every(([key, fn]) => key === skip || !fn || fn(c))
    );

  const PET_TYPES = ['dog', 'cat', 'bird', 'rabbit', 'fish', 'turtle', 'hamster', 'exotic'];
  const SERVICE_KEYS = ['vaccination', 'surgery', 'grooming', 'dental', 'exotic-care'];
  const othersForPet = matchingAllBut('pet');
  const othersForEmergency = matchingAllBut('emergency');
  const othersForHomeVisit = matchingAllBut('homeVisit');
  const othersForOpenNow = matchingAllBut('openNow');
  const facets = {
    petTypes: Object.fromEntries(
      PET_TYPES.map((type) => [type, othersForPet.filter((c) => petMatches(c, type)).length])
    ),
    emergency: othersForEmergency.filter((c) => c.isEmergency).length,
    homeVisit: othersForHomeVisit.filter((c) => c.homeVisit).length,
    openNow: othersForOpenNow.filter((c) => c.isOpenNow).length,
    services: Object.fromEntries(
      SERVICE_KEYS.map((key) => [
        key,
        matchingAllBut(`service:${key}`).filter((c) => (c.services || []).includes(key)).length,
      ])
    ),
  };

  enriched = matchingAllBut(null);

  if (sort === 'nearest' && hasGeo) {
    enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  } else if (sort === 'name') {
    enriched.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    enriched.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  // Clinics whose name matches the search go to the top.
  if (search && String(search).trim()) {
    enriched = enriched
      .map((c, index) => ({ c, index, score: nameRelevance(c, search) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((x) => x.c);
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const start = (pageNum - 1) * limitNum;
  const paginated = enriched.slice(start, start + limitNum);

  // Light list of every match (not just this page) so the map can show
  // all clinics across Pakistan that fit the current filters.
  const mapClinics = enriched.map((c) => ({
    _id: c._id,
    name: c.name,
    city: c.city,
    area: c.area,
    address: c.address,
    phone: c.phone,
    website: c.website,
    contactUrl: c.contactUrl,
    location: c.location,
    isEmergency: c.isEmergency,
    rating: c.rating,
    numReviews: c.numReviews,
  }));

  return apiSuccess(
    res,
    {
      clinics: paginated,
      mapClinics,
      facets,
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

// Cities and doctor specialisations that actually exist, for the filter lists.
export const getClinicFilterOptions = asyncHandler(async (req, res) => {
  const clinics = await Clinic.find({ moderationStatus: { $ne: 'rejected' } })
    .select('city area doctors.specialization isEmergency')
    .lean();

  const cityCounts = new Map();
  const specialisations = new Set();
  const areas = new Map(); // "Area|City" -> { area, city }
  clinics.forEach((clinic) => {
    const cityName = String(clinic.city || '').trim();
    if (cityName) {
      const key = cityName.toLowerCase();
      const current = cityCounts.get(key) || { name: cityName, count: 0, emergency: 0 };
      current.count += 1;
      if (clinic.isEmergency) current.emergency += 1;
      cityCounts.set(key, current);
      const areaName = String(clinic.area || '').trim();
      if (areaName) areas.set(`${areaName}|${cityName}`, { area: areaName, city: cityName });
    }
    (clinic.doctors || []).forEach((doc) => {
      const spec = String(doc.specialization || '').trim();
      if (spec) specialisations.add(spec);
    });
  });

  return apiSuccess(
    res,
    {
      cities: Array.from(cityCounts.values()).sort((a, b) => a.name.localeCompare(b.name)),
      specializations: Array.from(specialisations).sort((a, b) => a.localeCompare(b)),
      areas: Array.from(areas.values()).sort(
        (a, b) => a.city.localeCompare(b.city) || a.area.localeCompare(b.area)
      ),
    },
    'Clinic filter options fetched successfully.'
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

const CLINIC_FIELDS = [
  'name',
  'address',
  'city',
  'area',
  'location',
  'phone',
  'email',
  'website',
  'timings',
  'services',
  'petTypesTreated',
  'isEmergency',
  'homeVisit',
  'doctors',
  'images',
];

// Opening hours: one entry per day, "HH:MM" times. A closing time earlier than
// the opening time means the clinic stays open past midnight (e.g. 18:00–02:00).
const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const cleanTimings = (timings) => {
  if (!Array.isArray(timings)) {
    throw new ApiError(422, 'Opening hours must be a list of days.', [
      { field: 'timings', message: 'Opening hours are not in the right format.' },
    ]);
  }
  const seen = new Set();
  return timings.map((t) => {
    const day = String(t?.day || '');
    if (!WEEK_DAYS.includes(day) || seen.has(day)) {
      throw new ApiError(422, 'Each day can only appear once in the opening hours.', [
        { field: 'timings', message: `Check the hours for ${day || 'a day'}.` },
      ]);
    }
    seen.add(day);
    const isClosed = Boolean(t.isClosed);
    const open = String(t.open || '09:00');
    const close = String(t.close || '18:00');
    if (!isClosed && (!HHMM.test(open) || !HHMM.test(close) || open === close)) {
      throw new ApiError(422, `Please check the opening and closing time for ${day}.`, [
        { field: 'timings', message: `Opening and closing time for ${day} must be different HH:MM times.` },
      ]);
    }
    return { day, open, close, isClosed };
  });
};

// Changing these makes it a different place or contact, so an admin has to
// check the clinic again before it shows the "Verified" badge.
const REVERIFY_FIELDS = ['name', 'address', 'city', 'phone', 'location'];
const sameValue = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export const createClinic = asyncHandler(async (req, res) => {
  // Only copy known fields, so a request cannot set its own rating or reviews.
  const payload = { owner: req.user._id, isVerified: req.user.role === 'admin' };
  CLINIC_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) payload[field] = req.body[field];
  });
  if (payload.timings !== undefined) payload.timings = cleanTimings(payload.timings);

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

  if (req.body.timings !== undefined) req.body.timings = cleanTimings(req.body.timings);

  const before = clinic.toObject();
  CLINIC_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) {
      clinic[field] = req.body[field];
    }
  });

  let needsReview = false;
  if (req.user.role === 'admin') {
    if (req.body.isVerified !== undefined) clinic.isVerified = Boolean(req.body.isVerified);
  } else if (clinic.isVerified) {
    const after = clinic.toObject();
    const changed = REVERIFY_FIELDS.filter((f) => {
      if (f === 'location') return !sameValue(before.location?.coordinates, after.location?.coordinates);
      return !sameValue(String(before[f] ?? '').trim(), String(after[f] ?? '').trim());
    });
    if (changed.length > 0) {
      clinic.isVerified = false;
      needsReview = true;
    }
  }

  await clinic.save();

  return apiSuccess(
    res,
    { clinic: serializeClinic(clinic), needsReview },
    needsReview
      ? 'Clinic updated. Because the name, address, phone or location changed, an admin will verify it again.'
      : 'Clinic profile updated successfully.'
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

  // A clinic's own vet cannot rate it (no self-reviews).
  if (clinic.owner && clinic.owner.toString() === req.user._id.toString()) {
    throw new ApiError(403, "You can't review your own clinic.");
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

