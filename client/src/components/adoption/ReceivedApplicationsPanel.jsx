import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from '../ui';
import { formatDate } from '../../utils/formatters';

const STATUS_VARIANT = {
  pending: 'accent',
  approved: 'success',
  rejected: 'danger',
  withdrawn: 'default',
};

/**
 * Every adoption / foster application received for the user's pets. Each
 * application is its own record with its own status, so several adopters can
 * apply for the same pet and the owner reviews them one by one.
 */
const ReceivedApplicationsPanel = ({
  requests = [],
  onReview,
  onPost,
  className = '',
}) => {
  const [expanded, setExpanded] = useState(null);

  return (
    <Card className={className}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Incoming Adoption Requests</h2>
        {onPost && (
          <Button size="xs" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={onPost}>
            Post Adoptable
          </Button>
        )}
      </CardHeader>
      <CardBody className="space-y-3">
        {requests.length === 0 ? (
          <EmptyState
            illustration="adoptions"
            title="No adoption inquiries yet"
            description="Posted pets will attract community applications here."
          />
        ) : (
          requests.map((req) => {
            const info = req.applicantInfo || {};
            const isOpen = expanded === req._id;
            return (
              <div key={req._id} className="rounded-2xl border border-line bg-surface-2/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-ink-900">
                      {info.fullName || req.applicant?.name || 'Applicant'} →{' '}
                      {req.pet?._id ? (
                        <Link to={`/adoption/${req.pet._id}`} className="hover:underline">
                          {req.pet?.name || 'Pet'}
                        </Link>
                      ) : (
                        req.pet?.name || 'Pet'
                      )}{' '}
                      <span className="font-semibold text-ink-500">({req.type})</span>
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatDate(req.createdAt)} · {req.compatibilityScore}% match
                    </p>
                  </div>
                  <Badge variant={STATUS_VARIANT[req.status] || 'accent'} size="sm" className="capitalize">
                    {req.status}
                  </Badge>
                </div>

                {req.message && (
                  <p className={`mt-2 text-xs text-ink-700 ${isOpen ? '' : 'line-clamp-2'}`}>
                    {req.message}
                  </p>
                )}

                {isOpen && (
                  <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
                    <div><dt className="inline font-bold">Email: </dt><dd className="inline">{info.email || req.applicant?.email || '—'}</dd></div>
                    <div><dt className="inline font-bold">Phone: </dt><dd className="inline">{info.phone || req.applicant?.phone || '—'}</dd></div>
                    <div><dt className="inline font-bold">City: </dt><dd className="inline">{info.city || req.applicant?.city || '—'}</dd></div>
                    <div><dt className="inline font-bold">Living situation: </dt><dd className="inline capitalize">{info.livingSituation || '—'}</dd></div>
                    <div><dt className="inline font-bold">Other pets: </dt><dd className="inline">{info.hasOtherPets ? 'Yes' : 'No'}</dd></div>
                    {info.experience && (
                      <div className="sm:col-span-2"><dt className="inline font-bold">Experience: </dt><dd className="inline">{info.experience}</dd></div>
                    )}
                    {req.reviewerNote && (
                      <div className="sm:col-span-2"><dt className="inline font-bold">Note: </dt><dd className="inline">{req.reviewerNote}</dd></div>
                    )}
                  </dl>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {req.status === 'pending' && onReview && (
                    <>
                      <Button size="xs" onClick={() => onReview(req._id, 'approved')}>
                        Approve
                      </Button>
                      <Button size="xs" variant="outline" onClick={() => onReview(req._id, 'rejected')}>
                        Decline
                      </Button>
                    </>
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    rightIcon={isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    onClick={() => setExpanded(isOpen ? null : req._id)}
                  >
                    {isOpen ? 'Hide details' : 'View details'}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
};

export default ReceivedApplicationsPanel;
