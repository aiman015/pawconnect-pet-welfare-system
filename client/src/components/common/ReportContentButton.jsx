import { useState } from 'react';
import toast from 'react-hot-toast';
import { Flag } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { Button, Modal, Select, Textarea } from '../ui';
import { getFriendlyErrorMessage } from '../../utils/validators';

const REASON_OPTIONS = [
  { value: 'misleading', label: 'Misleading or inaccurate information' },
  { value: 'spam', label: 'Spam or commercial promotion' },
  { value: 'inappropriate', label: 'Inappropriate or offensive content' },
  { value: 'duplicate', label: 'Duplicate listing or post' },
  { value: 'unsafe', label: 'Unsafe or harmful activity' },
  { value: 'harassment', label: 'Harassment or abusive behavior' },
  { value: 'other', label: 'Other concern' },
];

const ReportContentButton = ({
  targetType,
  targetId,
  targetTitle = '',
  className = '',
  ownerId = null, // the author of the item: nobody reports their own post
}) => {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('misleading');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const ownerKey = ownerId && typeof ownerId === 'object' ? ownerId._id : ownerId;
  const isOwnItem = Boolean(user?._id && ownerKey && String(ownerKey) === String(user._id));

  const handleOpen = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to report content to moderators.');
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reason === 'other' && details.trim().length < 10) {
      setDetailsError('Please describe the problem (at least 10 characters) when choosing "Other".');
      return;
    }
    setDetailsError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/flags', {
        targetType,
        targetId,
        targetTitle,
        reason,
        details,
      });
      toast.success(
        data.message ||
          'Report submitted. You can follow its status under "My Reports" on your dashboard.'
      );
      setOpen(false);
      setDetails('');
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (isOwnItem) return null;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleOpen}
        className={`text-ink-700 hover:text-danger ${className}`}
        leftIcon={<Flag className="h-3.5 w-3.5" />}
      >
        Report Content
      </Button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        size="md"
        title="Report Public Content"
        subtitle="Flagged posts are reviewed promptly by PawConnect administrators."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Reason for Report"
            options={REASON_OPTIONS}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Textarea
            label="Additional Details (Optional)"
            rows={3}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              if (detailsError) setDetailsError('');
            }}
            error={detailsError}
            placeholder="Share why this post may need moderator attention..."
          />
          <div className="flex justify-end gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submitting}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default ReportContentButton;

