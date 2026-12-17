import mongoose from 'mongoose';
import Campaign, {
  CAMPAIGN_CATEGORIES,
  CAMPAIGN_STATUSES,
} from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import RescueCase from '../models/RescueCase.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { resolveUploadedFile } from '../middleware/upload.js';

const MAX_DONATION_AMOUNT = 5000000;

const sanitizeSupporter = (donation) => {
  const obj = donation.toObject ? donation.toObject() : { ...donation };
  if (obj.isAnonymous) {
    obj.donorName = 'Anonymous Supporter';
    obj.donor = null;
  } else if (obj.donor && typeof obj.donor === 'object' && obj.donor.name) {
    obj.donorName = obj.donor.name;
  }
  return obj;
};

const generateReceiptNumber = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PAW-DON-${stamp}-${rand}`;
};

// @desc    List campaigns with filters, sort & pagination
// @route   GET /api/v1/campaigns
// @access  Public
export const getCampaigns = asyncHandler(async (req, res) => {
  const {
    category,
    status = 'all',
    search,
    sort = 'urgency',
    createdBy,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (req.user?.role !== 'admin') {
    filter.isApproved = true;
  }
  if (category && category !== 'all' && CAMPAIGN_CATEGORIES.includes(category)) {
    filter.category = category;
  }
  if (status && status !== 'all' && CAMPAIGN_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (createdBy && mongoose.Types.ObjectId.isValid(createdBy)) {
    filter.createdBy = createdBy;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { title: regex },
      { petName: regex },
      { story: regex },
      { treatmentRequired: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const allMatches = await Campaign.find(filter)
    .populate('createdBy', 'name role city avatar')
    .populate('linkedRescueCase', 'animalType urgency location.city status');

  const sorted = [...allMatches].sort((a, b) => {
    if (sort === 'progress') {
      const pctA = a.targetAmount > 0 ? a.collectedAmount / a.targetAmount : 0;
      const pctB = b.targetAmount > 0 ? b.collectedAmount / b.targetAmount : 0;
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (a.status !== 'active' && b.status === 'active') return 1;
      return pctB - pctA;
    }
    if (sort === 'newest') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    // Default 'urgency': active first, earliest deadline first, then emergency-rescue / surgery priority
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    const deadA = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
    const deadB = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
    if (deadA !== deadB) return deadA - deadB;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const total = sorted.length;
  const campaigns = sorted.slice(skip, skip + limitNum);

  // An "active" campaign whose deadline day is over is not counted as active.
  const summaryToday = new Date();
  summaryToday.setHours(0, 0, 0, 0);
  const summary = allMatches.reduce(
    (acc, item) => {
      acc.totalRaised += item.collectedAmount || 0;
      acc.totalDonors += item.donorCount || 0;
      const pastDeadline = item.deadline && new Date(item.deadline) < summaryToday;
      if (item.status === 'active' && !pastDeadline) acc.activeCount += 1;
      if (item.status === 'completed') acc.completedCount += 1;
      return acc;
    },
    { totalRaised: 0, totalDonors: 0, activeCount: 0, completedCount: 0 }
  );

  return apiSuccess(
    res,
    {
      campaigns,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Campaigns fetched'
  );
});

// @desc    Get single campaign details + recent supporters
// @route   GET /api/v1/campaigns/:id
// @access  Public
export const getCampaignById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid campaign ID');
  }

  const campaign = await Campaign.findById(id)
    .populate('createdBy', 'name role city area phone avatar')
    .populate(
      'linkedRescueCase',
      'animalType urgency condition location description status photos donation'
    );

  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  const recentDonations = await Donation.find({ campaign: id })
    .sort({ createdAt: -1 })
    .limit(12)
    .populate('donor', 'name avatar role');

  return apiSuccess(
    res,
    {
      campaign,
      recentSupporters: recentDonations.map(sanitizeSupporter),
    },
    'Campaign fetched'
  );
});

// @desc    Get paginated supporters for a campaign
// @route   GET /api/v1/campaigns/:id/supporters
// @access  Public
export const getCampaignSupporters = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid campaign ID');
  }

  const exists = await Campaign.exists({ _id: id });
  if (!exists) {
    throw new ApiError(404, 'Campaign not found');
  }

  const pageNum = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Donation.find({ campaign: id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('donor', 'name avatar role'),
    Donation.countDocuments({ campaign: id }),
  ]);

  return apiSuccess(
    res,
    {
      supporters: items.map(sanitizeSupporter),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Campaign supporters fetched'
  );
});

// @desc    Create a fundraising campaign
// @route   POST /api/v1/campaigns
// @access  Private (shelter, rescuer, admin)
export const createCampaign = asyncHandler(async (req, res) => {
  const {
    title,
    petName,
    photo,
    story,
    treatmentRequired,
    category,
    targetAmount,
    deadline,
    linkedRescueCase,
  } = req.body;

  const parsedTarget = Number(targetAmount);
  if (!Number.isFinite(parsedTarget) || parsedTarget < 100) {
    throw new ApiError(400, 'Target amount must be at least 100');
  }

  let resolvedPhoto = photo || '';
  if (req.file) {
    resolvedPhoto = await resolveUploadedFile(req.file);
  }

  let rescueCaseDoc = null;
  if (linkedRescueCase) {
    if (!mongoose.Types.ObjectId.isValid(linkedRescueCase)) {
      throw new ApiError(400, 'Invalid linked rescue case ID');
    }
    rescueCaseDoc = await RescueCase.findById(linkedRescueCase);
    if (!rescueCaseDoc) {
      throw new ApiError(404, 'Linked rescue case not found');
    }
    if (!resolvedPhoto && rescueCaseDoc.photos?.length > 0) {
      resolvedPhoto = rescueCaseDoc.photos[0];
    }
  }

  const campaign = await Campaign.create({
    createdBy: req.user._id,
    linkedRescueCase: rescueCaseDoc?._id,
    title,
    petName,
    photo: resolvedPhoto,
    story,
    treatmentRequired,
    category,
    targetAmount: parsedTarget,
    deadline: deadline ? new Date(deadline) : undefined,
    status: 'active',
    isApproved: true,
  });

  if (rescueCaseDoc) {
    await RescueCase.findByIdAndUpdate(rescueCaseDoc._id, {
      $set: {
        'donation.target': parsedTarget,
        'donation.treatmentRequired': treatmentRequired,
      },
    });
  }

  const populated = await Campaign.findById(campaign._id)
    .populate('createdBy', 'name role city avatar')
    .populate('linkedRescueCase', 'animalType urgency location.city status');

  return apiSuccess(
    res,
    { campaign: populated },
    'Campaign created successfully',
    201
  );
});

// @desc    Update a campaign
// @route   PUT /api/v1/campaigns/:id
// @access  Private (owner or admin)
export const updateCampaign = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid campaign ID');
  }

  const campaign = await Campaign.findById(id);
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  const isOwner = campaign.createdBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this campaign');
  }

  const updatableFields = [
    'title',
    'petName',
    'story',
    'treatmentRequired',
    'category',
    'deadline',
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      campaign[field] = req.body[field];
    }
  });

  if (req.body.status !== undefined) {
    if (!CAMPAIGN_STATUSES.includes(req.body.status)) {
      throw new ApiError(400, 'Invalid campaign status');
    }
    campaign.status = req.body.status;
  }

  if (req.body.targetAmount !== undefined) {
    const newTarget = Number(req.body.targetAmount);
    if (!Number.isFinite(newTarget) || newTarget < 100) {
      throw new ApiError(400, 'Target amount must be at least 100');
    }
    campaign.targetAmount = newTarget;
    if (
      campaign.collectedAmount >= campaign.targetAmount &&
      campaign.status === 'active'
    ) {
      campaign.status = 'completed';
    }
  }

  if (req.file) {
    campaign.photo = await resolveUploadedFile(req.file);
  } else if (req.body.photo !== undefined) {
    campaign.photo = req.body.photo;
  }

  await campaign.save();

  if (campaign.linkedRescueCase) {
    await RescueCase.findByIdAndUpdate(campaign.linkedRescueCase, {
      $set: {
        'donation.target': campaign.targetAmount,
        'donation.treatmentRequired': campaign.treatmentRequired,
      },
    });
  }

  const populated = await Campaign.findById(campaign._id)
    .populate('createdBy', 'name role city avatar')
    .populate('linkedRescueCase', 'animalType urgency location.city status');

  return apiSuccess(res, { campaign: populated }, 'Campaign updated');
});

// @desc    Delete a campaign
// @route   DELETE /api/v1/campaigns/:id
// @access  Private (owner or admin)
export const deleteCampaign = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid campaign ID');
  }

  const campaign = await Campaign.findById(id);
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  const isOwner = campaign.createdBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this campaign');
  }

  await Donation.deleteMany({ campaign: campaign._id });
  await campaign.deleteOne();

  return apiSuccess(res, null, 'Campaign deleted');
});

// @desc    Make a simulated donation to an active campaign (atomic $inc)
// @route   POST /api/v1/campaigns/:id/donate
// @access  Public / Optional Auth
export const donateToCampaign = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid campaign ID');
  }

  const {
    amount,
    category,
    message = '',
    isAnonymous = false,
    type = 'one-time',
    donorName,
    suppliesItems = [],
  } = req.body;

  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
    throw new ApiError(400, 'Donation amount must be at least 1');
  }
  if (parsedAmount > MAX_DONATION_AMOUNT) {
    throw new ApiError(
      400,
      `Maximum single simulated donation is ${MAX_DONATION_AMOUNT.toLocaleString()}`
    );
  }
  if (!['one-time', 'monthly'].includes(type)) {
    throw new ApiError(400, 'Donation type must be one-time or monthly');
  }

  const normalizedSupplies = Array.isArray(suppliesItems)
    ? suppliesItems
        .filter((s) => s && typeof s.item === 'string' && s.item.trim())
        .map((s) => ({
          item: s.item.trim().slice(0, 80),
          quantity: Math.max(1, Number(s.quantity) || 1),
        }))
    : [];

  // Atomic increment only while the campaign is active and its deadline
  // (the whole deadline day counts) has not passed.
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  let updatedCampaign = await Campaign.findOneAndUpdate(
    {
      _id: id,
      status: 'active',
      $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: todayStart } }],
    },
    {
      $inc: {
        collectedAmount: parsedAmount,
        donorCount: 1,
      },
    },
    { new: true }
  );

  if (!updatedCampaign) {
    const existing = await Campaign.findById(id);
    if (!existing) {
      throw new ApiError(404, 'Campaign not found');
    }
    if (existing.status === 'active' && existing.deadline && existing.deadline < todayStart) {
      throw new ApiError(
        400,
        'This campaign has passed its deadline and is no longer accepting donations.'
      );
    }
    throw new ApiError(
      400,
      `This campaign is ${existing.status} and is no longer accepting donations.`
    );
  }

  // Auto-mark completed when target is reached
  if (
    updatedCampaign.collectedAmount >= updatedCampaign.targetAmount &&
    updatedCampaign.status === 'active'
  ) {
    const completedDoc = await Campaign.findOneAndUpdate(
      { _id: id, status: 'active' },
      { $set: { status: 'completed' } },
      { new: true }
    );
    if (completedDoc) {
      updatedCampaign = completedDoc;
    }
  }

  const resolvedDonorName = isAnonymous
    ? 'Anonymous Supporter'
    : donorName?.trim() || req.user?.name || 'Kind Supporter';

  const donation = await Donation.create({
    campaign: updatedCampaign._id,
    donor: req.user?._id || undefined,
    donorName: resolvedDonorName,
    amount: parsedAmount,
    category: category || updatedCampaign.category,
    message: typeof message === 'string' ? message.trim() : '',
    isAnonymous: Boolean(isAnonymous),
    type,
    suppliesItems: normalizedSupplies,
    status: 'success',
    receiptNumber: generateReceiptNumber(),
  });

  // Keep linked rescue case donation progress in sync
  if (updatedCampaign.linkedRescueCase) {
    await RescueCase.findByIdAndUpdate(updatedCampaign.linkedRescueCase, {
      $inc: { 'donation.collected': parsedAmount },
      $set: { 'donation.target': updatedCampaign.targetAmount },
      $push: {
        'donation.donors': {
          user: req.user?._id || undefined,
          name: isAnonymous ? 'Anonymous Supporter' : resolvedDonorName,
          amount: parsedAmount,
          date: new Date(),
        },
      },
    });
  }

  // Notify campaign owner and logged-in donor
  const notificationsToCreate = [];
  const ownerId = updatedCampaign.createdBy?.toString();
  const donorId = req.user?._id?.toString();

  if (ownerId && ownerId !== donorId) {
    notificationsToCreate.push({
      user: updatedCampaign.createdBy,
      type: 'donation',
      title: `New donation for ${updatedCampaign.petName}`,
      message: `${
        isAnonymous ? 'An anonymous supporter' : resolvedDonorName
      } donated PKR ${parsedAmount.toLocaleString()} to "${
        updatedCampaign.title
      }".${
        updatedCampaign.status === 'completed'
          ? ' Goal reached!'
          : ''
      }`,
      link: `/donate/${updatedCampaign._id}`,
    });
  }

  if (donorId) {
    notificationsToCreate.push({
      user: req.user._id,
      type: 'donation',
      title: `Simulated Receipt ${donation.receiptNumber}`,
      message: `Thank you for donating PKR ${parsedAmount.toLocaleString()} to ${
        updatedCampaign.petName
      } (${updatedCampaign.title}).`,
      link: '/donations/history',
    });
  }

  if (notificationsToCreate.length > 0) {
    await Notification.insertMany(notificationsToCreate);
  }

  return apiSuccess(
    res,
    {
      donation: sanitizeSupporter(donation),
      campaign: updatedCampaign,
    },
    'Simulated donation recorded successfully. Thank you!',
    201
  );
});

// @desc    Get logged-in user's donation history
// @route   GET /api/v1/donations/mine
// @access  Private
export const getMyDonations = asyncHandler(async (req, res) => {
  const donations = await Donation.find({ donor: req.user._id })
    .sort({ createdAt: -1 })
    .populate(
      'campaign',
      'title petName photo category status targetAmount collectedAmount donorCount deadline'
    );

  const uniqueCampaignIds = new Set(
    donations
      .map((d) => d.campaign?._id?.toString() || d.campaign?.toString())
      .filter(Boolean)
  );

  const totalContributed = donations.reduce(
    (sum, d) => sum + (d.amount || 0),
    0
  );

  return apiSuccess(
    res,
    {
      donations,
      summary: {
        totalContributed,
        donationCount: donations.length,
        campaignsSupported: uniqueCampaignIds.size,
        monthlyCount: donations.filter((d) => d.type === 'monthly').length,
      },
    },
    'Donation history fetched'
  );
});
