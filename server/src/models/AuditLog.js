import mongoose from 'mongoose';

export const AUDIT_ACTION_TYPES = [
  'user_activate',
  'user_deactivate',
  'user_role_change',
  'user_delete',
  'clinic_approve',
  'clinic_reject',
  'adoption_approve',
  'adoption_reject',
  'campaign_approve',
  'campaign_reject',
  'rescue_approve',
  'rescue_reject',
  'lostfound_approve',
  'lostfound_reject',
  'content_delete',
  'flag_dismiss',
  'flag_resolve_delete',
];

const auditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: AUDIT_ACTION_TYPES,
      required: true,
    },
    targetType: {
      type: String,
      enum: ['user', 'clinic', 'adoption', 'campaign', 'rescue', 'lostfound', 'flag'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    targetLabel: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;

