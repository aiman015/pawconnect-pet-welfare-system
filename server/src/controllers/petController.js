import mongoose from 'mongoose';
import Pet from '../models/Pet.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { resolveUploadedFile } from '../middleware/upload.js';
import calculateWellnessScore from '../utils/wellnessScore.js';

const ensureValidId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid pet identifier.');
  }
};

const ensurePetOwnership = async (petId, userId) => {
  ensureValidId(petId);
  const pet = await Pet.findById(petId);
  if (!pet || !pet.isActive) {
    throw new ApiError(404, 'Pet profile not found.');
  }
  if (pet.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'You do not have permission to access this pet profile.');
  }
  return pet;
};

const normalizeStringArray = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const withBreakdown = (petDoc) => {
  const obj = petDoc.toJSON();
  const wellness = calculateWellnessScore(obj);
  return {
    ...obj,
    wellnessScore: wellness.score,
    wellnessLabel: wellness.label,
    wellnessBreakdown: wellness.breakdown,
  };
};

export const createPet = asyncHandler(async (req, res) => {
  const {
    name,
    species,
    breed,
    gender,
    dateOfBirth,
    weight,
    color,
    photo,
    vaccinationStatus,
    lastCheckupDate,
    allergies,
    medicalConditions,
    specialCare,
    ownerContact,
    emergencyContact,
    vaccinations,
  } = req.body;

  const pet = await Pet.create({
    owner: req.user._id,
    name,
    species,
    breed: breed || '',
    gender: gender || 'unknown',
    dateOfBirth: dateOfBirth || undefined,
    weight: weight?.value !== undefined && weight?.value !== ''
      ? { value: Number(weight.value), unit: weight.unit || 'kg' }
      : undefined,
    color: color || '',
    photo: photo || '',
    vaccinationStatus: vaccinationStatus || 'unknown',
    lastCheckupDate: lastCheckupDate || undefined,
    allergies: normalizeStringArray(allergies),
    medicalConditions: normalizeStringArray(medicalConditions),
    specialCare: specialCare || '',
    ownerContact: {
      name: ownerContact?.name ?? req.user.name ?? '',
      phone: ownerContact?.phone ?? req.user.phone ?? '',
      email: ownerContact?.email ?? req.user.email ?? '',
    },
    emergencyContact: {
      name: emergencyContact?.name || '',
      phone: emergencyContact?.phone || '',
      relation: emergencyContact?.relation || '',
    },
    vaccinations: Array.isArray(vaccinations) ? vaccinations : [],
  });

  return apiSuccess(
    res,
    { pet: withBreakdown(pet) },
    'Pet profile created successfully.',
    201
  );
});

export const getMyPets = asyncHandler(async (req, res) => {
  const { species, search } = req.query;
  const filter = { owner: req.user._id, isActive: true };

  if (species && species !== 'all') {
    filter.species = species;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ name: regex }, { breed: regex }, { color: regex }];
  }

  const pets = await Pet.find(filter).sort({ createdAt: -1 });

  return apiSuccess(
    res,
    {
      pets: pets.map(withBreakdown),
      total: pets.length,
    },
    'Pet profiles fetched successfully.'
  );
});

export const getPetById = asyncHandler(async (req, res) => {
  const pet = await ensurePetOwnership(req.params.id, req.user._id);
  return apiSuccess(
    res,
    { pet: withBreakdown(pet) },
    'Pet profile fetched successfully.'
  );
});

export const updatePet = asyncHandler(async (req, res) => {
  const pet = await ensurePetOwnership(req.params.id, req.user._id);

  const updatableFields = [
    'name',
    'species',
    'breed',
    'gender',
    'dateOfBirth',
    'color',
    'photo',
    'vaccinationStatus',
    'lastCheckupDate',
    'specialCare',
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      pet[field] = req.body[field] === '' && (field === 'dateOfBirth' || field === 'lastCheckupDate')
        ? undefined
        : req.body[field];
    }
  });

  if (req.body.weight !== undefined) {
    if (
      req.body.weight &&
      req.body.weight.value !== undefined &&
      req.body.weight.value !== ''
    ) {
      pet.weight = {
        value: Number(req.body.weight.value),
        unit: req.body.weight.unit || pet.weight?.unit || 'kg',
      };
    } else {
      pet.weight = undefined;
    }
  }

  if (req.body.allergies !== undefined) {
    pet.allergies = normalizeStringArray(req.body.allergies);
  }
  if (req.body.medicalConditions !== undefined) {
    pet.medicalConditions = normalizeStringArray(req.body.medicalConditions);
  }
  if (req.body.ownerContact !== undefined) {
    pet.ownerContact = {
      name: req.body.ownerContact?.name ?? pet.ownerContact?.name ?? '',
      phone: req.body.ownerContact?.phone ?? pet.ownerContact?.phone ?? '',
      email: req.body.ownerContact?.email ?? pet.ownerContact?.email ?? '',
    };
  }
  if (req.body.emergencyContact !== undefined) {
    pet.emergencyContact = {
      name: req.body.emergencyContact?.name ?? '',
      phone: req.body.emergencyContact?.phone ?? '',
      relation: req.body.emergencyContact?.relation ?? '',
    };
  }
  if (Array.isArray(req.body.vaccinations)) {
    pet.vaccinations = req.body.vaccinations;
  }

  await pet.save();

  return apiSuccess(
    res,
    { pet: withBreakdown(pet) },
    'Pet profile updated successfully.'
  );
});

export const deletePet = asyncHandler(async (req, res) => {
  const pet = await ensurePetOwnership(req.params.id, req.user._id);
  pet.isActive = false;
  await pet.save();
  // Removing a pet also clears its open care tasks and cancels its upcoming vet visits.
  const { default: CareTask } = await import('../models/CareTask.js');
  const { default: Appointment } = await import('../models/Appointment.js');
  await CareTask.deleteMany({ pet: pet._id, status: { $in: ['pending', 'overdue'] } });
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  await Appointment.updateMany(
    { pet: pet._id, status: { $in: ['pending', 'confirmed'] }, date: { $gte: todayStart } },
    { $set: { status: 'cancelled' } }
  );

  return apiSuccess(
    res,
    { id: pet._id },
    `${pet.name}'s profile has been removed.`
  );
});

export const uploadPetPhotoHandler = asyncHandler(async (req, res) => {
  const pet = await ensurePetOwnership(req.params.id, req.user._id);

  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  const uploaded = await resolveUploadedFile(req.file, 'pawconnect/pets');
  pet.photo = uploaded.url;
  await pet.save();

  return apiSuccess(
    res,
    { pet: withBreakdown(pet), photo: uploaded.url },
    'Pet photo uploaded successfully.'
  );
});


// Removes the pet's current photo so the app falls back to the placeholder.
export const removePetPhotoHandler = asyncHandler(async (req, res) => {
  const pet = await ensurePetOwnership(req.params.id, req.user._id);
  pet.photo = '';
  await pet.save();

  return apiSuccess(
    res,
    { pet: withBreakdown(pet), photo: '' },
    'Pet photo removed successfully.'
  );
});
