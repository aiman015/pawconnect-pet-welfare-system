import mongoose from 'mongoose';
import ContentFlag, { FLAG_TARGET_TYPES } from '../models/ContentFlag.js';
import RescueCase from '../models/RescueCase.js';
import LostFoundPost from '../models/LostFoundPost.js';
import AdoptablePet from '../models/AdoptablePet.js';
import Campaign from '../models/Campaign.js';
import Clinic from '../models/Clinic.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

const MODEL_MAP = {
  rescue: RescueCase,
  lostfound: LostFoundPost,
  adoption: AdoptablePet,
  campaign: Campaign,
  clinic: Clinic,
};

// @desc    Report/flag inappropriate or misleading public content
// @route   POST /api/v1/flags
// @access  Private
export const submitContentFlag = asyncHandler(async (req, res) => {
  const { targetType, targetId, targetTitle, reason, details } = req.body;

  if (!FLAG_TARGET_TYPES.includes(targetType)) {
    throw new ApiError(400, 'Invalid target type for content flag.');
  }
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    throw new ApiError(400, 'Invalid target item identifier.');
  }

  const TargetModel = MODEL_MAP[targetType];
  const targetDoc = await TargetModel.findById(targetId);
  if (!targetDoc) {
    throw new ApiError(404, 'The reported item could not be found.');
  }

  const existingFlag = await ContentFlag.findOne({
    reporter: req.user._id,
    targetType,
    targetId,
    status: 'pending',
  });
  if (existingFlag) {
    throw new ApiError(
      409,
      'You have already reported this content. An admin is reviewing it.'
    );
  }

  const inferredTitle =
    targetTitle ||
    targetDoc.title ||
    targetDoc.name ||
    targetDoc.petName ||
    targetDoc.animalType ||
    `${targetType} #${targetId.slice(-6)}`;

  const flag = await ContentFlag.create({
    reporter: req.user._id,
    targetType,
    targetId,
    targetTitle: String(inferredTitle).slice(0, 160),
    reason,
    details: details || '',
  });

  // Notify platform admins
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  if (admins.length > 0) {
    await Notification.insertMany(
      admins.map((adm) => ({
        user: adm._id,
        type: 'system',
        severity: 'overdue',
        title: `Content Reported (${targetType})`,
        message: `${req.user.name} flagged "${flag.targetTitle}" for ${reason}.`,
        link: '/dashboard/admin',
        relatedId: flag._id,
      }))
    );
  }

  return apiSuccess(
    res,
    { flag },
    'Thank you. This report has been submitted to platform moderators.',
    201
  );
});

