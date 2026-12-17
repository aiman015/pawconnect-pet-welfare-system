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
import { notifyReporters, resolveFlagsForRemovedContent } from '../utils/flagResolution.js';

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


// Who owns each kind of reported content.
const OWNER_FIELD = {
  rescue: 'reporter',
  lostfound: 'user',
  adoption: 'postedBy',
  campaign: 'createdBy',
  clinic: 'owner',
};

// @desc    Reports I have submitted and what happened to each
// @route   GET /api/v1/flags/mine
// @access  Private
export const getMyFlags = asyncHandler(async (req, res) => {
  const flags = await ContentFlag.find({ reporter: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  return apiSuccess(res, { flags }, 'Your reports fetched.');
});

// @desc    Reports other people made about content I posted
// @route   GET /api/v1/flags/received
// @access  Private
export const getFlagsAboutMyContent = asyncHandler(async (req, res) => {
  const lists = await Promise.all(
    Object.entries(OWNER_FIELD).map(async ([type, field]) => {
      const ids = await MODEL_MAP[type]
        .find({ [field]: req.user._id })
        .select('_id')
        .lean();
      if (!ids.length) return [];
      return ContentFlag.find({ targetType: type, targetId: { $in: ids.map((d) => d._id) } })
        .select('-reporter')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
    })
  );
  const flags = lists.flat().sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
  return apiSuccess(res, { flags }, 'Reports about your content fetched.');
});

// @desc    The owner of the reported content dismisses the report or removes the content
// @route   PATCH /api/v1/flags/:id/review   body: { action: 'dismiss' | 'remove_content', note? }
// @access  Private (content owner)
export const reviewFlagAsOwner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, note = '' } = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, 'Invalid report ID.');
  if (!['dismiss', 'remove_content'].includes(action)) {
    throw new ApiError(422, 'Action must be dismiss or remove_content.');
  }

  const flag = await ContentFlag.findById(id);
  if (!flag) throw new ApiError(404, 'Report not found.');
  if (flag.status !== 'pending') throw new ApiError(409, 'This report was already reviewed.');

  const Model = MODEL_MAP[flag.targetType];
  const target = Model ? await Model.findById(flag.targetId) : null;
  const ownerId = target?.[OWNER_FIELD[flag.targetType]];
  if (!target || String(ownerId) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the person who posted this content can review its reports.');
  }

  if (action === 'dismiss') {
    flag.status = 'dismissed';
    flag.reviewedBy = req.user._id;
    flag.reviewNote = note || 'Reviewed by the poster';
    await flag.save();
    await notifyReporters([flag], 'dismissed', note);
    return apiSuccess(res, { flag }, 'Report dismissed. The reporter has been notified.');
  }

  // remove_content: an adoption listing is withdrawn (keeps request history);
  // other content is deleted.
  if (flag.targetType === 'adoption') {
    target.status = 'withdrawn';
    await target.save();
  } else {
    await target.deleteOne();
  }
  const resolved = await resolveFlagsForRemovedContent({
    targetType: flag.targetType,
    targetId: flag.targetId,
    reviewedBy: req.user._id,
    note: note || 'Removed by the poster',
  });
  return apiSuccess(res, { resolved }, 'Content removed. Reporters have been notified.');
});
