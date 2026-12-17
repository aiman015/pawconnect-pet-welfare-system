import mongoose from 'mongoose';
import User, { USER_ROLES } from '../models/User.js';
import Pet from '../models/Pet.js';
import Clinic from '../models/Clinic.js';
import RescueCase from '../models/RescueCase.js';
import AdoptablePet from '../models/AdoptablePet.js';
import AdoptionRequest from '../models/AdoptionRequest.js';
import Campaign from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import VolunteerOpportunity from '../models/VolunteerOpportunity.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import LostFoundPost from '../models/LostFoundPost.js';
import ContentFlag from '../models/ContentFlag.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { notifyReporters, resolveFlagsForRemovedContent } from '../utils/flagResolution.js';

const MODERATION_MODELS = {
  clinic: {
    Model: Clinic,
    ownerField: 'owner',
    labelField: 'name',
    linkPrefix: '/vets/',
  },
  adoption: {
    Model: AdoptablePet,
    ownerField: 'postedBy',
    labelField: 'name',
    linkPrefix: '/adoption/',
  },
  campaign: {
    Model: Campaign,
    ownerField: 'createdBy',
    labelField: 'title',
    linkPrefix: '/donate/',
  },
  rescue: {
    Model: RescueCase,
    ownerField: 'reporter',
    labelField: 'animalType',
    linkPrefix: '/rescue/',
  },
  lostfound: {
    Model: LostFoundPost,
    ownerField: 'user',
    labelField: 'petName',
    linkPrefix: '/lost-found/',
  },
};

const writeAudit = async ({
  adminId,
  action,
  targetType,
  targetId,
  targetLabel = '',
  reason = '',
  metadata = {},
}) => {
  await AuditLog.create({
    admin: adminId,
    action,
    targetType,
    targetId,
    targetLabel: String(targetLabel || '').slice(0, 160),
    reason: String(reason || '').slice(0, 500),
    metadata,
  });
};

const RESCUE_PIPELINE_ORDER = [
  'reported',
  'rescuer-assigned',
  'transported',
  'at-vet-clinic',
  'recovering',
  'ready-for-adoption',
  'resolved',
];

