import mongoose from 'mongoose';
import ContentFlag from '../models/ContentFlag.js';
import Notification from '../models/Notification.js';

// Where reporters can see what happened to their reports.
export const REPORTS_LINK = '/dashboard';

const OUTCOME_TEXT = {
  dismissed: {
    title: 'Your report was reviewed',
    message: (t, note) =>
      `We reviewed your report about "${t}" and found no rule was broken, so it stays up.${note ? ` Note: ${note}` : ''}`,
    severity: 'info',
  },
  content_removed: {
    title: 'Action taken on your report',
    message: (t, note) =>
      `Thank you. "${t}" has been removed after your report.${note ? ` Note: ${note}` : ''}`,
    severity: 'done',
  },
};

/**
 * Tell every reporter what happened to their report (one notification each).
 * outcome: 'dismissed' | 'content_removed'
 */
export const notifyReporters = async (flags = [], outcome, note = '') => {
  const text = OUTCOME_TEXT[outcome];
  if (!text || !flags.length) return 0;
  const seen = new Set();
  const docs = [];
  flags.forEach((f) => {
    const who = String(f.reporter?._id || f.reporter || '');
    if (!who || seen.has(who)) return;
    seen.add(who);
    docs.push({
      user: who,
      type: 'report',
      severity: text.severity,
      title: text.title,
      message: text.message(f.targetTitle || 'the reported item', note).slice(0, 500),
      link: REPORTS_LINK,
      relatedId: f._id,
    });
  });
  if (docs.length) await Notification.insertMany(docs);
  return docs.length;
};

/**
 * When content is removed (by its owner or an admin), close every pending
 * report on it and notify the reporters.
 * Accepts either ({ targetType, targetId, reviewedBy, note }) or
 * (targetType, targetId, { reviewedBy, note }).
 */
export const resolveFlagsForRemovedContent = async (a, b, c = {}) => {
  const opts =
    a && typeof a === 'object' && !(a instanceof mongoose.Types.ObjectId) && (a.targetType || a.targetId)
      ? a
      : { targetType: a, targetId: b, ...c };
  const { targetType, targetId } = opts;
  const reviewedBy = opts.reviewedBy || opts.removedBy || opts.by || opts.userId;
  const note = opts.note || opts.reason || '';
  if (!targetId) return 0;

  const filter = { targetId, status: 'pending' };
  if (targetType) filter.targetType = targetType;
  const flags = await ContentFlag.find(filter);
  if (!flags.length) return 0;

  await ContentFlag.updateMany(
    { _id: { $in: flags.map((f) => f._id) } },
    {
      $set: {
        status: 'content_removed',
        ...(reviewedBy ? { reviewedBy } : {}),
        reviewNote: note || 'Content removed',
      },
    }
  );
  await notifyReporters(flags, 'content_removed', note);
  return flags.length;
};

export default resolveFlagsForRemovedContent;
