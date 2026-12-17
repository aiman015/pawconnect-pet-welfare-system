import EmergencyContact from '../models/EmergencyContact.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

export const getEmergencyContacts = asyncHandler(async (_req, res) => {
  const contacts = await EmergencyContact.find().sort({ order: 1, name: 1 });
  return apiSuccess(
    res,
    { contacts },
    'Emergency helplines fetched successfully.'
  );
});

export const createEmergencyContact = asyncHandler(async (req, res) => {
  const contact = await EmergencyContact.create(req.body);
  return apiSuccess(res, { contact }, 'Emergency contact added.', 201);
});

export const updateEmergencyContact = asyncHandler(async (req, res) => {
  const contact = await EmergencyContact.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  if (!contact) throw new ApiError(404, 'Emergency contact not found.');
  return apiSuccess(res, { contact }, 'Emergency contact updated.');
});