// @desc    Admin platform analytics & trend aggregations
// @route   GET /api/v1/admin/stats
// @access  Private (Admin)
export const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    usersByRoleAgg,
    petsBySpeciesAgg,
    rescuesByStatusAgg,
    totalAdoptions,
    approvedAdoptions,
    donationsByMonthAgg,
    donationsSummaryAgg,
    totalVolunteers,
    totalVolunteerOps,
    volunteerHoursAgg,
    lostFoundAgg,
    pendingFlags,
    unverifiedClinics,
    pendingAdoptions,
    pendingCampaigns,
    pendingRescues,
    pendingLostFound,
    recentDonations,
    topCampaigns,
    rescueCasesAll,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Pet.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$species', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    RescueCase.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    AdoptablePet.countDocuments(),
    AdoptionRequest.countDocuments({ status: 'approved' }),
    Donation.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Donation.aggregate([
      { $group: { _id: null, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    VolunteerProfile.countDocuments(),
    VolunteerOpportunity.countDocuments(),
    VolunteerProfile.aggregate([
      { $group: { _id: null, hours: { $sum: '$totalHours' } } },
    ]),
    LostFoundPost.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    ContentFlag.countDocuments({ status: 'pending' }),
    Clinic.countDocuments({ isVerified: false }),
    AdoptablePet.countDocuments({ moderationStatus: 'pending' }),
    Campaign.countDocuments({ moderationStatus: 'pending' }),
    RescueCase.countDocuments({ moderationStatus: 'pending' }),
    LostFoundPost.countDocuments({ moderationStatus: 'pending' }),
    Donation.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('campaign', 'title petName category')
      .populate('donor', 'name email'),
    Campaign.find()
      .sort({ collectedAmount: -1 })
      .limit(6)
      .select('title petName category targetAmount collectedAmount donorCount status'),
    RescueCase.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('reporter', 'name email')
      .populate('assignedRescuer', 'name email'),
  ]);

  const statusMap = new Map(rescuesByStatusAgg.map((r) => [r._id, r.count]));
  const rescueFunnel = RESCUE_PIPELINE_ORDER.map((stage) => ({
    stage,
    label: stage.replace(/-/g, ' '),
    count: statusMap.get(stage) || 0,
  }));

  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const donationsByMonth = donationsByMonthAgg.map((item) => ({
    month: `${monthNames[(item._id.month || 1) - 1]} ${item._id.year}`,
    total: item.total,
    count: item.count,
  }));

  const lfTotal = lostFoundAgg.reduce((s, x) => s + x.count, 0);
  const lfReunited =
    lostFoundAgg.find((x) => x._id === 'reunited')?.count || 0;
  const reunitedRate =
    lfTotal > 0 ? Math.round((lfReunited / lfTotal) * 100) : 0;

  return apiSuccess(
    res,
    {
      overview: {
        totalUsers,
        activeUsers,
        totalPets: petsBySpeciesAgg.reduce((s, p) => s + p.count, 0),
        totalClinics: await Clinic.countDocuments(),
        totalRescues: rescuesByStatusAgg.reduce((s, r) => s + r.count, 0),
        totalAdoptions,
        approvedAdoptions,
        donationsTotal: donationsSummaryAgg[0]?.totalAmount || 0,
        donationsCount: donationsSummaryAgg[0]?.count || 0,
        totalVolunteers,
        totalVolunteerOps,
        totalVolunteerHours: volunteerHoursAgg[0]?.hours || 0,
        lostFoundTotal: lfTotal,
        lostFoundReunited: lfReunited,
        reunitedRate,
        pendingFlags,
        pendingApprovals:
          unverifiedClinics +
          pendingAdoptions +
          pendingCampaigns +
          pendingRescues +
          pendingLostFound,
      },
      charts: {
        usersByRole: usersByRoleAgg.map((r) => ({
          role: r._id,
          count: r.count,
        })),
        petsBySpecies: petsBySpeciesAgg.map((p) => ({
          species: p._id,
          count: p.count,
        })),
        rescuesByStatus: rescueFunnel,
        donationsByMonth,
      },
      donationsOverview: {
        recentDonations,
        topCampaigns,
      },
      rescueMonitoring: rescueCasesAll,
    },
    'Admin analytics fetched'
  );
});

// @desc    List users with search, role & status filters + pagination
// @route   GET /api/v1/admin/users
// @access  Private (Admin)
export const getAdminUsers = asyncHandler(async (req, res) => {
  const {
    search,
    role = 'all',
    isActive = 'all',
    page = 1,
    limit = 15,
  } = req.query;

  const filter = {};
  if (role && role !== 'all' && USER_ROLES.includes(role)) {
    filter.role = role;
  }
  if (isActive === 'true') filter.isActive = true;
  if (isActive === 'false') filter.isActive = false;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { city: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .select('name email role city area phone isActive isVerified createdAt'),
    User.countDocuments(filter),
  ]);

  return apiSuccess(
    res,
    {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Users fetched'
  );
});

// @desc    Activate or deactivate user account
// @route   PATCH /api/v1/admin/users/:id/status
// @access  Private (Admin)
export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID');
  }
  if (id === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.');
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const nextState =
    typeof req.body.isActive === 'boolean'
      ? req.body.isActive
      : !targetUser.isActive;
  targetUser.isActive = nextState;
  await targetUser.save();

  await writeAudit({
    adminId: req.user._id,
    action: nextState ? 'user_activate' : 'user_deactivate',
    targetType: 'user',
    targetId: targetUser._id,
    targetLabel: targetUser.email,
    reason: req.body.reason || '',
  });

  return apiSuccess(
    res,
    { user: targetUser },
    `User ${nextState ? 'activated' : 'deactivated'} successfully`
  );
});

// @desc    Change a user's role
// @route   PATCH /api/v1/admin/users/:id/role
// @access  Private (Admin)
export const changeUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role, reason = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID');
  }
  if (!USER_ROLES.includes(role)) {
    throw new ApiError(400, 'Invalid user role');
  }
  if (id === req.user._id.toString() && role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin privileges.');
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const prevRole = targetUser.role;
  targetUser.role = role;
  await targetUser.save();

  await writeAudit({
    adminId: req.user._id,
    action: 'user_role_change',
    targetType: 'user',
    targetId: targetUser._id,
    targetLabel: targetUser.email,
    reason: reason || `Role changed from ${prevRole} to ${role}`,
    metadata: { prevRole, nextRole: role },
  });

  return apiSuccess(res, { user: targetUser }, `Role updated to ${role}`);
});

