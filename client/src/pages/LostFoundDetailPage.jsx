import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  GitCompare,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ReportContentButton from '../components/common/ReportContentButton';
import WellnessRing from '../components/pets/WellnessRing';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Skeleton,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const LostFoundDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [post, setPost] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [contactRevealed, setContactRevealed] = useState(false);
  const [markingReunited, setMarkingReunited] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [compareMatch, setCompareMatch] = useState(null);

  const loadPostAndMatches = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [postRes, matchesRes] = await Promise.all([
        api.get(`/lostfound/${id}`),
        api.get(`/lostfound/${id}/matches`),
      ]);
      setPost(postRes.data?.data?.post || null);
      setMatches(matchesRes.data?.data?.matches || []);
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPostAndMatches();
  }, [loadPostAndMatches]);

  const isOwnerOrAdmin =
    user &&
    (user.role === 'admin' ||
      post?.user?._id === user._id ||
      post?.user === user._id);

  const handleMarkReunited = async () => {
    setMarkingReunited(true);
    try {
      const res = await api.patch(`/lostfound/${id}/status`, {
        status: 'reunited',
      });
      setPost(res.data.data.post);
      confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#C8553D', '#7C9A82', '#E9A23B', '#6FA8DC'],
      });
      toast.success('Wonderful news! Marked as Reunited!');
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setMarkingReunited(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/lostfound/${id}`);
      toast.success('Post deleted.');
      navigate('/lost-found', { replace: true });
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-72 w-full rounded-3xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={errorMsg || 'Post not found.'} onRetry={loadPostAndMatches} />
      </div>
    );
  }

  const photo = resolveMediaUrl(post.photos?.[0]) || IMAGES.PLACEHOLDER;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/lost-found"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Lost &amp; Found
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <ReportContentButton
            targetType="lostfound"
            targetId={post._id}
            targetTitle={post.petName || `${post.type} ${post.species}`}
          />
          {isOwnerOrAdmin && (
            <div className="flex flex-wrap gap-2">
              {post.status !== 'reunited' && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={markingReunited}
                  onClick={handleMarkReunited}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Mark as Reunited
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                Delete
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Hero Details */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-5">
            <SafeImage
              src={photo}
              alt={post.petName || post.species}
              className="h-72 w-full object-cover md:h-full"
            />
          </div>
          <div className="flex flex-col justify-between space-y-5 p-6 sm:p-8 md:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant={post.type === 'lost' ? 'danger' : 'sky'} dot>
                  {post.type === 'lost' ? 'LOST PET' : 'FOUND ANIMAL'}
                </Badge>
                <Badge
                  variant={post.status === 'reunited' ? 'done' : 'accent'}
                  className="capitalize"
                >
                  {post.status}
                </Badge>
                <Badge variant="subtle" className="capitalize">
                  {post.size} · {post.gender}
                </Badge>
              </div>

              <h1 className="font-display text-3xl font-extrabold capitalize text-ink-900">
                {post.petName
                  ? `${post.petName} — ${post.breed || post.species}`
                  : `Found ${post.breed || post.species}`}
              </h1>

              <p className="text-sm font-bold text-ink-700">
                Color: {post.color}
                {post.condition && ` · Condition: ${post.condition}`}
              </p>

              <div className="space-y-1.5 text-sm text-ink-700">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <span>
                    {post.lastSeenOrFoundLocation?.address},{' '}
                    {post.lastSeenOrFoundLocation?.area &&
                      `${post.lastSeenOrFoundLocation.area}, `}
                    {post.lastSeenOrFoundLocation?.city}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-accent-500" />
                  <span>{formatDate(post.dateTime)}</span>
                </p>
              </div>

              {post.description && (
                <p className="text-sm leading-relaxed text-ink-900">
                  {post.description}
                </p>
              )}

              <div className="grid gap-2 rounded-2xl bg-surface-2/60 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="font-extrabold text-ink-700">Collar / Tag</p>
                  <p className="mt-0.5 font-bold text-ink-900">
                    {post.collarTagInfo || 'None noted'}
                  </p>
                </div>
                <div>
                  <p className="font-extrabold text-ink-700">Microchip</p>
                  <p className="mt-0.5 font-bold text-ink-900">
                    {post.microchipInfo || 'Unknown'}
                  </p>
                </div>
                <div>
                  <p className="font-extrabold text-ink-700">Special Marks</p>
                  <p className="mt-0.5 font-bold text-ink-900">
                    {post.specialMarks || 'None noted'}
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Reveal (Logged-in users only) */}
            <div className="border-t border-ink-700/10 pt-4">
              {!isAuthenticated ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-2/70 px-4 py-3 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-ink-900">
                    <Lock className="h-4 w-4 text-brand-500" />
                    Sign in to reveal {post.type === 'lost' ? 'owner' : 'finder'}{' '}
                    contact details
                  </span>
                  <Link to="/login">
                    <Button size="sm">Sign In</Button>
                  </Link>
                </div>
              ) : contactRevealed ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/35 bg-success-50 px-4 py-3 text-xs">
                  <div>
                    <p className="font-extrabold text-ink-900">
                      {post.contact?.name || 'Member'}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-4 font-bold text-success-700">
                      {post.contact?.phone && (
                        <a
                          href={`tel:${post.contact.phone}`}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {post.contact.phone}
                        </a>
                      )}
                      {post.contact?.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          {post.contact.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={() => setContactRevealed(true)}
                  leftIcon={<Phone className="h-4 w-4" />}
                >
                  Contact {post.type === 'lost' ? 'Owner' : 'Finder'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Possible Matches Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500" />
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-900">
                Possible {post.type === 'lost' ? 'Found' : 'Lost'} Matches (
                {matches.length})
              </h2>
              <p className="text-xs text-ink-700">
                Scored automatically using species, breed, color, size, marks,
                date proximity, and GPS distance.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          {matches.length === 0 ? (
            <EmptyState
              illustration="lostfound"
              title="No close matches found yet"
              description="We automatically notify both users whenever a new post scores above 60% similarity."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {matches.map((m) => (
                <div
                  key={m.post._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-ink-700/12 bg-surface-2/45 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <SafeImage
                      src={
                        resolveMediaUrl(m.post.photos?.[0]) || IMAGES.PLACEHOLDER
                      }
                      alt={m.post.species}
                      wrapperClassName="h-20 w-20 shrink-0 rounded-xl"
                      className="h-full w-full object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        to={`/lost-found/${m.post._id}`}
                        className="font-display text-lg font-bold capitalize text-ink-900 transition hover:text-brand-600 dark:hover:text-brand-300"
                      >
                        {m.post.petName || `${m.post.type} ${m.post.breed || m.post.species}`}
                      </Link>
                      <p className="text-xs font-semibold text-ink-700">
                        {m.post.lastSeenOrFoundLocation?.area
                          ? `${m.post.lastSeenOrFoundLocation.area}, `
                          : ''}
                        {m.post.lastSeenOrFoundLocation?.city}
                      </p>
                      <ul className="space-y-0.5 text-[11px] text-ink-900">
                        {m.reasons.slice(0, 3).map((reason) => (
                          <li key={reason} className="flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success-700" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col">
                    <WellnessRing
                      score={m.score}
                      label="Match"
                      size={66}
                      strokeWidth={6}
                    />
                    <div className="flex flex-col gap-1.5">
                      <Button
                        size="xs"
                        variant="secondary"
                        leftIcon={<GitCompare className="h-3.5 w-3.5" />}
                        onClick={() => setCompareMatch(m)}
                      >
                        Compare
                      </Button>
                      <Link to={`/lost-found/${m.post._id}`}>
                        <Button size="xs" variant="outline" fullWidth>
                          Inspect
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        image={IMAGES.LOST_DOG}
        eyebrow="Match comparison"
        isOpen={Boolean(compareMatch)}
        onClose={() => setCompareMatch(null)}
        title="Side-by-Side Match Comparison"
        subtitle={
          compareMatch
            ? `${compareMatch.score}% similarity based on traits, marks, time, and location`
            : ''
        }
        size="lg"
      >
        {compareMatch && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: post.type === 'lost' ? 'Lost Report (Current)' : 'Found Report (Current)', item: post },
                { label: `Candidate (${compareMatch.post.type})`, item: compareMatch.post },
              ].map(({ label, item }) => (
                <div key={item._id} className="rounded-2xl border border-line bg-surface-2/40 p-3.5">
                  <Badge variant={item.type === 'lost' ? 'danger' : 'info'} size="sm" className="mb-2">
                    {label}
                  </Badge>
                  <SafeImage
                    src={resolveMediaUrl(item.photos?.[0]) || IMAGES.PLACEHOLDER}
                    alt={item.species}
                    wrapperClassName="aspect-[4/3] w-full rounded-xl"
                    className="h-full w-full object-cover"
                  />
                  <p className="mt-2 font-display text-lg font-bold capitalize text-ink-900">
                    {item.petName || `${item.breed || item.species}`}
                  </p>
                  <p className="text-xs text-ink-500">
                    {item.lastSeenOrFoundLocation?.city || 'City unset'} · {formatDate(item.dateTime)}
                  </p>
                </div>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-2/80 text-ink-700">
                  <tr>
                    <th className="px-4 py-2.5 font-extrabold">Trait</th>
                    <th className="px-4 py-2.5 font-extrabold">Current Post</th>
                    <th className="px-4 py-2.5 font-extrabold">Match Candidate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[
                    ['Species & Breed', `${post.species} / ${post.breed || '—'}`, `${compareMatch.post.species} / ${compareMatch.post.breed || '—'}`],
                    ['Color & Size', `${post.color} · ${post.size}`, `${compareMatch.post.color} · ${compareMatch.post.size}`],
                    ['Gender', post.gender || 'unknown', compareMatch.post.gender || 'unknown'],
                    ['Collar / Tag', post.collarTagInfo || 'None noted', compareMatch.post.collarTagInfo || 'None noted'],
                    ['Microchip', post.microchipInfo || 'Unknown', compareMatch.post.microchipInfo || 'Unknown'],
                    ['Special Marks', post.specialMarks || 'None', compareMatch.post.specialMarks || 'None'],
                  ].map(([trait, valA, valB]) => (
                    <tr key={trait} className="bg-surface">
                      <td className="px-4 py-2.5 font-bold text-ink-700">{trait}</td>
                      <td className="px-4 py-2.5 capitalize text-ink-900">{valA}</td>
                      <td className="px-4 py-2.5 capitalize text-ink-900">{valB}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-3.5 dark:border-brand-700 dark:bg-brand-900/30">
              <p className="text-xs font-extrabold text-brand-700 dark:text-brand-200">
                Why They Matched ({compareMatch.score}%)
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-ink-700">
                {compareMatch.reasons.map((r) => (
                  <li key={r} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Post?"
        message="This will permanently delete this Lost & Found report."
        confirmLabel="Delete"
      />
    </PageTransition>
  );
};

export default LostFoundDetailPage;