// @desc    Delete user (admin self-delete forbidden)
// @route   DELETE /api/v1/admin/users/:id
// @access  Private (Admin)
export const deleteUserAccount = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID');
  }
  if (id === req.user._id.toString()) {
    throw new ApiError(400, 'Administrators cannot delete their own account.');
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  await writeAudit({
    adminId: req.user._id,
    action: 'user_delete',
    targetType: 'user',
    targetId: targetUser._id,
    targetLabel: `${targetUser.name} (${targetUser.email})`,
    reason: req.body?.reason || 'Removed by administrator',
  });

  await targetUser.deleteOne();
  return apiSuccess(res, null, 'User account deleted');
});

// @desc    Get approval queues across 5 resource types + content flags
// @route   GET /api/v1/admin/moderation
// @access  Private (Admin)
export const getModerationQueues = asyncHandler(async (req, res) => {
  const [clinics, adoptions, campaigns, rescues, lostfound, flags] =
    await Promise.all([
      Clinic.find()
        .sort({ isVerified: 1, createdAt: -1 })
        .limit(40)
        .populate('owner', 'name email'),
      AdoptablePet.find()
        .sort({ isApproved: 1, createdAt: -1 })
        .limit(40)
        .populate('postedBy', 'name email role'),
      Campaign.find()
        .sort({ isApproved: 1, createdAt: -1 })
        .limit(40)
        .populate('createdBy', 'name email role'),
      RescueCase.find()
        .sort({ isApproved: 1, createdAt: -1 })
        .limit(40)
        .populate('reporter', 'name email'),
      LostFoundPost.find()
        .sort({ isApproved: 1, createdAt: -1 })
        .limit(40)
        .populate('user', 'name email'),
      ContentFlag.find()
        .sort({ status: 1, createdAt: -1 })
        .limit(50)
        .populate('reporter', 'name email role')
        .populate('reviewedBy', 'name email'),
    ]);

  return apiSuccess(
    res,
    {
      queues: { clinics, adoptions, campaigns, rescues, lostfound },
      flags,
    },
    'Moderation queues fetched'
  );
});

// @desc    Approve or reject a moderated resource with reason
// @route   PATCH /api/v1/admin/moderation/:type/:id
// @access  Private (Admin)
export const moderateResource = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const { decision, reason = '' } = req.body;

  const cfg = MODERATION_MODELS[type];
  if (!cfg) {
    throw new ApiError(400, 'Unsupported moderation resource type');
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid item ID');
  }
  if (!['approve', 'reject'].includes(decision)) {
    throw new ApiError(400, 'Decision must be approve or reject');
  }
  if (decision === 'reject' && !String(reason).trim()) {
    throw new ApiError(400, 'A rejection reason is required');
  }

  const doc = await cfg.Model.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Target resource not found');
  }

  const approved = decision === 'approve';
  if (type === 'clinic') {
    doc.isVerified = approved;
  } else {
    doc.isApproved = approved;
  }
  doc.moderationStatus = approved ? 'approved' : 'rejected';
  doc.moderationReason = approved ? '' : String(reason).trim();
  await doc.save();

  const label =
    doc[cfg.labelField] || doc.title || doc.name || `${type} #${id.slice(-6)}`;
  const actionName = `${type}_${approved ? 'approve' : 'reject'}`;

  await writeAudit({
    adminId: req.user._id,
    action: actionName,
    targetType: type,
    targetId: doc._id,
    targetLabel: label,
    reason: approved ? 'Approved by admin' : String(reason).trim(),
  });

  const ownerId = doc[cfg.ownerField];
  if (ownerId) {
    await Notification.create({
      user: ownerId,
      type: 'system',
      severity: approved ? 'done' : 'overdue',
      title: `${type.toUpperCase()} ${approved ? 'Approved' : 'Rejected'}`,
      message: approved
        ? `Your submission "${label}" was approved and verified by PawConnect.`
        : `Your submission "${label}" was rejected: ${String(reason).trim()}`,
      link: `${cfg.linkPrefix}${doc._id}`,
    });
  }

  return apiSuccess(
    res,
    { item: doc },
    `${type} ${approved ? 'approved' : 'rejected'}`
  );
});

// @desc    Delete inappropriate moderated content
// @route   DELETE /api/v1/admin/moderation/:type/:id
// @access  Private (Admin)
export const deleteModeratedContent = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const reason = req.body?.reason || 'Removed for policy violation';

  const cfg = MODERATION_MODELS[type];
  if (!cfg) {
    throw new ApiError(400, 'Unsupported moderation resource type');
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid item ID');
  }

  const doc = await cfg.Model.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Resource not found');
  }

  const label =
    doc[cfg.labelField] || doc.title || doc.name || `${type} #${id.slice(-6)}`;
  const ownerId = doc[cfg.ownerField];

  if (type === 'campaign') {
    await Donation.deleteMany({ campaign: doc._id });
  }

  await doc.deleteOne();

  // Close every pending report on it and tell the reporters.
  await resolveFlagsForRemovedContent({
    targetType: type,
    targetId: id,
    reviewedBy: req.user._id,
    note: reason,
  });

  await writeAudit({
    adminId: req.user._id,
    action: 'content_delete',
    targetType: type,
    targetId: id,
    targetLabel: label,
    reason,
  });

  if (ownerId) {
    await Notification.create({
      user: ownerId,
      type: 'system',
      severity: 'overdue',
      title: `Content Removed by Moderator`,
      message: `Your ${type} submission "${label}" was removed: ${reason}`,
      link: '/dashboard',
    });
  }

  return apiSuccess(res, null, 'Content removed and flags resolved');
});

// @desc    Resolve or dismiss a ContentFlag
// @route   PATCH /api/v1/admin/flags/:id
// @access  Private (Admin)
export const resolveFlag = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action = 'dismiss', note = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid flag ID');
  }

  const flag = await ContentFlag.findById(id);
  if (!flag) {
    throw new ApiError(404, 'Flag not found');
  }

  if (action === 'remove_content') {
    const cfg = MODERATION_MODELS[flag.targetType];
    if (cfg) {
      const targetDoc = await cfg.Model.findById(flag.targetId);
      if (targetDoc) {
        if (flag.targetType === 'campaign') {
          await Donation.deleteMany({ campaign: targetDoc._id });
        }
        await targetDoc.deleteOne();
      }
    }
    flag.status = 'content_removed';
    flag.reviewedBy = req.user._id;
    flag.reviewNote = note || 'Flagged content removed by admin';
    await flag.save();
    // Tell this reporter, then close the other pending reports on the same content.
    await notifyReporters([flag], 'content_removed', note);
    await resolveFlagsForRemovedContent({
      targetType: flag.targetType,
      targetId: flag.targetId,
      reviewedBy: req.user._id,
      note: flag.reviewNote,
    });

    await writeAudit({
      adminId: req.user._id,
      action: 'flag_resolve_delete',
      targetType: 'flag',
      targetId: flag._id,
      targetLabel: flag.targetTitle || flag.targetType,
      reason: flag.reviewNote,
    });
  } else {
    flag.status = 'dismissed';
    flag.reviewedBy = req.user._id;
    flag.reviewNote = note || 'Reviewed & dismissed by admin';
    await flag.save();
    await notifyReporters([flag], 'dismissed', note);

    await writeAudit({
      adminId: req.user._id,
      action: 'flag_dismiss',
      targetType: 'flag',
      targetId: flag._id,
      targetLabel: flag.targetTitle || flag.targetType,
      reason: flag.reviewNote,
    });
  }

  return apiSuccess(res, { flag }, 'Flag updated');
});

// @desc    Get Admin Audit Log entries
// @route   GET /api/v1/admin/audit-logs
// @access  Private (Admin)
export const getAuditLogs = asyncHandler(async (req, res) => {
  const pageNum = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('admin', 'name email role'),
    AuditLog.countDocuments(),
  ]);

  return apiSuccess(
    res,
    {
      logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Audit logs fetched'
  );
});

